import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

const TRANSCRIBE_PROMPT =
  'Transcribe this audio exactly, word for word, in English. Keep filler words such as um, uh and like. Return only the transcript text.';

/**
 * Transcribes recorded spoken HR audio using Google Gemini multimodal API.
 */
export const transcribeAudioBase64 = async ({
  audioBase64,
  mimeType = 'audio/wav',
}) => {
  dotenv.config({ override: true });
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const errMsg = 'GEMINI_API_KEY is missing or invalid on the server.';
    console.error('[SpeechTranscriber]', errMsg);
    return { transcript: '', reason: 'missing_api_key', error: errMsg };
  }

  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return { transcript: '', reason: 'empty_audio', error: 'Empty audio payload.' };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const cleanMime = String(mimeType).split(';')[0].trim() || 'audio/wav';

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            { text: TRANSCRIBE_PROMPT },
            {
              inlineData: {
                mimeType: cleanMime,
                data: audioBase64,
              },
            },
          ],
        },
      ],
    });

    const transcript = String(response?.text || '')
      .replace(/^```[\s\S]*?\n|```$/g, '')
      .trim();

    return { transcript };
  } catch (err) {
    console.error('[SpeechTranscriber] Gemini transcription failed:', err);
    return {
      transcript: '',
      reason: 'transcription_failed',
      error: err?.message || 'Gemini audio transcription failed.',
    };
  }
};
