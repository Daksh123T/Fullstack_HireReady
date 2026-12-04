import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Mic,
  RefreshCw,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { HR_TIPS } from '../data/mockData';
import { submitHRRound, transcribeWavAudio } from '../services/api';
import { useDrive } from '../context/DriveContext';
import { useToast } from '../context/ToastContext';
import ProgressStepper from '../components/ProgressStepper';
import { Spinner } from '../components/Spinner';
import { convertBlobToWav16kMono } from '../utils/audioWav';
import { computeSpeechStats, countWords } from '../utils/speechAnalytics';

const MAX_RECORDING_SECONDS = 120; // 2 minutes max
const SILENCE_LEVEL_THRESHOLD = 4; // 0..100 RMS meter scale
const LONG_PAUSE_MS = 3000;
const AUDIBLE_PEAK_MIN_LEVEL = 3;

const formatTimer = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const pickSupportedMimeType = () => {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
};

export default function HRPage() {
  const navigate = useNavigate();
  const { roundResults, saveRoundResult } = useDrive();
  const { showToast } = useToast();

  const [responseText, setResponseText] = useState(
    roundResults.hr?.responseText || ''
  );
  const [submitting, setSubmitting] = useState(false);

  const isRecorderSupported =
    typeof window !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [testSecondsLeft, setTestSecondsLeft] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [micError, setMicError] = useState('');
  const [canRetryUpload, setCanRetryUpload] = useState(false);
  const [speechStats, setSpeechStats] = useState(
    roundResults.hr?.speech?.usedVoice ? roundResults.hr.speech : null
  );

  // Audio capture & metering refs
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const levelRafRef = useRef(null);

  const recordIntervalRef = useRef(null);
  const testIntervalRef = useRef(null);
  const testTimeoutRef = useRef(null);

  const isRecordingRef = useRef(false);
  const sessionStartRef = useRef(0);
  const lastAudibleAtRef = useRef(0);
  const pauseCountRef = useRef(0);
  const pauseCountedInStretchRef = useRef(false);
  const maxMicLevelRef = useRef(0);
  const baseTextRef = useRef('');

  // Stores encoded WAV + metrics for retry if upload fails
  const pendingUploadRef = useRef(null);

  const wordCount = useMemo(() => countWords(responseText), [responseText]);

  const detectedPillars = useMemo(() => {
    const lower = responseText.toLowerCase();
    return HR_TIPS.reduce((acc, tip) => {
      acc[tip.id] = tip.keywords.some((kw) => lower.includes(kw));
      return acc;
    }, {});
  }, [responseText]);

  const wordStatusLabel = useMemo(() => {
    if (wordCount === 0) return 'Target: 100–200 words';
    if (wordCount < 100) return `${100 - wordCount} more words to reach 100`;
    if (wordCount <= 200) return 'Optimal length (100–200 words)';
    return `${wordCount - 200} words over 200-word target`;
  }, [wordCount]);

  const progressPercent = Math.min(100, Math.round((wordCount / 200) * 100));

  const cleanupAudioHardware = useCallback(() => {
    if (levelRafRef.current) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (testIntervalRef.current) {
      clearInterval(testIntervalRef.current);
      testIntervalRef.current = null;
    }
    if (testTimeoutRef.current) {
      clearTimeout(testTimeoutRef.current);
      testTimeoutRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // Ignore AudioContext close errors
      }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicLevel(0);
    setIsTestingMic(false);
    setTestSecondsLeft(0);
  }, []);

  useEffect(() => {
    return () => {
      isRecordingRef.current = false;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount cleanup
        }
      }
      cleanupAudioHardware();
    };
  }, [cleanupAudioHardware]);

  const openMicWithAnalyser = useCallback(
    async ({ trackPauses = false } = {}) => {
      cleanupAudioHardware();

      if (!navigator.mediaDevices?.getUserMedia) {
        const msg = 'No microphone found';
        setMicError(msg);
        showToast(msg, 'error');
        return null;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        const AudioContextAPI = window.AudioContext || window.webkitAudioContext;
        if (AudioContextAPI) {
          const audioCtx = new AudioContextAPI();
          if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
          }
          audioCtxRef.current = audioCtx;

          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.fftSize);
          const sampleMeter = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getByteTimeDomainData(dataArray);
            let sumSquares = 0;
            for (let i = 0; i < dataArray.length; i += 1) {
              const norm = (dataArray[i] - 128) / 128;
              sumSquares += norm * norm;
            }
            const rms = Math.sqrt(sumSquares / dataArray.length);
            const pct = Math.min(100, Math.round(rms * 380));
            setMicLevel(pct);

            if (trackPauses && isRecordingRef.current) {
              if (pct > maxMicLevelRef.current) {
                maxMicLevelRef.current = pct;
              }
              const now = Date.now();
              if (pct >= SILENCE_LEVEL_THRESHOLD) {
                lastAudibleAtRef.current = now;
                pauseCountedInStretchRef.current = false;
              } else if (
                now - sessionStartRef.current > 1000 &&
                now - lastAudibleAtRef.current > LONG_PAUSE_MS &&
                !pauseCountedInStretchRef.current
              ) {
                pauseCountRef.current += 1;
                pauseCountedInStretchRef.current = true;
              }
            }

            levelRafRef.current = requestAnimationFrame(sampleMeter);
          };

          levelRafRef.current = requestAnimationFrame(sampleMeter);
        }

        return stream;
      } catch (err) {
        cleanupAudioHardware();
        const name = err?.name || '';
        let msg = 'Unable to access microphone. Please check your device settings.';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          msg = 'Click the lock icon in the address bar and allow the microphone';
        } else if (
          name === 'NotFoundError' ||
          name === 'DevicesNotFoundError' ||
          name === 'OverconstrainedError'
        ) {
          msg = 'No microphone found';
        }
        setMicError(msg);
        setCanRetryUpload(false);
        showToast(msg, 'error');
        return null;
      }
    },
    [cleanupAudioHardware, showToast]
  );

  const uploadAndApplyTranscript = useCallback(
    async ({ wavBlob, durationSec, pauseCount }) => {
      setTranscribing(true);
      setMicError('');
      setCanRetryUpload(false);

      try {
        const data = await transcribeWavAudio({ wavBlob });
        const transcript = String(data?.transcript || '').trim();

        if (!transcript) {
          const msg =
            "We couldn't hear you. Check your microphone and speak closer";
          setMicError(msg);
          setCanRetryUpload(false);
          pendingUploadRef.current = null;
          showToast(msg, 'warning');
          return;
        }

        pendingUploadRef.current = null;
        const prefix = baseTextRef.current;
        const mergedText = prefix ? `${prefix}${transcript}` : transcript;
        setResponseText(mergedText);

        const stats = computeSpeechStats({
          spokenText: transcript,
          durationSec,
          pauseCount,
          usedVoice: true,
        });
        setSpeechStats(stats);
        showToast('Audio transcribed! You can edit the text before submitting.', 'success');
      } catch (err) {
        const isNetwork = !err?.response;
        const serverMsg = err?.response?.data?.message;
        const msg = isNetwork
          ? 'Network error while uploading audio. Check your connection and click Retry.'
          : serverMsg || 'Transcription server failed. Click Retry to try again.';

        setMicError(msg);
        setCanRetryUpload(true);
        showToast(msg, 'error');
      } finally {
        setTranscribing(false);
      }
    },
    [showToast]
  );

  const stopRecording = useCallback(() => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);

    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
        return;
      } catch {
        // Fall through to hardware cleanup
      }
    }

    cleanupAudioHardware();
  }, [cleanupAudioHardware]);

  const handleTestMicrophone = async () => {
    if (isRecordingRef.current || transcribing) return;

    if (isTestingMic) {
      cleanupAudioHardware();
      return;
    }

    setMicError('');
    setCanRetryUpload(false);
    const stream = await openMicWithAnalyser({ trackPauses: false });
    if (!stream) return;

    setIsTestingMic(true);
    setTestSecondsLeft(5);

    testIntervalRef.current = setInterval(() => {
      setTestSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    testTimeoutRef.current = setTimeout(() => {
      cleanupAudioHardware();
    }, 5000);
  };

  const startRecording = async () => {
    if (!isRecorderSupported || isRecordingRef.current || transcribing) return;

    cleanupAudioHardware();
    setMicError('');
    setCanRetryUpload(false);
    pendingUploadRef.current = null;

    const existing = responseText.trim();
    baseTextRef.current = existing ? `${existing} ` : '';
    audioChunksRef.current = [];
    pauseCountRef.current = 0;
    pauseCountedInStretchRef.current = false;
    maxMicLevelRef.current = 0;

    const stream = await openMicWithAnalyser({ trackPauses: true });
    if (!stream) return;

    const mimeType = pickSupportedMimeType();
    let recorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      cleanupAudioHardware();
      const msg = 'Unable to start audio recording in this browser.';
      setMicError(msg);
      showToast(msg, 'error');
      return;
    }

    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      const elapsedSec = sessionStartRef.current
        ? Math.max(
            1,
            Math.min(
              MAX_RECORDING_SECONDS,
              Math.round((Date.now() - sessionStartRef.current) / 1000)
            )
          )
        : 1;
      const measuredPauses = pauseCountRef.current;
      const peakMicLevel = maxMicLevelRef.current;
      const rawChunks = [...audioChunksRef.current];
      const chunkMime = recorder.mimeType || mimeType || 'audio/webm';

      cleanupAudioHardware();

      if (rawChunks.length === 0) {
        const msg =
          "We couldn't hear you. Check your microphone and speak closer";
        setMicError(msg);
        showToast(msg, 'warning');
        return;
      }

      if (peakMicLevel < AUDIBLE_PEAK_MIN_LEVEL) {
        const msg =
          "We couldn't hear you. Check your microphone and speak closer";
        setMicError(msg);
        showToast(msg, 'warning');
        return;
      }

      setTranscribing(true);
      try {
        const recordedBlob = new Blob(rawChunks, { type: chunkMime });
        const { wavBlob, peakAmplitude } = await convertBlobToWav16kMono(recordedBlob);

        if (peakAmplitude < 0.005) {
          setTranscribing(false);
          const msg =
            "We couldn't hear you. Check your microphone and speak closer";
          setMicError(msg);
          showToast(msg, 'warning');
          return;
        }

        const uploadPayload = {
          wavBlob,
          durationSec: elapsedSec,
          pauseCount: measuredPauses,
        };
        pendingUploadRef.current = uploadPayload;
        await uploadAndApplyTranscript(uploadPayload);
      } catch (encodeErr) {
        setTranscribing(false);
        const msg =
          encodeErr?.message || 'Failed to prepare recorded WAV audio. Please try again.';
        setMicError(msg);
        setCanRetryUpload(Boolean(pendingUploadRef.current));
        showToast(msg, 'error');
      }
    };

    sessionStartRef.current = Date.now();
    lastAudibleAtRef.current = Date.now();
    setRecordingSeconds(0);
    isRecordingRef.current = true;
    setIsRecording(true);

    recorder.start(250);

    recordIntervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      if (elapsed >= MAX_RECORDING_SECONDS) {
        setRecordingSeconds(MAX_RECORDING_SECONDS);
        showToast('Maximum 2-minute recording limit reached. Transcribing...', 'info');
        stopRecording();
      } else {
        setRecordingSeconds(elapsed);
      }
    }, 250);
  };

  const handleRetryTranscription = async () => {
    if (!pendingUploadRef.current || transcribing) return;
    await uploadAndApplyTranscript(pendingUploadRef.current);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isRecording) {
      showToast('Please click Stop before submitting.', 'warning');
      return;
    }
    if (transcribing) {
      showToast('Please wait for transcription to finish before submitting.', 'warning');
      return;
    }

    if (wordCount < 10) {
      const msg =
        wordCount === 0
          ? 'Your response is empty (0 words). Speak into your mic or type at least 10 words to submit.'
          : `Please enter at least 10 words before submitting (currently ${wordCount} words).`;
      setMicError(msg);
      setCanRetryUpload(false);
      showToast(msg, 'warning');
      return;
    }

    const payloadSpeechStats = speechStats?.usedVoice
      ? speechStats
      : {
          durationSec: 0,
          wpm: 0,
          fillerCount: 0,
          fillerWords: [],
          pauseCount: 0,
          usedVoice: false,
        };

    setSubmitting(true);
    try {
      const result = await submitHRRound({
        responseText,
        wordCount,
        speechStats: payloadSpeechStats,
      });
      saveRoundResult('hr', result);
      showToast('HR Round submitted! Generating your placement report...', 'success');
      navigate('/result', { replace: true });
    } catch (err) {
      showToast(
        err?.response?.data?.message || 'Failed to submit HR Round.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-page-enter space-y-10">
      <div className="border-b border-[#B9CBAA]/60 pb-4">
        <ProgressStepper currentStep="hr" />
      </div>

      {/* Editorial Interview Heading */}
      <header className="border-b border-[#173D2B] pb-8 space-y-3">
        <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#557B45]">
          Round 03 • HR Interview Workspace
        </span>
        <h1 className="font-editorial text-[38px] sm:text-[54px] font-light leading-[1.04] tracking-[-0.015em] text-[#173D2B]">
          Tell Me About Yourself.
        </h1>
        <p className="max-w-2xl text-base font-light text-[#777C75]">
          Deliver a structured 100–200 word introduction. Record up to 2 minutes
          of audio to automatically transcribe into the editable board with vocal
          delivery diagnostics, or type your response directly.
        </p>
      </header>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          {/* Toolbar: Word Counter + Mic Test + Record/Stop Controls */}
          <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono-num text-sm font-medium text-[#173D2B]">
                  {wordCount} / 100–200 words
                </span>
                <span className="rounded-full border border-[#B9CBAA] bg-[#F8F8F2] px-3 py-0.5 text-[11px] font-normal text-[#557B45]">
                  {wordStatusLabel}
                </span>
              </div>

              {isRecorderSupported ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  {isRecording && (
                    <div className="flex items-center gap-2 rounded-full border border-[#173D2B] bg-[#F8F8F2] px-3.5 py-1.5 text-xs font-mono-num font-medium text-[#173D2B]">
                      <span className="h-2 w-2 rounded-full bg-[#557B45] animate-ping" />
                      <span>
                        REC {formatTimer(recordingSeconds)} /{' '}
                        {formatTimer(MAX_RECORDING_SECONDS)}
                      </span>
                    </div>
                  )}

                  {transcribing && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#557B45] bg-[#F8F8F2] px-4 py-1.5 text-xs font-medium text-[#173D2B]">
                      <Spinner size="sm" />
                      <span>Transcribing...</span>
                    </div>
                  )}

                  {!isRecording && (
                    <button
                      type="button"
                      disabled={transcribing}
                      onClick={handleTestMicrophone}
                      className={`btn-pill inline-flex items-center gap-1.5 border px-4 py-2 text-xs font-normal disabled:opacity-50 cursor-pointer ${
                        isTestingMic
                          ? 'border-[#557B45] bg-[#557B45] text-[#FFFFFF]'
                          : 'border-[#B9CBAA] bg-[#F8F8F2] text-[#20251F] hover:border-[#173D2B]'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>
                        {isTestingMic
                          ? `Testing mic (${testSecondsLeft}s)`
                          : 'Test microphone'}
                      </span>
                    </button>
                  )}

                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={transcribing}
                      onClick={startRecording}
                      className="btn-pill inline-flex items-center gap-2 border border-[#173D2B] bg-[#FFFFFF] px-5 py-2 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] disabled:opacity-50 cursor-pointer"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Start Recording</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="btn-pill inline-flex items-center gap-2 bg-[#173D2B] px-5 py-2 text-xs font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-xs font-light text-[#777C75]">
                  Audio recording is unavailable in this browser. Type your response below.
                </span>
              )}
            </div>

            {/* Live Microphone Level Bar (AnalyserNode) */}
            {(isTestingMic || isRecording) && (
              <div className="border-t border-[#B9CBAA]/50 pt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#777C75]">
                  <span>
                    {isTestingMic
                      ? 'Microphone test active — speak normally'
                      : 'Live microphone input level'}
                  </span>
                  <span className="text-[#173D2B]">{micLevel}%</span>
                </div>
                <div
                  role="meter"
                  aria-label="Microphone input level"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={micLevel}
                  className="h-2 w-full bg-[#E3EAE0] overflow-hidden"
                >
                  <div
                    className="h-full bg-[#557B45] transition-[width] duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] font-light text-[#777C75]">
              Max recording duration: 2 minutes. Click Stop when done to convert and transcribe.
            </p>
          </div>

          {/* Sharp Living Green Editable Writing Board */}
          <div>
            <textarea
              id="hr-response"
              rows={12}
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Click Start Recording and speak clearly, or write your introduction covering education, skills, projects, and career goal..."
              className="w-full rounded-none border border-[#B9CBAA] bg-[#FFFFFF] p-5 text-base font-light leading-relaxed text-[#20251F] placeholder:text-[#777C75]/65 focus:border-[#173D2B] focus:outline-none transition-colors resize-y"
            />

            {/* Subtle Sage-to-Moss Progress Bar */}
            <div className="mt-2 space-y-1">
              <div className="h-[2px] w-full bg-[#B9CBAA]/50 overflow-hidden">
                <div
                  className="h-full bg-[#557B45] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between font-mono-num text-[11px] text-[#777C75]">
                <span>0</span>
                <span>100 MIN</span>
                <span>200 TARGET</span>
              </div>
            </div>
          </div>

          {/* Mic / Transcription Error Banner with optional Retry Button */}
          {micError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border border-[#173D2B] bg-[#173D2B] px-4 py-3 text-xs font-light text-[#FFFFFF]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#B9CBAA]" />
                <span>{micError}</span>
              </div>
              {canRetryUpload && (
                <button
                  type="button"
                  disabled={transcribing}
                  onClick={handleRetryTranscription}
                  className="btn-pill inline-flex items-center gap-1.5 border border-[#B9CBAA] bg-transparent px-4 py-1.5 text-xs font-normal text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#173D2B] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Speech Analytics Grid */}
          {speechStats?.usedVoice && !isRecording && !transcribing && (
            <div className="border border-[#B9CBAA] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#B9CBAA]/60 px-4 py-3">
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
                  Voice Delivery Analytics
                </span>
                <span className="font-mono-num text-[11px] text-[#557B45]">
                  Target: 110–150 WPM
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#B9CBAA]/55">
                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Duration
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-light text-[#173D2B]">
                    {formatTimer(speechStats.durationSec)}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Words
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-light text-[#173D2B]">
                    {speechStats.wordCount}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    WPM
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-light text-[#173D2B]">
                    {speechStats.wpm}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Fillers
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-light text-[#557B45]">
                    {speechStats.fillerCount}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#777C75]">
                    {speechStats.fillerWords?.length
                      ? speechStats.fillerWords.join(', ')
                      : 'None'}
                  </p>
                </div>

                <div className="p-4 col-span-2 sm:col-span-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#777C75]">
                    Long Pauses (&gt;3s)
                  </p>
                  <p className="mt-1 font-mono-num text-xl font-light text-[#557B45]">
                    {speechStats.pauseCount}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Submit Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#B9CBAA]/60 pt-6">
            <p className="text-xs font-light text-[#777C75]">
              {speechStats?.usedVoice
                ? 'HR score combines 70% content rubric + 30% vocal delivery.'
                : 'Typed responses are evaluated on the 10-point content rubric.'}
            </p>
            <button
              type="submit"
              disabled={submitting || isRecording || transcribing}
              className="btn-pill inline-flex items-center justify-center gap-2 bg-[#173D2B] px-7 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:cursor-not-allowed disabled:bg-[#777C75]/55 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" className="border-white/30 border-t-white" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <span>Submit HR Round</span>
                  <Send className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Preparation Tips Column */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-6">
            <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-[#173D2B]">
              Interview Tips
            </h2>
            <p className="mt-1.5 text-xs font-light text-[#777C75]">
              Cover all four narrative pillars naturally.
            </p>

            <div className="mt-5 divide-y divide-[#B9CBAA]/55">
              {HR_TIPS.map((tip) => {
                const covered = detectedPillars[tip.id];
                return (
                  <div key={tip.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-medium uppercase tracking-[0.12em] text-[#173D2B]">
                        {tip.title}
                      </h3>
                      {covered ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#173D2B] px-2.5 py-0.5 text-[10px] font-normal text-[#FFFFFF]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                          Covered
                        </span>
                      ) : (
                        <span className="text-[11px] font-light text-[#777C75]">
                          Pending
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-light leading-relaxed text-[#777C75]">
                      {tip.description}
                    </p>
                    <p className="mt-2 border-l-2 border-[#557B45] pl-3 text-[11px] italic text-[#20251F]/80">
                      &ldquo;{tip.example}&rdquo;
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
