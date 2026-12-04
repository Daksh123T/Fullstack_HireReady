import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, Play, RotateCcw } from 'lucide-react';
import grovePhoto from '../assets/sylva/card-ecostove.jpg';
import { useAuth } from '../context/AuthContext';
import { useDrive } from '../context/DriveContext';
import ProgressStepper from '../components/ProgressStepper';

const ROUNDS = [
  {
    key: 'aptitude',
    number: '01',
    label: 'APTITUDE',
    title: 'Aptitude Screening',
    subtitle: 'Quantitative Aptitude, Logical Reasoning and Verbal Ability',
    description:
      'Timed multiple-choice assessment measuring numerical accuracy, analytical deduction, and verbal comprehension under campus drive time pressure.',
    duration: '15 mins',
    format: 'Timed MCQs',
    path: '/round/aptitude',
  },
  {
    key: 'technical',
    number: '02',
    label: 'TECHNICAL',
    title: 'Technical Evaluation',
    subtitle: 'DBMS, Operating Systems, DSA and OOP',
    description:
      'Core computer science assessment spanning database normalization, OS scheduling, data structures, and object-oriented design with short answers.',
    duration: '15 mins',
    format: 'MCQs & Short Answer',
    path: '/round/technical',
  },
  {
    key: 'hr',
    number: '03',
    label: 'HR INTERVIEW',
    title: 'HR Conversation',
    subtitle: 'Tell Me About Yourself, written responses and voice-based interview',
    description:
      'Structured communication workspace with live voice-to-board transcription, pacing, filler detection, and pause analysis.',
    duration: 'Self-paced',
    format: 'Written & Voice',
    path: '/round/hr',
  },
];

export default function SelectionPage() {
  const { user } = useAuth();
  const {
    roundResults,
    completedRounds,
    completedCount,
    startFullDriveMode,
    resetDrive,
  } = useDrive();
  const navigate = useNavigate();

  const [warningModal, setWarningModal] = useState(null);

  const readinessPercent = Math.round((completedCount / 3) * 100);

  const handleStartFullDrive = () => {
    startFullDriveMode(true);
    navigate('/round/aptitude');
  };

  const handleOpenRound = (round, index) => {
    const roundNumber = index + 1;

    if (roundNumber > 1 && !completedRounds.aptitude) {
      setWarningModal({
        targetRound: round,
        message: 'We recommend finishing Round 1 first',
        recommendedPath: '/round/aptitude',
        recommendedLabel: 'Start Round 1 Instead',
      });
      return;
    }

    if (roundNumber === 3 && !completedRounds.technical) {
      setWarningModal({
        targetRound: round,
        message:
          'We recommend finishing Round 1 and Round 2 first before jumping into the HR Interview.',
        recommendedPath: '/round/technical',
        recommendedLabel: 'Start Round 2 Instead',
      });
      return;
    }

    startFullDriveMode(false);
    navigate(round.path);
  };

  const confirmProceedAnyway = () => {
    if (!warningModal) return;
    const targetPath = warningModal.targetRound.path;
    setWarningModal(null);
    startFullDriveMode(false);
    navigate(targetPath);
  };

  return (
    <div className="animate-page-enter space-y-12">
      {/* Editorial Welcome Header */}
      <section className="space-y-7 border-b border-[#B9CBAA] pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#557B45]">
            Placement Readiness Dashboard
          </span>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-[#557B45] bg-[#FFFFFF] px-3.5 py-1 font-mono-num text-xs text-[#173D2B]">
              {completedCount} / 3 Rounds Completed ({readinessPercent}%)
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={resetDrive}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#777C75] hover:text-[#173D2B] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-end">
          <div className="lg:col-span-8">
            <h1 className="font-editorial text-[44px] sm:text-[60px] lg:text-[68px] font-light leading-[1.02] tracking-[-0.015em] text-[#173D2B]">
              Welcome back, {user?.name || 'Candidate'}.
            </h1>
            <p className="mt-3 max-w-2xl text-base font-light leading-relaxed text-[#777C75]">
              Progress cleanly through your three placement stages in sequence to
              unlock your composite Selection Probability report.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-3">
            <button
              type="button"
              onClick={handleStartFullDrive}
              className="btn-pill inline-flex items-center gap-2.5 bg-[#173D2B] px-6 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Start Full Drive</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/result')}
              className="btn-pill inline-flex items-center gap-2 border border-[#173D2B] bg-[#FFFFFF] px-5 py-3 text-sm font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
            >
              <span>View Results</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Placement Readiness Stepper + Living Green Nature Banner */}
      <section className="space-y-8 border-b border-[#B9CBAA] pb-10">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#777C75]">
              Placement Readiness Progress
            </p>
            <span className="font-mono-num text-xs text-[#557B45]">
              {readinessPercent}% Complete
            </span>
          </div>
          <ProgressStepper
            currentStep={completedCount === 3 ? 'result' : 'aptitude'}
          />
        </div>

        {/* Sharp Editorial Nature Banner */}
        <div className="grid grid-cols-1 border border-[#B9CBAA] bg-[#FFFFFF] lg:grid-cols-12">
          <div className="lg:col-span-6 overflow-hidden bg-[#20251F]">
            <img
              src={grovePhoto}
              alt="Sunlit moss and stone canopy"
              className="h-52 sm:h-60 w-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-between p-7 sm:p-8">
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#557B45]">
              Full Drive Simulation
            </span>
            <p className="my-3 font-editorial text-2xl sm:text-3xl font-light leading-snug text-[#173D2B]">
              Steady clarity across every round.
            </p>
            <p className="text-sm font-light leading-relaxed text-[#777C75]">
              Begin sequentially with Aptitude, move into core Computer Science
              evaluation, and close with your voice-analyzed HR introduction.
            </p>
          </div>
        </div>
      </section>

      {/* Three Editorial Placement Sections */}
      <section aria-label="Placement Rounds" className="border-t border-[#173D2B]">
        {ROUNDS.map((round, index) => {
          const isCompleted = completedRounds[round.key];
          const result = roundResults[round.key];

          return (
            <article
              key={round.key}
              className="grid grid-cols-1 gap-6 border-b border-[#B9CBAA] py-9 lg:grid-cols-12 lg:items-center"
            >
              {/* Index & Completion Badge */}
              <div className="lg:col-span-3 flex items-center justify-between lg:block">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-num text-2xl font-light text-[#557B45]">
                    {round.number}
                  </span>
                  <span className="text-xs font-medium uppercase tracking-[0.18em] text-[#173D2B]">
                    {round.label}
                  </span>
                </div>
                <div className="lg:mt-3">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#173D2B] px-3.5 py-1 text-[11px] font-normal text-[#FFFFFF]">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                      Completed ({result?.score}%)
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-[#B9CBAA] bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-normal text-[#777C75]">
                      Pending
                    </span>
                  )}
                </div>
              </div>

              {/* Section Editorial Copy */}
              <div className="lg:col-span-6 space-y-2">
                <h2 className="font-editorial text-3xl font-light tracking-[-0.015em] text-[#173D2B]">
                  {round.title}
                </h2>
                <p className="text-xs font-medium text-[#557B45]">
                  {round.subtitle}
                </p>
                <p className="text-sm font-light leading-relaxed text-[#777C75] max-w-xl">
                  {round.description}
                </p>
              </div>

              {/* Metadata & Action Pill */}
              <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col lg:items-end justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs font-mono-num text-[#777C75]">
                  <span>{round.duration}</span>
                  <span>•</span>
                  <span>{round.format}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenRound(round, index)}
                  className={`btn-pill inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-normal cursor-pointer ${
                    isCompleted
                      ? 'border border-[#173D2B] bg-[#FFFFFF] text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF]'
                      : 'bg-[#173D2B] text-[#FFFFFF] hover:bg-[#557B45]'
                  }`}
                >
                  <span>{isCompleted ? 'Retake Round' : `Start ${round.label}`}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Recommended Round Order Warning Modal */}
      {warningModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20251F]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-none border border-[#173D2B] bg-[#F8F8F2] p-7 animate-page-enter">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#173D2B] bg-[#FFFFFF] text-[#173D2B]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-editorial text-2xl font-light text-[#173D2B]">
                  Recommended Round Order
                </h3>
                <p className="mt-1.5 text-sm font-light leading-relaxed text-[#777C75]">
                  {warningModal.message}. Real placement drives evaluate earlier rounds
                  before unlocking {warningModal.targetRound.title}.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
              <button
                type="button"
                onClick={confirmProceedAnyway}
                className="btn-pill border border-[#173D2B] bg-[#FFFFFF] px-5 py-2.5 text-xs font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
              >
                Open {warningModal.targetRound.title} Anyway
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = warningModal.recommendedPath;
                  setWarningModal(null);
                  navigate(dest);
                }}
                className="btn-pill bg-[#173D2B] px-5 py-2.5 text-xs font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
              >
                {warningModal.recommendedLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
