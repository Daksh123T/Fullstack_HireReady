import axios from 'axios';
import {
  APTITUDE_DURATION_SECONDS,
  APTITUDE_QUESTIONS,
  HR_TIPS,
  TECHNICAL_DURATION_SECONDS,
  TECHNICAL_QUESTIONS,
} from '../data/mockData';
import { evaluateDeliveryScore } from '../utils/speechAnalytics';

// Base API URL (must include /api, e.g. https://api.example.com/api)
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

// Set VITE_USE_MOCK=false in .env when connecting to the live backend
const USE_MOCK_API = import.meta.env.VITE_USE_MOCK !== 'false';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach JWT token from localStorage on every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hireready_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Mock helpers (used while backend is disconnected) ---
const MOCK_USERS_KEY = 'hireready_mock_users';

const DEFAULT_MOCK_USERS = [
  {
    id: 'usr-demo-1',
    name: 'Aarav Sharma',
    email: 'demo@gmail.com',
    password: 'Demo@1234',
    isVerified: true,
  },
];

const delay = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

const createMockJwt = (user) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      iat: Math.floor(Date.now() / 1000),
    })
  );
  const signature = btoa(`hireready_sig_${user.id}`);
  return `${header}.${payload}.${signature}`;
};

const getMockUsers = () => {
  try {
    const raw = localStorage.getItem(MOCK_USERS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(DEFAULT_MOCK_USERS));
      return DEFAULT_MOCK_USERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_MOCK_USERS;
  } catch {
    return DEFAULT_MOCK_USERS;
  }
};

const saveMockUsers = (users) => {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
};

const createApiError = (message, status = 400) => {
  const error = new Error(message);
  error.response = {
    status,
    data: { message },
  };
  return error;
};

// --- Auth APIs ---

export const loginUser = async ({ email, password }) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return data;
  }

  await delay(500);
  const normalizedEmail = email.trim().toLowerCase();
  const users = getMockUsers();
  const existingUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!existingUser) {
    throw createApiError('This Gmail ID is not registered', 404);
  }

  if (existingUser.password !== password) {
    throw createApiError('Incorrect password', 401);
  }

  if (existingUser.isVerified === false) {
    throw createApiError('Please confirm your email first', 403);
  }

  const safeUser = {
    id: existingUser.id,
    name: existingUser.name,
    email: existingUser.email,
  };

  return {
    token: createMockJwt(safeUser),
    user: safeUser,
  };
};

export const loginWithGoogle = async (credential) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/auth/google', { credential });
    return data;
  }

  await delay(450);
  const safeUser = {
    id: 'usr-google-demo',
    name: 'Google Candidate',
    email: 'google.candidate@gmail.com',
  };
  return {
    token: createMockJwt(safeUser),
    name: safeUser.name,
    user: safeUser,
  };
};

export const registerUser = async ({ name, email, password }) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/auth/register', {
      name,
      email,
      password,
    });
    return data;
  }

  await delay(550);
  const normalizedEmail = email.trim().toLowerCase();
  const users = getMockUsers();
  const duplicate = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (duplicate) {
    throw createApiError('This Gmail ID is already registered', 409);
  }

  const verifyToken = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const newUser = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    password,
    isVerified: false,
    verifyToken,
    verifyTokenExpires: Date.now() + 24 * 60 * 60 * 1000,
    lastVerificationSentAt: Date.now(),
  };

  saveMockUsers([...users, newUser]);

  return {
    message: 'Check your mail to confirm your account',
  };
};

export const verifyEmailToken = async (token) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/auth/verify-email', { token });
    return data;
  }

  await delay(450);
  const trimmed = String(token || '').trim();
  if (!trimmed) {
    throw createApiError('Verification token is missing', 400);
  }

  const users = getMockUsers();
  const idx = users.findIndex((u) => u.verifyToken === trimmed);
  if (idx === -1) {
    throw createApiError('Invalid or already used confirmation link.', 400);
  }

  if (!users[idx].verifyTokenExpires || users[idx].verifyTokenExpires < Date.now()) {
    throw createApiError(
      'Confirmation link has expired. Please request a new one.',
      400
    );
  }

  const updated = [...users];
  updated[idx] = {
    ...updated[idx],
    isVerified: true,
    verifyToken: null,
    verifyTokenExpires: null,
  };
  saveMockUsers(updated);

  return { message: 'Email confirmed! Your account is now active.' };
};

export const resendVerificationEmail = async (email) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/auth/resend-verification', { email });
    return data;
  }

  await delay(450);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = getMockUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);

  if (idx === -1) {
    throw createApiError('This Gmail ID is not registered', 404);
  }

  if (users[idx].isVerified !== false) {
    throw createApiError('This account is already verified. Please sign in.', 400);
  }

  const lastSent = users[idx].lastVerificationSentAt || 0;
  const elapsed = Date.now() - lastSent;
  if (lastSent > 0 && elapsed < 60 * 1000) {
    const retryAfter = Math.ceil((60 * 1000 - elapsed) / 1000);
    throw createApiError(
      `Please wait ${retryAfter}s before requesting another confirmation email.`,
      429
    );
  }

  const updated = [...users];
  updated[idx] = {
    ...updated[idx],
    verifyToken: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    verifyTokenExpires: Date.now() + 24 * 60 * 60 * 1000,
    lastVerificationSentAt: Date.now(),
  };
  saveMockUsers(updated);

  return { message: 'Confirmation email resent. Check your inbox.' };
};

// --- Aptitude Round APIs ---

const ACTIVE_DRIVE_KEY = 'hireready_active_drive_id';
const SERVED_QIDS_KEY_PREFIX = 'hireready_qids_';

const saveServedQuestionIds = (round, questions) => {
  const ids = (questions || []).map((q) => q.id || q._id).filter(Boolean);
  localStorage.setItem(`${SERVED_QIDS_KEY_PREFIX}${round}`, JSON.stringify(ids));
};

const getServedQuestionIds = (round) => {
  try {
    const raw = localStorage.getItem(`${SERVED_QIDS_KEY_PREFIX}${round}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getActiveDriveId = (roundResults) =>
  roundResults?.hr?.driveId ||
  roundResults?.technical?.driveId ||
  roundResults?.aptitude?.driveId ||
  localStorage.getItem(ACTIVE_DRIVE_KEY) ||
  null;

const setActiveDriveId = (driveId) => {
  if (driveId) {
    localStorage.setItem(ACTIVE_DRIVE_KEY, driveId);
  }
};

export const fetchAptitudeQuestions = async () => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/questions/aptitude');
    const mapped = (data.questions || []).map((q) => ({
      ...q,
      id: q.id || q._id,
    }));
    saveServedQuestionIds('aptitude', mapped);
    return {
      durationSeconds: APTITUDE_DURATION_SECONDS,
      questions: mapped,
    };
  }

  await delay(350);
  return {
    durationSeconds: APTITUDE_DURATION_SECONDS,
    questions: APTITUDE_QUESTIONS.map(({ correctIndex: _omit, ...rest }) => rest),
  };
};

export const submitAptitudeRound = async ({ answers, timeTakenSeconds }) => {
  if (!USE_MOCK_API) {
    const driveId = localStorage.getItem(ACTIVE_DRIVE_KEY) || undefined;
    const questionIds = getServedQuestionIds('aptitude');
    const { data } = await apiClient.post('/drive/submit/aptitude', {
      driveId,
      answers,
      questionIds,
      timeTakenSeconds,
    });
    setActiveDriveId(data.driveId);
    return {
      round: 'aptitude',
      driveId: data.driveId,
      ...(data.result || {}),
      completedAt: new Date().toISOString(),
    };
  }

  await delay(600);
  const categoryStats = {};
  let correctCount = 0;

  APTITUDE_QUESTIONS.forEach((q) => {
    if (!categoryStats[q.category]) {
      categoryStats[q.category] = { correct: 0, total: 0 };
    }
    categoryStats[q.category].total += 1;

    if (answers[q.id] === q.correctIndex) {
      correctCount += 1;
      categoryStats[q.category].correct += 1;
    }
  });

  const score = Math.round((correctCount / APTITUDE_QUESTIONS.length) * 100);

  return {
    round: 'aptitude',
    score,
    correctCount,
    totalCount: APTITUDE_QUESTIONS.length,
    categoryStats,
    timeTakenSeconds,
    completedAt: new Date().toISOString(),
  };
};

// --- Technical Round APIs ---

export const fetchTechnicalQuestions = async () => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/questions/technical');
    const mapped = (data.questions || []).map((q) => ({
      ...q,
      id: q.id || q._id,
    }));
    saveServedQuestionIds('technical', mapped);
    return {
      durationSeconds: TECHNICAL_DURATION_SECONDS,
      questions: mapped,
    };
  }

  await delay(350);
  return {
    durationSeconds: TECHNICAL_DURATION_SECONDS,
    questions: TECHNICAL_QUESTIONS.map(
      ({ correctIndex: _omitIndex, expectedKeywords: _omitKw, sampleAnswer: _omitSample, ...rest }) =>
        rest
    ),
  };
};

export const submitTechnicalRound = async ({ answers, timeTakenSeconds }) => {
  if (!USE_MOCK_API) {
    const driveId = localStorage.getItem(ACTIVE_DRIVE_KEY) || undefined;
    const questionIds = getServedQuestionIds('technical');
    const { data } = await apiClient.post('/drive/submit/technical', {
      driveId,
      answers,
      questionIds,
      timeTakenSeconds,
    });
    setActiveDriveId(data.driveId);
    return {
      round: 'technical',
      driveId: data.driveId,
      ...(data.result || {}),
      completedAt: new Date().toISOString(),
    };
  }

  await delay(650);
  const topicStats = {};
  let totalPoints = 0;
  let maxPoints = 0;
  let mcqCorrect = 0;
  let mcqTotal = 0;
  let shortAttempted = 0;

  TECHNICAL_QUESTIONS.forEach((q) => {
    if (!topicStats[q.topic]) {
      topicStats[q.topic] = { earned: 0, max: 0 };
    }

    if (q.type === 'mcq') {
      maxPoints += 1;
      mcqTotal += 1;
      topicStats[q.topic].max += 1;

      if (answers[q.id] === q.correctIndex) {
        totalPoints += 1;
        mcqCorrect += 1;
        topicStats[q.topic].earned += 1;
      }
    } else {
      // Short-answer question worth 2 points based on clarity & keyword coverage
      maxPoints += 2;
      topicStats[q.topic].max += 2;
      const text = (answers[q.id] || '').trim().toLowerCase();

      if (text.length > 15) {
        shortAttempted += 1;
        const matchedKeywords = q.expectedKeywords.filter((kw) =>
          text.includes(kw.toLowerCase())
        ).length;

        let earned = 0;
        if (matchedKeywords >= 3 && text.split(/\s+/).length >= 12) {
          earned = 2;
        } else if (matchedKeywords >= 1 || text.split(/\s+/).length >= 8) {
          earned = 1;
        }
        totalPoints += earned;
        topicStats[q.topic].earned += earned;
      }
    }
  });

  const score = Math.round((totalPoints / maxPoints) * 100);

  return {
    round: 'technical',
    score,
    mcqCorrect,
    mcqTotal,
    shortAttempted,
    topicStats,
    timeTakenSeconds,
    completedAt: new Date().toISOString(),
  };
};

// --- HR Round APIs ---

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio'));
    reader.readAsDataURL(blob);
  });

export const transcribeWavAudio = async ({ wavBlob }) => {
  if (!wavBlob) {
    throw new Error('No audio recording available to transcribe.');
  }

  if (USE_MOCK_API) {
    await delay(500);
    return {
      transcript:
        'Hello, I am a final-year computer science student proficient in React, Node.js, and SQL databases.',
    };
  }

  const formData = new FormData();
  formData.append('audio', wavBlob, 'hr-recording.wav');

  const { data } = await apiClient.post('/speech/transcribe', formData, {
    headers: {
      'Content-Type': undefined,
    },
    timeout: 45000,
  });
  return data;
};

export const transcribeHRAudio = async ({ audioBlob }) => {
  if (!audioBlob || USE_MOCK_API) {
    return { transcript: '' };
  }

  const audioBase64 = await blobToBase64(audioBlob);
  const { data } = await apiClient.post(
    '/drive/transcribe',
    {
      audioBase64,
      mimeType: audioBlob.type || 'audio/webm',
    },
    { timeout: 25000 }
  );
  return data;
};

export const submitHRRound = async ({
  responseText,
  wordCount,
  speechStats = null,
  driveId = null,
}) => {
  if (!USE_MOCK_API) {
    const activeDriveId = driveId || localStorage.getItem(ACTIVE_DRIVE_KEY) || undefined;
    const { data } = await apiClient.post('/drive/submit/hr', {
      driveId: activeDriveId,
      text: responseText,
      speechStats,
    });
    setActiveDriveId(data.driveId);
    const serverHr = data.result || {};
    const scoreOutOf10 = serverHr.score ?? 0;
    return {
      round: 'hr',
      driveId: data.driveId,
      score: Math.round((scoreOutOf10 / 10) * 100),
      hrOutOf10: scoreOutOf10,
      contentScore: serverHr.contentScore ?? scoreOutOf10,
      wordCount,
      responseText,
      speech: serverHr.speech || { usedVoice: false },
      feedback: serverHr.feedback || [],
      completedAt: new Date().toISOString(),
    };
  }

  await delay(600);
  const text = String(responseText || '').trim();
  const lower = text.toLowerCase();

  // Content rubric (10 points total: Structure 3, Length 2, Keywords 2, Clarity 2, Closing 1)
  const hasEducation =
    /\b(degree|b\.?tech|b\.?e|bca|mca|b\.?sc|m\.?tech|graduate|student|college|university|computer|engineering|cgpa|pursuing)\b/i.test(
      lower
    );
  const hasSkills =
    /\b(skill|skills|proficient|experienced|react|javascript|python|java|c\+\+|node|express|sql|mongodb|dsa|frontend|backend|full[- ]?stack|tailwind|git)\b/i.test(
      lower
    );
  const hasProjects =
    /\b(project|projects|built|developed|created|designed|implemented|intern|internship|app|application|platform|system|website|api)\b/i.test(
      lower
    );
  const structureScore =
    (hasEducation ? 1 : 0) + (hasSkills ? 1 : 0) + (hasProjects ? 1 : 0);

  const structureComment =
    structureScore === 3
      ? 'Great logical flow covering education, skills, and project experience.'
      : 'Ensure your pitch clearly covers education, core skills, and project experience.';

  let lengthScore = 0;
  let lengthComment = '';
  if (wordCount >= 100 && wordCount <= 200) {
    lengthScore = 2;
    lengthComment = `Ideal length at ${wordCount} words (within the 100–200 word target).`;
  } else if ((wordCount >= 70 && wordCount < 100) || (wordCount > 200 && wordCount <= 240)) {
    lengthScore = 1;
    lengthComment =
      wordCount < 100
        ? `Slightly brief (${wordCount} words). Aim for 100–200 words.`
        : `Slightly long (${wordCount} words). Trim closer to 200 words.`;
  } else {
    lengthComment =
      wordCount < 70
        ? `Too short (${wordCount} words). Target 100–200 words.`
        : `Too lengthy (${wordCount} words). Target 100–200 words.`;
  }

  const techTerms = [
    'react', 'node', 'express', 'mongodb', 'sql', 'javascript', 'typescript',
    'python', 'java', 'c++', 'dsa', 'api', 'database', 'frontend', 'backend',
    'git', 'cloud', 'docker', 'performance', 'team', 'collaborat', 'problem',
  ];
  const matchedKeywordsList = techTerms.filter((kw) => lower.includes(kw));
  const matchedKw = matchedKeywordsList.length;
  const keywordsScore = matchedKw >= 3 ? 2 : matchedKw >= 1 ? 1 : 0;
  const keywordsComment =
    keywordsScore === 2
      ? `Strong use of relevant technical & impact keywords (${matchedKeywordsList.slice(0, 4).join(', ')}).`
      : 'Include more concrete tech stack and engineering keywords to stand out.';

  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgWords = sentences.length > 0 ? wordCount / sentences.length : wordCount;
  const hasFirstPerson = /\b(i|my|i'm|i am|myself)\b/i.test(lower);
  let clarityScore = 0;
  if (sentences.length >= 3 && avgWords >= 6 && avgWords <= 30 && hasFirstPerson) {
    clarityScore = 2;
  } else if (sentences.length >= 2 && wordCount >= 25) {
    clarityScore = 1;
  }
  const clarityComment =
    clarityScore === 2
      ? 'Clear, well-paced sentences with natural first-person delivery.'
      : 'Break long thoughts into 4–6 concise, focused sentences.';

  const hasClosing =
    /\b(goal|aim|aspire|looking forward|excited|eager|contribute|opportunity|role|grow|company|team|career|join)\b/i.test(
      lower
    );
  const closingScore = hasClosing ? 1 : 0;
  const closingComment = hasClosing
    ? 'Effective closing connecting your background to your target role.'
    : 'Add a closing line stating your career goal and excitement to contribute.';

  const contentScore =
    structureScore + lengthScore + keywordsScore + clarityScore + closingScore;

  const feedback = [
    { criterion: 'Structure', score: structureScore, maxScore: 3, comment: structureComment },
    { criterion: 'Length', score: lengthScore, maxScore: 2, comment: lengthComment },
    { criterion: 'Keywords', score: keywordsScore, maxScore: 2, comment: keywordsComment },
    { criterion: 'Clarity', score: clarityScore, maxScore: 2, comment: clarityComment },
    { criterion: 'Closing', score: closingScore, maxScore: 1, comment: closingComment },
  ];

  // Delivery rubric (10 points total if voice was used)
  const delivery = evaluateDeliveryScore(speechStats);
  const hrOutOf10 = delivery.usedVoice
    ? Math.round((contentScore * 0.7 + delivery.deliveryScore * 0.3) * 10) / 10
    : contentScore;

  const score = Math.round((hrOutOf10 / 10) * 100);

  const coveredPillars = [];
  const missingPillars = [];
  HR_TIPS.forEach((tip) => {
    const hit = tip.keywords.some((kw) => lower.includes(kw));
    if (hit) coveredPillars.push(tip.id);
    else missingPillars.push(tip.id);
  });

  const speech = delivery.usedVoice
    ? {
        durationSec: speechStats.durationSec || 0,
        wpm: speechStats.wpm || 0,
        fillerCount: speechStats.fillerCount || 0,
        fillerWords: speechStats.fillerWords || [],
        pauseCount: speechStats.pauseCount || 0,
        usedVoice: true,
        deliveryScore: delivery.deliveryScore,
        breakdown: delivery.breakdown,
        tips: delivery.tips,
      }
    : {
        durationSec: 0,
        wpm: 0,
        fillerCount: 0,
        fillerWords: [],
        pauseCount: 0,
        usedVoice: false,
        deliveryScore: null,
        breakdown: null,
        tips: [],
      };

  return {
    round: 'hr',
    score,
    hrOutOf10,
    contentScore,
    wordCount,
    coveredPillars,
    missingPillars,
    responseText,
    feedback,
    speech,
    completedAt: new Date().toISOString(),
  };
};

// --- History & Topic Breakdown Helpers ---

const getCurrentUserId = () => {
  try {
    const raw = localStorage.getItem('hireready_user');
    return raw ? JSON.parse(raw)?.id || 'guest' : 'guest';
  } catch {
    return 'guest';
  }
};

const getHistoryStorageKey = (userId) => `hireready_history_${userId || getCurrentUserId()}`;

const readMockHistory = (userId) => {
  try {
    const raw = localStorage.getItem(getHistoryStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveMockDriveHistoryEntry = (entry) => {
  const userId = getCurrentUserId();
  const key = getHistoryStorageKey(userId);
  const existing = readMockHistory(userId);

  const idx = existing.findIndex((item) => item.signature === entry.signature);
  let updated;
  if (idx >= 0) {
    updated = [...existing];
    updated[idx] = { ...existing[idx], ...entry, driveId: existing[idx].driveId };
  } else {
    updated = [entry, ...existing];
  }
  localStorage.setItem(key, JSON.stringify(updated));
};

const buildTopicBreakdown = (roundResults) => {
  const items = [];

  const aptStats = roundResults.aptitude?.categoryStats || {};
  Object.entries(aptStats).forEach(([topic, data]) => {
    const pct =
      typeof data?.percentage === 'number'
        ? data.percentage
        : data?.total > 0
          ? Math.round((data.correct / data.total) * 100)
          : 0;
    items.push({ topic, round: 'Aptitude', percentage: pct });
  });

  const techStats = roundResults.technical?.topicStats || {};
  Object.entries(techStats).forEach(([topic, data]) => {
    const pct =
      typeof data?.percentage === 'number'
        ? data.percentage
        : data?.max > 0
          ? Math.round((data.earned / data.max) * 100)
          : 0;
    items.push({ topic, round: 'Technical', percentage: pct });
  });

  return items;
};

export const fetchDriveHistory = async () => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/drive/history');
    return (data.drives || []).map((drive) => {
      const aptScore = drive.roundScores?.aptitude ?? drive.aptitude?.score ?? 0;
      const techScore = drive.roundScores?.technical ?? drive.technical?.score ?? 0;
      const hrOutOf10 = drive.roundScores?.hrOutOf10 ?? drive.hr?.score ?? 0;
      const hrPercent =
        drive.roundScores?.hr ?? Math.round((hrOutOf10 / 10) * 100);

      return {
        driveId: drive.driveId || drive._id,
        probability: drive.probability ?? 0,
        verdict: drive.verdict || 'Needs Improvement',
        roundScores: {
          aptitude: aptScore,
          technical: techScore,
          hr: hrPercent,
          hrOutOf10,
        },
        aptitude: drive.aptitude,
        technical: drive.technical,
        hr: drive.hr,
        weakAreas: drive.weakAreas || [],
        createdAt: drive.createdAt,
      };
    });
  }

  await delay(350);
  const items = readMockHistory();
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

// --- Final Result API ---

export const fetchFinalResult = async (roundResults) => {
  if (!USE_MOCK_API) {
    const driveId = getActiveDriveId(roundResults);
    if (!driveId) {
      throw createApiError('No active placement drive found. Complete at least one round first.', 400);
    }
    const { data } = await apiClient.get(`/drive/result/${driveId}`);

    const aptScore = data.roundPercentages?.aptitude ?? data.aptitude?.score ?? 0;
    const techScore = data.roundPercentages?.technical ?? data.technical?.score ?? 0;
    const hrScore =
      data.roundPercentages?.hr ??
      Math.round(((data.hr?.score ?? 0) / 10) * 100);

    const topicBreakdown = [];
    Object.entries(data.aptitude?.topicScores || {}).forEach(([topic, tData]) => {
      topicBreakdown.push({
        topic,
        round: 'Aptitude',
        percentage: typeof tData === 'number' ? tData : (tData?.percentage ?? 0),
      });
    });
    Object.entries(data.technical?.topicScores || {}).forEach(([topic, tData]) => {
      topicBreakdown.push({
        topic,
        round: 'Technical',
        percentage: typeof tData === 'number' ? tData : (tData?.percentage ?? 0),
      });
    });

    const strengths = [];
    if (aptScore >= 70) {
      strengths.push({
        title: `Strong Aptitude Score (${aptScore}%)`,
        suggestion: 'Keep practicing timed drills to preserve speed under pressure.',
      });
    }
    if (techScore >= 70) {
      strengths.push({
        title: `Solid Technical Fundamentals (${techScore}%)`,
        suggestion: 'Continue explaining core CS concepts with concise real-world examples.',
      });
    }
    if (hrScore >= 75) {
      strengths.push({
        title: `Effective HR Introduction (${data.hr?.score ?? 0}/10)`,
        suggestion: 'Rehearse your 100–200 word pitch aloud to keep delivery natural.',
      });
    }
    if (strengths.length === 0) {
      strengths.push({
        title: 'Completed Practice Placement Drive',
        suggestion: 'Use the topic & delivery feedback below to boost your next attempt.',
      });
    }

    const areasToImprove = (data.weakAreas || []).map((w) => ({
      title: `${w.area}${w.score ? ` (${w.score})` : ''}`,
      suggestion: w.suggestion || 'Practice this area with focused timed exercises.',
    }));
    if (areasToImprove.length === 0) {
      areasToImprove.push({
        title: 'Push for Top-Tier Consistency',
        suggestion: 'Retake the drive to maintain 85%+ across all three rounds.',
      });
    }

    return {
      selectionProbability: data.probability ?? 0,
      verdict: data.verdict || 'Needs Improvement',
      roundScores: [
        { round: 'Aptitude', score: aptScore, fullMark: 100 },
        { round: 'Technical', score: techScore, fullMark: 100 },
        { round: 'HR', score: hrScore, fullMark: 100 },
      ],
      topicBreakdown,
      hrDetails: data.hr
        ? {
            scoreOutOf10: data.hr.score ?? 0,
            contentScore: data.hr.contentScore ?? null,
            feedback: data.hr.feedback || [],
            speech: data.hr.speech || { usedVoice: false },
          }
        : null,
      strengths,
      areasToImprove,
      generatedAt: data.createdAt || new Date().toISOString(),
    };
  }

  await delay(500);

  const aptScore = roundResults.aptitude?.score ?? 0;
  const techScore = roundResults.technical?.score ?? 0;
  const hrScore = roundResults.hr?.score ?? 0;

  // Weighted selection probability
  const selectionProbability = Math.round(
    aptScore * 0.35 + techScore * 0.4 + hrScore * 0.25
  );

  let verdict = 'Needs Improvement';
  if (selectionProbability >= 75) {
    verdict = 'Highly Likely';
  } else if (selectionProbability >= 50) {
    verdict = 'Moderate';
  }

  const strengths = [];
  const areasToImprove = [];

  // Analyze Aptitude
  if (roundResults.aptitude) {
    const stats = roundResults.aptitude.categoryStats || {};
    if (aptScore >= 70) {
      strengths.push({
        title: 'Strong Analytical & Aptitude Foundation',
        suggestion:
          'Maintain your accuracy while shaving a few seconds off multi-step Quantitative problems to keep buffer time.',
      });
    } else {
      const weakCat = Object.entries(stats).sort(
        (a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total
      )[0]?.[0];
      areasToImprove.push({
        title: `Aptitude Speed & Accuracy (${aptScore}%)`,
        suggestion: weakCat
          ? `Focus your daily practice on ${weakCat} questions under a strict 60-second-per-question timer.`
          : 'Practice timed Quantitative, Logical, and Verbal drills to push past the 70% screening cutoff.',
      });
    }
  } else {
    areasToImprove.push({
      title: 'Aptitude Round Not Attempted',
      suggestion:
        'Complete Round 1 (Aptitude) first—most campus drives use it as the initial elimination filter.',
    });
  }

  // Analyze Technical
  if (roundResults.technical) {
    const topicStats = roundResults.technical.topicStats || {};
    const sortedTopics = Object.entries(topicStats).sort(
      (a, b) => b[1].earned / (b[1].max || 1) - a[1].earned / (a[1].max || 1)
    );
    const bestTopic = sortedTopics[0]?.[0];
    const weakestTopic = sortedTopics[sortedTopics.length - 1]?.[0];

    if (techScore >= 70) {
      strengths.push({
        title: `Solid CS Fundamentals${bestTopic ? ` (especially ${bestTopic})` : ''}`,
        suggestion:
          'Continue explaining trade-offs clearly in short-answer questions—interviewers value crisp real-world examples.',
      });
    } else {
      areasToImprove.push({
        title: `Core Technical Concepts${weakestTopic ? ` in ${weakestTopic}` : ''}`,
        suggestion: weakestTopic
          ? `Revise ${weakestTopic} fundamentals and write concise 2–3 line explanations for common interview questions.`
          : 'Review DBMS normalization, OS deadlocks/paging, OOP polymorphism, and graph/tree complexities.',
      });
    }
  } else {
    areasToImprove.push({
      title: 'Technical Round Not Attempted',
      suggestion:
        'Attempt Round 2 to benchmark your readiness across DSA, DBMS, OS, and OOP.',
    });
  }

  // Analyze HR
  if (roundResults.hr) {
    const { wordCount, coveredPillars = [], missingPillars = [] } = roundResults.hr;
    if (hrScore >= 75) {
      strengths.push({
        title: 'Structured & Confident Self-Introduction',
        suggestion:
          'Practice delivering this 100–200 word pitch aloud in 60–75 seconds so it sounds natural and conversational.',
      });
    } else {
      const missingLabel =
        missingPillars.length > 0
          ? `Include your ${missingPillars.join(', ')} to make your pitch complete.`
          : 'Keep your introduction tight and between 100–200 words.';
      areasToImprove.push({
        title:
          wordCount < 100 || wordCount > 200
            ? `HR Pitch Pacing (${wordCount} words)`
            : 'HR Introduction Structure',
        suggestion: `${missingLabel} Aim for the 100–200 word sweet spot covering education, skills, projects, and career goal.`,
      });
    }

    if (coveredPillars.length >= 3 && hrScore < 75) {
      strengths.push({
        title: 'Good Coverage of Key HR Pillars',
        suggestion:
          'Trim filler phrases or expand briefly on project impact to hit the ideal 100–200 word target.',
      });
    }
  } else {
    areasToImprove.push({
      title: 'HR Round Not Attempted',
      suggestion:
        'Complete Round 3 to craft and validate your "Tell me about yourself" pitch.',
    });
  }

  // Ensure at least one strength and one improvement item for a balanced report
  if (strengths.length === 0) {
    strengths.push({
      title: 'Proactive Placement Readiness',
      suggestion:
        'Completing a mock drive early gives you clear visibility into what to sharpen before company visits begin.',
    });
  }

  if (areasToImprove.length === 0) {
    areasToImprove.push({
      title: 'Push from Good to Top-1% Consistency',
      suggestion:
        'Try another timed full drive and aim for 85%+ across all three rounds with zero unanswered questions.',
    });
  }

  const topicBreakdown = buildTopicBreakdown(roundResults);

  const reportPayload = {
    selectionProbability,
    verdict,
    roundScores: [
      { round: 'Aptitude', score: aptScore, fullMark: 100 },
      { round: 'Technical', score: techScore, fullMark: 100 },
      { round: 'HR', score: hrScore, fullMark: 100 },
    ],
    topicBreakdown,
    hrDetails: roundResults.hr
      ? {
          scoreOutOf10:
            roundResults.hr.hrOutOf10 ??
            Math.round(((roundResults.hr.score ?? 0) / 100) * 10 * 10) / 10,
          contentScore: roundResults.hr.contentScore ?? null,
          feedback: roundResults.hr.feedback || [],
          speech: roundResults.hr.speech || { usedVoice: false },
        }
      : null,
    strengths,
    areasToImprove,
    generatedAt: new Date().toISOString(),
  };

  if (roundResults.aptitude || roundResults.technical || roundResults.hr) {
    const signature = [
      roundResults.aptitude?.completedAt || 'none',
      roundResults.technical?.completedAt || 'none',
      roundResults.hr?.completedAt || 'none',
    ].join('|');

    saveMockDriveHistoryEntry({
      driveId: `drv-${Date.now()}`,
      signature,
      probability: selectionProbability,
      verdict,
      roundScores: {
        aptitude: aptScore,
        technical: techScore,
        hr: hrScore,
        hrOutOf10: reportPayload.hrDetails?.scoreOutOf10 ?? 0,
      },
      report: reportPayload,
      createdAt: new Date().toISOString(),
    });
  }

  return reportPayload;
};

export const sendChatMessage = async ({
  message,
  history = [],
  page = 'selection',
  roundInProgress = false,
}) => {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post(
      '/chat',
      {
        message,
        history,
        page,
        roundInProgress,
      },
      { timeout: 25000 }
    );
    return data;
  }

  await delay(500);
  if (roundInProgress && /answer|option\s*[a-d]|solve this/i.test(message)) {
    return {
      reply:
        'Answers are available after submitting the round. However, I can still explain the underlying concept!',
      source: 'guard',
    };
  }
  return {
    reply:
      'HireReady calculates Selection Probability as **Aptitude 30% + Technical 40% + HR 30%** (verdicts at **75%** and **50%**). Connect the backend server for full AI answers!',
    source: 'fallback',
  };
};

export default apiClient;
