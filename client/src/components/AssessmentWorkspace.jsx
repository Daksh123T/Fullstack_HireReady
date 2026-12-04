import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
} from 'lucide-react';
import { Spinner } from './Spinner';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const formatTime = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function AssessmentWorkspace({
  title,
  subtitle,
  questions,
  durationSeconds,
  submitting,
  onSubmit,
  topicTagsSummary,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedIds, setMarkedIds] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const answersRef = useRef(answers);
  const hasSubmittedRef = useRef(false);
  const secondsLeftRef = useRef(secondsLeft);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  const triggerSubmit = useCallback(
    (isAuto = false) => {
      if (hasSubmittedRef.current) return;
      hasSubmittedRef.current = true;
      setShowConfirmModal(false);
      const timeTakenSeconds = Math.max(0, durationSeconds - secondsLeftRef.current);
      onSubmit({
        answers: answersRef.current,
        timeTakenSeconds,
        isAutoSubmit: isAuto,
      });
    },
    [durationSeconds, onSubmit]
  );

  // Countdown timer with automatic submission on expiry
  useEffect(() => {
    if (!questions.length) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          triggerSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [questions.length, triggerSubmit]);

  const currentQuestion = questions[currentIndex];

  const isQuestionAnswered = useCallback(
    (q) => {
      const val = answers[q.id];
      if (q.type === 'short') {
        return typeof val === 'string' && val.trim().length > 0;
      }
      return typeof val === 'number';
    },
    [answers]
  );

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    questions.forEach((q) => {
      if (isQuestionAnswered(q)) answered += 1;
      if (markedIds[q.id]) marked += 1;
    });
    return {
      answered,
      marked,
      unanswered: questions.length - answered,
    };
  }, [isQuestionAnswered, markedIds, questions]);

  const handleSelectOption = (optionIndex) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleShortAnswerChange = (value) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const toggleMarkForReview = () => {
    setMarkedIds((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  if (!currentQuestion) return null;

  const tagLabel = currentQuestion.topic || currentQuestion.category;
  const isMarked = Boolean(markedIds[currentQuestion.id]);
  const isShortAnswer = currentQuestion.type === 'short';

  const timerUrgent = secondsLeft <= 60;
  const completionPct =
    questions.length > 0 ? Math.round((stats.answered / questions.length) * 100) : 0;

  return (
    <div className="animate-page-enter space-y-8">
      {/* Examination Header Bar */}
      <div className="border-b border-[#173D2B] pb-6 space-y-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {topicTagsSummary && topicTagsSummary.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {topicTagsSummary.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#B9CBAA] bg-[#FFFFFF] px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#557B45]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <h1 className="font-editorial text-3xl sm:text-4xl font-light tracking-[-0.015em] text-[#173D2B]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm font-light text-[#777C75]">{subtitle}</p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div
              className={`flex items-center gap-2.5 border px-4 py-2.5 transition-colors ${
                timerUrgent
                  ? 'border-[#173D2B] bg-[#173D2B] text-[#FFFFFF] animate-pulse'
                  : 'border-[#B9CBAA] bg-[#FFFFFF] text-[#173D2B]'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0 text-[#557B45]" />
              <div className="flex flex-col">
                <span className="text-[10px] font-medium uppercase tracking-[0.14em] opacity-75 leading-none">
                  Time Left
                </span>
                <span className="font-mono-num text-base font-medium leading-tight mt-0.5">
                  {formatTime(secondsLeft)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowConfirmModal(true)}
              className="btn-pill inline-flex items-center gap-2 bg-[#173D2B] px-6 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <Spinner size="sm" className="border-white/30 border-t-white" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Submit</span>
            </button>
          </div>
        </div>

        {/* Living Green Progress Indicator */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#777C75]">
            <span>Progress</span>
            <span className="text-[#173D2B]">
              {stats.answered} / {questions.length} ({completionPct}%)
            </span>
          </div>
          <div className="h-[2px] w-full bg-[#B9CBAA]/50 overflow-hidden">
            <div
              className="h-full bg-[#557B45] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Question Box + Navigator */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Question Area (light distraction-free surface) */}
        <div className="lg:col-span-8 flex flex-col justify-between border border-[#B9CBAA] bg-[#FFFFFF] p-6 sm:p-8">
          <div>
            {/* Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B9CBAA]/55 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-xs font-medium uppercase tracking-[0.12em] text-[#173D2B]">
                  Question {currentIndex + 1} / {questions.length}
                </span>
                {tagLabel && (
                  <span className="rounded-full border border-[#557B45]/45 bg-[#F8F8F2] px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#173D2B]">
                    {tagLabel}
                  </span>
                )}
                {currentQuestion.difficulty && (
                  <span className="rounded-full border border-[#B9CBAA] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-normal uppercase tracking-[0.08em] text-[#777C75]">
                    {currentQuestion.difficulty}
                  </span>
                )}
                {currentQuestion.source === 'ai' && (
                  <span className="rounded-full bg-[#173D2B] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-[#FFFFFF]">
                    AI
                  </span>
                )}
                {isShortAnswer && (
                  <span className="rounded-full bg-[#557B45] px-3 py-0.5 text-[11px] font-normal uppercase tracking-[0.08em] text-[#FFFFFF]">
                    Short Answer
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={toggleMarkForReview}
                className={`btn-pill inline-flex items-center gap-1.5 border px-4 py-1.5 text-xs font-normal cursor-pointer ${
                  isMarked
                    ? 'border-[#173D2B] bg-[#173D2B] text-[#FFFFFF]'
                    : 'border-[#B9CBAA] bg-[#F8F8F2] text-[#20251F] hover:border-[#173D2B]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isMarked ? 'fill-current' : ''}`}
                />
                {isMarked ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            {/* Question Text */}
            <h2 className="mt-7 font-editorial text-2xl sm:text-[28px] font-light leading-snug tracking-[-0.01em] text-[#173D2B]">
              {currentQuestion.question}
            </h2>

            {/* Short Answer OR MCQ Options */}
            {isShortAnswer ? (
              <div className="mt-7 space-y-2">
                <label
                  htmlFor={`short-${currentQuestion.id}`}
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]"
                >
                  Your Answer
                </label>
                <textarea
                  id={`short-${currentQuestion.id}`}
                  rows={6}
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleShortAnswerChange(e.target.value)}
                  placeholder={
                    currentQuestion.placeholder ||
                    'Write a clear, concise explanation (2–4 sentences)...'
                  }
                  className="w-full rounded-none border border-[#B9CBAA] bg-[#F8F8F2] p-4 text-sm font-light leading-relaxed text-[#20251F] placeholder:text-[#777C75]/65 focus:border-[#173D2B] focus:bg-[#FFFFFF] focus:outline-none transition-colors"
                />
                <div className="flex items-center justify-between text-xs text-[#777C75]">
                  <span>Include technical terms and a concise example.</span>
                  <span className="font-mono-num text-[#173D2B]">
                    {(answers[currentQuestion.id] || '').trim()
                      ? (answers[currentQuestion.id] || '').trim().split(/\s+/).length
                      : 0}{' '}
                    words
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-7 space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const selected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`group flex w-full items-center gap-4 rounded-none border p-4 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#173D2B] bg-[#173D2B] text-[#FFFFFF]'
                          : 'border-[#B9CBAA]/75 bg-[#F8F8F2]/60 text-[#20251F] hover:border-[#173D2B] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center border font-mono-num text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#B9CBAA] bg-[#FFFFFF] text-[#173D2B]'
                            : 'border-[#B9CBAA] bg-[#FFFFFF] text-[#557B45] group-hover:border-[#173D2B] group-hover:text-[#173D2B]'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm sm:text-base font-light leading-snug">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Navigation */}
          <div className="mt-10 flex items-center justify-between border-t border-[#B9CBAA]/55 pt-6">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="btn-pill inline-flex items-center gap-1.5 border border-[#173D2B] bg-[#FFFFFF] px-5 py-2.5 text-sm font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:border-[#B9CBAA] disabled:text-[#777C75] disabled:hover:bg-[#FFFFFF] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="btn-pill inline-flex items-center gap-1.5 bg-[#173D2B] px-6 py-2.5 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="btn-pill inline-flex items-center gap-1.5 bg-[#173D2B] px-6 py-2.5 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
              >
                Finish &amp; Submit
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#B9CBAA]/55 pb-3">
              <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B]">
                Question Navigator
              </h3>
              <span className="font-mono-num text-xs text-[#557B45]">
                {stats.answered}/{questions.length}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = isQuestionAnswered(q);
                const marked = Boolean(markedIds[q.id]);
                const active = idx === currentIndex;

                let btnStyle =
                  'border-[#B9CBAA]/80 bg-[#F8F8F2] text-[#777C75] hover:border-[#173D2B]';
                if (marked) {
                  btnStyle =
                    'border-[#557B45] bg-[#FFFFFF] text-[#173D2B] font-medium';
                } else if (answered) {
                  btnStyle = 'border-[#173D2B] bg-[#173D2B] text-[#FFFFFF]';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`relative flex h-10 items-center justify-center rounded-none border font-mono-num text-xs transition-colors cursor-pointer ${btnStyle} ${
                      active ? 'outline-2 outline-[#557B45] outline-offset-2' : ''
                    }`}
                    aria-label={`Go to question ${idx + 1}`}
                  >
                    {idx + 1}
                    {marked && (
                      <span
                        className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#557B45]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[#B9CBAA]/55 pt-4 text-[11px] text-[#777C75]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 bg-[#173D2B]" />
                <span>Answered ({stats.answered})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="relative h-3 w-3 border border-[#557B45] bg-[#FFFFFF]">
                  <span className="absolute top-0.5 right-0.5 h-1 w-1 rounded-full bg-[#557B45]" />
                </span>
                <span>Review ({stats.marked})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 border border-[#B9CBAA] bg-[#F8F8F2]" />
                <span>Unanswered ({stats.unanswered})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 border-2 border-[#557B45] bg-[#FFFFFF]" />
                <span>Current</span>
              </div>
            </div>
          </div>

          <div className="border border-[#B9CBAA] bg-[#FFFFFF] p-4 text-xs leading-relaxed text-[#777C75]">
            <p className="font-medium uppercase tracking-[0.12em] text-[#173D2B] flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#557B45]" />
              Auto-Submit Active
            </p>
            <p className="mt-1.5 font-light">
              Responses submit automatically when the countdown reaches{' '}
              <span className="font-mono-num text-[#173D2B]">00:00</span>.
            </p>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20251F]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-none border border-[#173D2B] bg-[#F8F8F2] p-7 animate-page-enter">
            <h3 className="font-editorial text-2xl font-light text-[#173D2B]">
              Submit {title}?
            </h3>
            <p className="mt-1.5 text-sm font-light text-[#777C75]">
              Review your status before locking in your responses.
            </p>

            <div className="mt-5 grid grid-cols-3 border border-[#B9CBAA] bg-[#FFFFFF] text-center">
              <div className="p-3.5">
                <p className="font-mono-num text-xl font-light text-[#173D2B]">
                  {stats.answered}
                </p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[#777C75]">
                  Answered
                </p>
              </div>
              <div className="border-x border-[#B9CBAA] p-3.5">
                <p className="font-mono-num text-xl font-light text-[#557B45]">
                  {stats.marked}
                </p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[#777C75]">
                  Review
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono-num text-xl font-light text-[#777C75]">
                  {stats.unanswered}
                </p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[#777C75]">
                  Remaining
                </p>
              </div>
            </div>

            {stats.unanswered > 0 && (
              <p className="mt-4 border border-[#173D2B] bg-[#173D2B] px-3.5 py-2.5 text-xs font-light text-[#FFFFFF]">
                You still have {stats.unanswered} unanswered{' '}
                {stats.unanswered === 1 ? 'question' : 'questions'}.
              </p>
            )}

            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="btn-pill border border-[#173D2B] bg-[#FFFFFF] px-5 py-2.5 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerSubmit(false)}
                className="btn-pill inline-flex items-center gap-2 bg-[#173D2B] px-6 py-2.5 text-xs font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:opacity-50 cursor-pointer"
              >
                {submitting && (
                  <Spinner size="sm" className="border-white/30 border-t-white" />
                )}
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
