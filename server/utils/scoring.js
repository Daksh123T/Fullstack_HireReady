const TOPIC_SUGGESTIONS = {
  Quantitative:
    'Practice percentage, ratio, time-work, and speed-distance shortcuts under a 60-second timer.',
  Logical:
    'Drill syllogisms, number series, coding-decoding, and blood relation puzzles daily.',
  Verbal:
    'Review subject-verb agreement, contextual vocabulary, and error-spotting rules.',
  DBMS:
    'Revise normalization (1NF–BCNF), ACID properties, indexing, and SQL joins/GROUP BY.',
  OS:
    'Focus on process vs thread scheduling, deadlock Coffman conditions, paging, and thrashing.',
  DSA:
    'Practice time/space complexities, tree/graph traversals (BFS/DFS), and hash/heap trade-offs.',
  OOP:
    'Review polymorphism, abstraction vs interfaces, SOLID principles, and inheritance rules.',
};

const HR_CRITERION_SUGGESTIONS = {
  Structure:
    'Organize your pitch in order: Education -> Core Skills -> Key Projects -> Career Goal.',
  Length:
    'Aim for 100–200 words (roughly 60–75 seconds when spoken aloud).',
  Keywords:
    'Include specific technologies, tools, and measurable project outcomes.',
  Clarity:
    'Use 4–6 concise sentences with clear transitions instead of one long run-on paragraph.',
  Closing:
    'End with a forward-looking sentence explaining why you want the role and how you will contribute.',
};

const normalizeAnswersMap = (answers) => {
  if (!answers) return {};
  if (Array.isArray(answers)) {
    return answers.reduce((acc, item) => {
      if (item && item.questionId != null) {
        acc[String(item.questionId)] = item.answer ?? item.selected ?? item.option;
      }
      return acc;
    }, {});
  }
  return answers;
};

export const scoreMcqRound = (questions, rawAnswers) => {
  const answersMap = normalizeAnswersMap(rawAnswers);
  const topicBuckets = {};
  let totalCorrect = 0;

  questions.forEach((q) => {
    const qId = String(q._id);
    if (!topicBuckets[q.topic]) {
      topicBuckets[q.topic] = { correct: 0, total: 0 };
    }
    topicBuckets[q.topic].total += 1;

    const submitted = answersMap[qId];
    let resolvedChoice = submitted;

    if (typeof submitted === 'number' && Array.isArray(q.options)) {
      resolvedChoice = q.options[submitted];
    }

    const isCorrect =
      typeof resolvedChoice === 'string' &&
      resolvedChoice.trim().toLowerCase() === q.answer.trim().toLowerCase();

    if (isCorrect) {
      totalCorrect += 1;
      topicBuckets[q.topic].correct += 1;
    }
  });

  const topicScores = {};
  Object.entries(topicBuckets).forEach(([topic, stats]) => {
    topicScores[topic] = {
      correct: stats.correct,
      total: stats.total,
      percentage: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    };
  });

  const score =
    questions.length > 0 ? Math.round((totalCorrect / questions.length) * 100) : 0;

  return {
    score,
    correctCount: totalCorrect,
    totalCount: questions.length,
    topicScores,
  };
};

/**
 * Scores voice delivery out of 10 (Pace 4, Fillers 3, Pauses 3)
 * and builds one improvement tip for each weak metric.
 */
export const scoreHrDelivery = (speechStats, wordCount = 0) => {
  if (!speechStats || !speechStats.usedVoice) {
    return {
      durationSec: 0,
      wpm: 0,
      fillerCount: 0,
      fillerWords: [],
      pauseCount: 0,
      usedVoice: false,
      deliveryScore: null,
      breakdown: { pace: null, fillers: null, pauses: null },
      tips: [],
    };
  }

  const durationSec = Math.max(0, Number(speechStats.durationSec) || 0);
  const wpm = Math.max(0, Number(speechStats.wpm) || 0);
  const fillerCount = Math.max(0, Number(speechStats.fillerCount) || 0);
  const fillerWords = Array.isArray(speechStats.fillerWords)
    ? speechStats.fillerWords.map((w) => String(w))
    : [];
  const pauseCount = Math.max(0, Number(speechStats.pauseCount) || 0);

  const effectiveWords =
    wordCount > 0
      ? wordCount
      : durationSec > 0 && wpm > 0
        ? Math.round((wpm * durationSec) / 60)
        : 0;

  // Pace (max 4): full marks at 110-150 WPM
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

  // Fillers (max 3): fewer fillers per 100 words is better
  const fillersPer100 =
    effectiveWords > 0
      ? (fillerCount / effectiveWords) * 100
      : fillerCount > 0
        ? 100
        : 0;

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

  // Pauses (max 3): fewer long pauses (>3s) is better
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
    const usedList = fillerWords.length > 0 ? ` (${fillerWords.join(', ')})` : '';
    tips.push(
      `Reduce filler words${usedList} by pausing silently for half a second between sentences.`
    );
  }

  if (pauses < 3) {
    tips.push(
      `You had ${pauseCount} long pause${pauseCount === 1 ? '' : 's'} (>3s). Practice smooth transitions between Education, Skills, Projects, and Goal.`
    );
  }

  return {
    durationSec,
    wpm,
    fillerCount,
    fillerWords,
    pauseCount,
    usedVoice: true,
    deliveryScore,
    breakdown: { pace, fillers, pauses },
    tips,
  };
};

export const scoreHrResponse = (rawText = '', speechStats = null) => {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();
  const words = text ? text.split(/\s+/) : [];
  const wordCount = words.length;

  // 1. Structure (max 3): education/background + skills + projects/experience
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

  const missingStructure = [];
  if (!hasEducation) missingStructure.push('education');
  if (!hasSkills) missingStructure.push('core skills');
  if (!hasProjects) missingStructure.push('projects/experience');

  const structureComment =
    structureScore === 3
      ? 'Great logical flow covering education, skills, and project experience.'
      : `Add ${missingStructure.join(', ')} to make your introduction structurally complete.`;

  // 2. Length (max 2): target 100-200 words
  let lengthScore = 0;
  let lengthComment = '';
  if (wordCount >= 100 && wordCount <= 200) {
    lengthScore = 2;
    lengthComment = `Ideal length at ${wordCount} words (within the 100–200 word target).`;
  } else if ((wordCount >= 70 && wordCount < 100) || (wordCount > 200 && wordCount <= 240)) {
    lengthScore = 1;
    lengthComment =
      wordCount < 100
        ? `Slightly brief (${wordCount} words). Expand to at least 100 words with project impact.`
        : `Slightly long (${wordCount} words). Trim down closer to 200 words to stay crisp.`;
  } else {
    lengthScore = 0;
    lengthComment =
      wordCount < 70
        ? `Too short (${wordCount} words). Aim for 100–200 words.`
        : `Too lengthy (${wordCount} words). Keep it concise between 100–200 words.`;
  }

  // 3. Keywords (max 2): specific technical/impact terms
  const techTerms = [
    'react',
    'node',
    'express',
    'mongodb',
    'sql',
    'javascript',
    'typescript',
    'python',
    'java',
    'c++',
    'dsa',
    'api',
    'database',
    'frontend',
    'backend',
    'git',
    'cloud',
    'docker',
    'performance',
    'team',
    'collaborat',
    'problem',
  ];
  const matchedKeywords = techTerms.filter((kw) => lower.includes(kw));
  let keywordsScore = 0;
  if (matchedKeywords.length >= 3) keywordsScore = 2;
  else if (matchedKeywords.length >= 1) keywordsScore = 1;

  const keywordsComment =
    keywordsScore === 2
      ? `Strong use of relevant technical & impact keywords (${matchedKeywords.slice(0, 4).join(', ')}).`
      : 'Include more concrete tech stack and engineering keywords to stand out.';

  // 4. Clarity (max 2): sentence structure and readability
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const avgWordsPerSentence =
    sentences.length > 0 ? wordCount / sentences.length : wordCount;
  const hasFirstPerson = /\b(i|my|i'm|i am|myself)\b/i.test(lower);

  let clarityScore = 0;
  if (sentences.length >= 3 && avgWordsPerSentence >= 6 && avgWordsPerSentence <= 30 && hasFirstPerson) {
    clarityScore = 2;
  } else if (sentences.length >= 2 && wordCount >= 25) {
    clarityScore = 1;
  }

  const clarityComment =
    clarityScore === 2
      ? 'Clear, well-paced sentences with natural first-person delivery.'
      : 'Break long thoughts into 4–6 clear, focused sentences for smoother delivery.';

  // 5. Closing (max 1): career goal / role alignment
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

  const speech = scoreHrDelivery(speechStats, wordCount);

  // Combine 70% content + 30% delivery when voice was used; otherwise use content alone
  const totalScore = speech.usedVoice
    ? Math.round((contentScore * 0.7 + speech.deliveryScore * 0.3) * 10) / 10
    : contentScore;

  const feedback = [
    { criterion: 'Structure', score: structureScore, maxScore: 3, comment: structureComment },
    { criterion: 'Length', score: lengthScore, maxScore: 2, comment: lengthComment },
    { criterion: 'Keywords', score: keywordsScore, maxScore: 2, comment: keywordsComment },
    { criterion: 'Clarity', score: clarityScore, maxScore: 2, comment: clarityComment },
    { criterion: 'Closing', score: closingScore, maxScore: 1, comment: closingComment },
  ];

  return {
    text,
    wordCount,
    score: totalScore,
    contentScore,
    feedback,
    speech,
  };
};

export const computeFinalDriveEvaluation = (drive) => {
  const aptitudePercent = drive.aptitude?.score ?? 0;
  const technicalPercent = drive.technical?.score ?? 0;
  const hrScore = drive.hr?.score ?? 0;
  const hrPercent = Math.round((hrScore / 10) * 100);

  // Probability = Aptitude% x 0.30 + Technical% x 0.40 + HR% x 0.30
  const probability = Math.round(
    aptitudePercent * 0.3 + technicalPercent * 0.4 + hrPercent * 0.3
  );

  let verdict = 'Needs Improvement';
  if (probability >= 75) {
    verdict = 'Highly Likely';
  } else if (probability >= 50) {
    verdict = 'Moderate';
  }

  const weakAreas = [];

  // Collect lowest topics from Aptitude & Technical
  const topicEntries = [];
  ['aptitude', 'technical'].forEach((roundKey) => {
    const topicScores = drive[roundKey]?.topicScores || {};
    Object.entries(topicScores).forEach(([topic, data]) => {
      const pct = typeof data === 'number' ? data : (data?.percentage ?? 0);
      topicEntries.push({ round: roundKey, topic, percentage: pct });
    });
  });

  topicEntries.sort((a, b) => a.percentage - b.percentage);

  const lowTopics = topicEntries.filter((t) => t.percentage < 75);
  const selectedTopics =
    lowTopics.length > 0 ? lowTopics.slice(0, 3) : topicEntries.slice(0, 1);

  selectedTopics.forEach((item) => {
    weakAreas.push({
      area: `${item.topic} (${item.round})`,
      score: `${item.percentage}%`,
      suggestion:
        TOPIC_SUGGESTIONS[item.topic] ||
        `Review core ${item.topic} concepts and solve timed practice questions.`,
    });
  });

  // Collect weak HR criteria
  const hrFeedback = Array.isArray(drive.hr?.feedback) ? drive.hr.feedback : [];
  const lowHrCriteria = hrFeedback
    .filter((c) => c.score < c.maxScore)
    .sort((a, b) => a.score / a.maxScore - b.score / b.maxScore);

  lowHrCriteria.slice(0, 2).forEach((item) => {
    weakAreas.push({
      area: `HR ${item.criterion}`,
      score: `${item.score}/${item.maxScore}`,
      suggestion:
        HR_CRITERION_SUGGESTIONS[item.criterion] || item.comment,
    });
  });

  // Collect weak HR delivery metrics if voice was used
  const speech = drive.hr?.speech;
  if (speech?.usedVoice && speech?.breakdown) {
    const { pace, fillers, pauses } = speech.breakdown;
    if (pace != null && pace < 4) {
      weakAreas.push({
        area: 'HR Speaking Pace',
        score: `${pace}/4`,
        suggestion:
          speech.tips?.find((t) => t.includes('WPM')) ||
          'Aim for an ideal speaking pace of 110–150 WPM.',
      });
    }
    if (fillers != null && fillers < 3) {
      weakAreas.push({
        area: 'HR Filler Words',
        score: `${fillers}/3`,
        suggestion:
          speech.tips?.find((t) => t.includes('filler')) ||
          'Replace filler words (um, uh, like, basically) with brief silent pauses.',
      });
    }
    if (pauses != null && pauses < 3) {
      weakAreas.push({
        area: 'HR Long Pauses',
        score: `${pauses}/3`,
        suggestion:
          speech.tips?.find((t) => t.includes('pause')) ||
          'Keep pauses under 3 seconds by rehearsing smooth transitions.',
      });
    }
  }

  // Handle unattempted rounds cleanly
  if (drive.aptitude?.score == null) {
    weakAreas.push({
      area: 'Aptitude Round',
      score: 'Not Attempted',
      suggestion: 'Complete the Aptitude round to benchmark your speed and accuracy.',
    });
  }
  if (drive.technical?.score == null) {
    weakAreas.push({
      area: 'Technical Round',
      score: 'Not Attempted',
      suggestion: 'Complete the Technical round across DBMS, OS, DSA, and OOP.',
    });
  }
  if (drive.hr?.score == null) {
    weakAreas.push({
      area: 'HR Round',
      score: 'Not Attempted',
      suggestion: 'Submit your 100–200 word "Tell me about yourself" pitch.',
    });
  }

  return {
    probability,
    verdict,
    weakAreas,
    roundPercentages: {
      aptitude: aptitudePercent,
      technical: technicalPercent,
      hr: hrPercent,
    },
  };
};
