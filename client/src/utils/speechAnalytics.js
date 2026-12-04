// Speech analytics & delivery scoring helpers for the HR Round

export const FILLER_WORDS_LIST = [
  'you know',
  'basically',
  'actually',
  'like',
  'um',
  'uh',
  'so',
];

/**
 * Counts total words in a string.
 */
export const countWords = (text = '') => {
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

/**
 * Detects target filler words (um, uh, like, basically, actually, you know, so)
 * and returns both total count and the unique list of fillers used.
 */
export const analyzeFillers = (text = '') => {
  const lower = String(text).toLowerCase();
  const used = [];
  let totalCount = 0;

  FILLER_WORDS_LIST.forEach((phrase) => {
    // Allow elongated hesitation sounds like "umm" or "uhh"
    const pattern =
      phrase === 'um'
        ? '\\bum+\\b'
        : phrase === 'uh'
          ? '\\buh+\\b'
          : `\\b${phrase.replace(/\s+/g, '\\s+')}\\b`;
    const regex = new RegExp(pattern, 'gi');
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      totalCount += matches.length;
      used.push(phrase);
    }
  });

  return {
    fillerCount: totalCount,
    fillerWords: used,
  };
};

/**
 * Builds frontend speechStats from a completed recording session.
 */
export const computeSpeechStats = ({
  spokenText = '',
  durationSec = 0,
  pauseCount = 0,
  usedVoice = false,
}) => {
  const safeDuration = Math.max(0, Math.round(durationSec));
  const spokenWordCount = countWords(spokenText);
  const wpm =
    safeDuration > 0 && spokenWordCount > 0
      ? Math.round((spokenWordCount / safeDuration) * 60)
      : 0;
  const { fillerCount, fillerWords } = analyzeFillers(spokenText);

  return {
    durationSec: safeDuration,
    wordCount: spokenWordCount,
    wpm,
    fillerCount,
    fillerWords,
    pauseCount,
    usedVoice,
  };
};

/**
 * Scores voice delivery out of 10 (Pace 4, Fillers 3, Pauses 3)
 * and generates one improvement tip for each weak metric.
 */
export const evaluateDeliveryScore = (speechStats) => {
  if (!speechStats || !speechStats.usedVoice) {
    return {
      usedVoice: false,
      deliveryScore: null,
      breakdown: null,
      tips: [],
    };
  }

  const durationSec = Number(speechStats.durationSec) || 0;
  const wpm = Number(speechStats.wpm) || 0;
  const fillerCount = Number(speechStats.fillerCount) || 0;
  const pauseCount = Number(speechStats.pauseCount) || 0;
  const wordCount =
    Number(speechStats.wordCount) ||
    (durationSec > 0 && wpm > 0 ? Math.round((wpm * durationSec) / 60) : 0);

  // 1. Pace (max 4): ideal 110-150 WPM
  let pace = 0;
  if (wpm >= 110 && wpm <= 150) {
    pace = 4;
  } else if ((wpm >= 95 && wpm < 110) || (wpm > 150 && wpm <= 170)) {
    pace = 3;
  } else if ((wpm >= 75 && wpm < 95) || (wpm > 170 && wpm <= 195)) {
    pace = 2;
  } else if (wpm > 0) {
    pace = 1;
  }

  // 2. Fillers (max 3): fewer fillers per 100 words is better
  const fillersPer100 =
    wordCount > 0 ? (fillerCount / wordCount) * 100 : fillerCount > 0 ? 100 : 0;

  let fillers = 0;
  if (fillerCount === 0 || fillersPer100 <= 1) {
    fillers = 3;
  } else if (fillersPer100 <= 3) {
    fillers = 2;
  } else if (fillersPer100 <= 6) {
    fillers = 1;
  } else {
    fillers = 0;
  }

  // 3. Pauses (max 3): fewer long pauses (>3s) is better
  let pauses = 0;
  if (pauseCount === 0) {
    pauses = 3;
  } else if (pauseCount === 1) {
    pauses = 2;
  } else if (pauseCount <= 3) {
    pauses = 1;
  } else {
    pauses = 0;
  }

  const deliveryScore = pace + fillers + pauses;
  const tips = [];

  if (pace < 4) {
    if (wpm === 0) {
      tips.push(
        'Speak clearly into the microphone so your speaking pace (110–150 WPM) can be captured.'
      );
    } else if (wpm < 110) {
      tips.push(
        `Your pace was ${wpm} WPM (a bit slow). Aim for 110–150 WPM to sound energetic and confident.`
      );
    } else {
      tips.push(
        `Your pace was ${wpm} WPM (a bit fast). Slow down slightly toward 110–150 WPM for clearer articulation.`
      );
    }
  }

  if (fillers < 3) {
    const usedLabel =
      Array.isArray(speechStats.fillerWords) && speechStats.fillerWords.length > 0
        ? ` (${speechStats.fillerWords.join(', ')})`
        : '';
    tips.push(
      `Reduce filler words${usedLabel} by taking a brief half-second breath between sentences instead.`
    );
  }

  if (pauses < 3) {
    tips.push(
      `You had ${pauseCount} long pause${pauseCount === 1 ? '' : 's'} (>3s). Rehearse smooth transitions between Education, Skills, Projects, and Goal.`
    );
  }

  return {
    usedVoice: true,
    deliveryScore,
    breakdown: { pace, fillers, pauses },
    tips,
  };
};
