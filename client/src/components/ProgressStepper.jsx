import { Check } from 'lucide-react';
import { useDrive } from '../context/DriveContext';

const STEPS = [
  { key: 'aptitude', label: 'Aptitude', number: '01' },
  { key: 'technical', label: 'Technical', number: '02' },
  { key: 'hr', label: 'HR Interview', number: '03' },
  { key: 'result', label: 'Result', number: '04' },
];

export default function ProgressStepper({ currentStep }) {
  const { completedRounds } = useDrive();

  return (
    <nav aria-label="Placement drive progress" className="w-full py-2">
      <ol className="flex items-center justify-between gap-2 sm:gap-4">
        {STEPS.map((step, index) => {
          const isCompleted =
            step.key === 'result'
              ? currentStep === 'result'
              : completedRounds[step.key];
          const isActive = currentStep === step.key;
          const isLast = index === STEPS.length - 1;

          return (
            <li
              key={step.key}
              className={`flex items-center ${isLast ? 'shrink-0' : 'flex-1'}`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-mono-num transition-all duration-500 ${
                    isActive
                      ? 'bg-[#173D2B] text-[#FFFFFF]'
                      : isCompleted
                        ? 'bg-[#557B45] text-[#FFFFFF]'
                        : 'border border-[#B9CBAA] bg-[#FFFFFF] text-[#777C75]'
                  }`}
                >
                  {isCompleted && !isActive ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.25]" />
                  ) : (
                    step.number
                  )}
                </div>
                <span
                  className={`hidden md:inline text-xs uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? 'font-medium text-[#173D2B]'
                      : isCompleted
                        ? 'font-normal text-[#557B45]'
                        : 'font-light text-[#777C75]'
                  }`}
                >
                  {step.label}
                </span>
                <span
                  className={`md:hidden text-[11px] uppercase tracking-[0.1em] ${
                    isActive
                      ? 'font-medium text-[#173D2B]'
                      : isCompleted
                        ? 'text-[#557B45]'
                        : 'text-[#777C75]'
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {!isLast && (
                <div className="mx-2 sm:mx-4 h-px flex-1 bg-[#B9CBAA]/60 overflow-hidden">
                  <div
                    className={`h-full bg-[#173D2B] transition-all duration-700 ${
                      isCompleted ? 'w-full' : isActive ? 'w-1/2' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
