const TARGET_SAMPLE_RATE = 16000;

const writeAsciiString = (view, offset, str) => {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
};

const encodeMonoPcm16Wav = (samples, sampleRate = TARGET_SAMPLE_RATE) => {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeAsciiString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAsciiString(view, 8, 'WAVE');
  writeAsciiString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Audio format: PCM
  view.setUint16(22, 1, true); // Mono channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate = sampleRate * 1 * 2
  view.setUint16(32, 2, true); // Block align = 1 * 2
  view.setUint16(34, 16, true); // Bits per sample
  writeAsciiString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  let peakAmplitude = 0;
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const abs = Math.abs(clamped);
    if (abs > peakAmplitude) peakAmplitude = abs;
    const pcm = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(offset, pcm, true);
    offset += 2;
  }

  return {
    wavBlob: new Blob([buffer], { type: 'audio/wav' }),
    peakAmplitude,
  };
};

const mixDownAndResampleLinear = (audioBuffer, targetRate = TARGET_SAMPLE_RATE) => {
  const numChannels = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  const mono = new Float32Array(length);

  for (let ch = 0; ch < numChannels; ch += 1) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      mono[i] += channelData[i] / numChannels;
    }
  }

  if (audioBuffer.sampleRate === targetRate) {
    return mono;
  }

  const ratio = audioBuffer.sampleRate / targetRate;
  const outLength = Math.max(1, Math.round(length / ratio));
  const resampled = new Float32Array(outLength);

  for (let i = 0; i < outLength; i += 1) {
    const srcIdx = i * ratio;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(length - 1, idx0 + 1);
    const frac = srcIdx - idx0;
    resampled[i] = mono[idx0] * (1 - frac) + mono[idx1] * frac;
  }

  return resampled;
};

/**
 * Decodes a recorded MediaRecorder audio Blob with AudioContext,
 * resamples to 16 kHz mono, and encodes a 16-bit PCM WAV Blob.
 */
export const convertBlobToWav16kMono = async (audioBlob) => {
  const AudioContextAPI = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextAPI) {
    throw new Error('AudioContext is not supported in this browser.');
  }

  const arrayBuffer = await audioBlob.arrayBuffer();
  const decodeCtx = new AudioContextAPI();
  let decodedBuffer;

  try {
    decodedBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
  } finally {
    await decodeCtx.close().catch(() => {});
  }

  let monoSamples;
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  if (OfflineCtx) {
    const targetLength = Math.max(
      1,
      Math.ceil(decodedBuffer.duration * TARGET_SAMPLE_RATE)
    );
    const offlineCtx = new OfflineCtx(1, targetLength, TARGET_SAMPLE_RATE);
    const source = offlineCtx.createBufferSource();
    source.buffer = decodedBuffer;
    source.connect(offlineCtx.destination);
    source.start(0);
    const rendered = await offlineCtx.startRendering();
    monoSamples = rendered.getChannelData(0);
  } else {
    monoSamples = mixDownAndResampleLinear(decodedBuffer, TARGET_SAMPLE_RATE);
  }

  const { wavBlob, peakAmplitude } = encodeMonoPcm16Wav(
    monoSamples,
    TARGET_SAMPLE_RATE
  );

  return {
    wavBlob,
    peakAmplitude,
    durationSec: decodedBuffer.duration,
  };
};
