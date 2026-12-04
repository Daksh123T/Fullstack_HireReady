export default function CircularGauge({ percentage = 0, verdict = 'Moderate' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const size = 216;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    verdict === 'Highly Likely'
      ? '#173D2B'
      : verdict === 'Moderate'
        ? '#557B45'
        : '#777C75';

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90 transform"
          role="img"
          aria-label={`Selection Probability: ${clamped}%`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E3EAE0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono-num text-5xl font-light tracking-tight text-[#173D2B]">
            {clamped}%
          </span>
          <span className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#777C75]">
            Probability
          </span>
        </div>
      </div>

      <p className="mt-4 text-sm font-light tracking-[-0.01em] text-[#20251F]">
        Selection Probability:{' '}
        <span className="font-medium text-[#173D2B]">{clamped}%</span>
      </p>
    </div>
  );
}
