export const FALLBACK_ERROR_REPLY =
  "I'm having trouble right now. Please try again in a moment.";

export const LIVE_ROUND_ANSWER_BLOCK_REPLY =
  'Answers are available after submitting the round. However, I can still explain the underlying concept or formula if that helps!';

export const FAQ_ENTRIES = [
  {
    id: 'selection-probability',
    keywords: [
      'selection probability',
      'probability',
      'calculated',
      'calculation',
      'scoring',
      'weightage',
      'weight',
      'verdict',
      'highly likely',
      'moderate',
      'percentage',
    ],
    answer:
      'HireReady calculates your **Selection Probability** using a weighted formula across all three rounds:\n- **Aptitude**: 30%\n- **Technical**: 40%\n- **HR Interview**: 30%\n\nVerdicts are awarded based on your composite score:\n- **75% and above**: Highly Likely\n- **50% – 74%**: Moderate\n- **Below 50%**: Needs Improvement',
  },
  {
    id: 'tell-me-about-yourself',
    keywords: [
      'tell me about yourself',
      'self introduction',
      'introduce yourself',
      'hr tips',
      'hr intro',
    ],
    answer:
      'Use a crisp **100–200 word** Present–Past–Future structure for **Tell Me About Yourself**:\n- **Present**: Your degree, branch, and core strengths.\n- **Past**: 1–2 impactful projects, internships, or skills (mention measurable outcomes).\n- **Future**: Why this role excites you and what you hope to contribute.\n\nKeep your tone conversational and aim for **110–150 WPM** if using voice input.',
  },
  {
    id: 'dbms-normalization',
    keywords: [
      'normalization',
      'normal form',
      '1nf',
      '2nf',
      '3nf',
      'bcnf',
      'dbms',
      'redundancy',
    ],
    answer:
      '**Normalization** organizes database tables to reduce redundancy and prevent insert/update/delete anomalies:\n- **1NF**: Atomic values only, no repeating groups.\n- **2NF**: In 1NF and no partial dependency on a composite primary key.\n- **3NF**: In 2NF and no transitive dependency (non-key attributes depend only on the key).\n- **BCNF**: Every determinant is a candidate key.',
  },
  {
    id: 'improve-aptitude',
    keywords: [
      'improve aptitude',
      'aptitude score',
      'quantitative',
      'logical reasoning',
      'verbal',
      'speed',
      'accuracy',
      'aptitude',
    ],
    answer:
      'To boost your **Aptitude score**:\n- **Skip & Mark**: Do not spend over 90 seconds on one question—use **Mark for Review** and secure easy marks first.\n- **Master core ratios**: Percentages, Profit & Loss, Time & Work, and Speed/Distance cover most Quant questions.\n- **Mental math**: Practice fractions-to-percentages (e.g., 1/8 = 12.5%) to save time.',
  },
  {
    id: 'three-rounds-overview',
    keywords: [
      'three rounds',
      'rounds',
      'how hireready works',
      'placement drive',
      'full drive',
      'selection page',
      'workflow',
    ],
    answer:
      'A full **HireReady Placement Drive** mirrors campus hiring in three stages:\n- **Round 1 — Aptitude**: Timed MCQs across Quantitative, Logical, and Verbal Ability.\n- **Round 2 — Technical**: Core CS MCQs plus 2 short-answer questions (DBMS, OS, DSA, OOP).\n- **Round 3 — HR Interview**: Typed or voice-recorded "Tell Me About Yourself" evaluation.\n\nClick **Start Full Drive** on the dashboard to complete all rounds in order.',
  },
  {
    id: 'hr-voice-analytics',
    keywords: [
      'voice',
      'microphone',
      'mic',
      'wpm',
      'filler',
      'pause',
      'speech',
      'delivery',
      'recording',
    ],
    answer:
      'During the **HR Round**, clicking **Start Recording** transcribes your speech directly onto the writing board and analyzes your delivery:\n- **Target Pace**: 110–150 WPM.\n- **Filler Words**: Tracks "um", "uh", "like", "basically", etc.\n- **Long Pauses**: Counts gaps longer than 3 seconds.\n\nWhen voice is used, your HR score combines **70% content rubric + 30% vocal delivery**.',
  },
  {
    id: 'pdf-report',
    keywords: [
      'pdf',
      'report',
      'download',
      'result page',
      'results',
      'strengths',
      'weak areas',
    ],
    answer:
      'On the **Final Result** page, you can view your Selection Probability gauge, round scores, topic breakdown, HR delivery metrics, strengths, and areas to improve. Click **Download Report (PDF)** to save a formatted A4 placement report.',
  },
  {
    id: 'login-verification',
    keywords: [
      'login',
      'register',
      'signup',
      'gmail',
      'confirm email',
      'verification',
      'verify',
      'password',
    ],
    answer:
      'HireReady uses verified **@gmail.com** accounts:\n- Passwords require 8+ characters with uppercase, lowercase, a number, and a special character.\n- After registering, open the confirmation link sent to your Gmail inbox (expires in 24 hours).\n- If needed, use the **Resend confirmation email** button (60-second cooldown).',
  },
  {
    id: 'dsa-basics',
    keywords: [
      'dsa',
      'data structure',
      'algorithm',
      'time complexity',
      'big o',
      'array',
      'linked list',
      'tree',
      'stack',
      'queue',
      'hash',
    ],
    answer:
      'Key **DSA** concepts tested in campus drives:\n- **Arrays vs Linked Lists**: O(1) index access vs O(1) insertion/deletion at known nodes.\n- **Hash Maps**: O(1) average lookup/insert.\n- **Stacks (LIFO) & Queues (FIFO)**: Useful for DFS/BFS and expression parsing.\n- **Binary Search**: O(log n) on sorted data.',
  },
  {
    id: 'oop-concepts',
    keywords: [
      'oop',
      'object oriented',
      'encapsulation',
      'abstraction',
      'inheritance',
      'polymorphism',
      'overloading',
      'overriding',
    ],
    answer:
      'The four pillars of **OOP**:\n- **Encapsulation**: Bundling data and methods with access control (e.g., private fields + getters).\n- **Abstraction**: Exposing essential behavior while hiding implementation details.\n- **Inheritance**: Reusing properties/behavior from a parent class.\n- **Polymorphism**: Same interface behaving differently (compile-time overloading vs runtime overriding).',
  },
  {
    id: 'os-concepts',
    keywords: [
      'operating system',
      'deadlock',
      'process',
      'thread',
      'scheduling',
      'semaphore',
      'mutex',
      'paging',
      'virtual memory',
    ],
    answer:
      'Core **Operating Systems** revision points:\n- **Process vs Thread**: Processes have separate memory spaces; threads share memory within a process.\n- **Deadlock Conditions**: Mutual exclusion, hold and wait, no preemption, circular wait.\n- **Scheduling**: FCFS, SJF, Priority, and Round Robin (time quantum).',
  },
  {
    id: 'technical-short-answer',
    keywords: [
      'short answer',
      'technical round',
      'technical score',
      'coding',
      'dbms os dsa',
    ],
    answer:
      'The **Technical Round** combines core CS multiple-choice questions with **2 short-answer questions**. For short answers, write 2–4 concise sentences using accurate keywords (e.g., ACID properties, normalization, indexing, time complexity) plus a brief example.',
  },
  {
    id: 'timer-auto-submit',
    keywords: [
      'timer',
      'time left',
      'auto submit',
      'auto-submit',
      'countdown',
      'time ran out',
    ],
    answer:
      'Both Aptitude and Technical rounds have a countdown timer. If time reaches **00:00**, HireReady automatically submits whatever answers you have selected so you never lose your progress.',
  },
  {
    id: 'analytics-progress',
    keywords: [
      'progress',
      'analytics',
      'history',
      'past attempts',
      'trend',
      'retake',
    ],
    answer:
      'Open **Analytics** from the top navigation bar to view your total attempts, best score, average readiness, and multi-attempt progression charts. You can click **View Result** on any past attempt or start a **Retake Drive** anytime.',
  },
  {
    id: 'resume-basics',
    keywords: [
      'resume',
      'cv',
      'projects',
      'ats',
      'skills section',
    ],
    answer:
      'Campus **Resume Basics**:\n- Keep it **1 page**, clean, and scannable.\n- List 2–3 strong technical projects with your tech stack and measurable impact (e.g., "reduced query time by 35%").\n- Group skills clearly (Languages, Frameworks, Databases, Tools) and prepare to explain every line item in your HR/Technical interview.',
  },
  {
    id: 'strengths-weaknesses',
    keywords: [
      'strength',
      'weakness',
      'greatest weakness',
      'behavioral',
      'hr question',
    ],
    answer:
      'For **Strengths & Weaknesses** in HR interviews:\n- Back every strength with a short real example from a project or teamwork experience.\n- For a weakness, pick a genuine non-fatal skill (e.g., public speaking or over-detailing) and highlight the concrete steps you take to improve it.',
  },
];

const STOP_WORDS = new Set([
  'the',
  'is',
  'a',
  'an',
  'in',
  'on',
  'for',
  'to',
  'of',
  'and',
  'or',
  'my',
  'how',
  'what',
  'why',
  'can',
  'you',
  'me',
  'do',
  'i',
  'does',
  'about',
  'with',
]);

/**
 * Matches a user message against built-in placement/app FAQs using keyword scoring.
 * Returns null if no strong match exists so callers can show the generic fallback message.
 */
export function matchFaqFallback(message = '') {
  const normalized = String(message || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return null;

  const tokens = normalized
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  let bestEntry = null;
  let bestScore = 0;

  for (const entry of FAQ_ENTRIES) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(kw)) {
        // Multi-word phrase matches carry higher confidence
        score += kw.includes(' ') ? 3 : 2;
      } else if (tokens.some((t) => kw.includes(t) && t.length >= 4)) {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestScore >= 2 && bestEntry ? bestEntry.answer : null;
}
