export function Spinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-4 w-4 border-[1.5px]',
    md: 'h-6 w-6 border-2',
    lg: 'h-10 w-10 border-2',
  };

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-[#B9CBAA] border-t-[#173D2B] ${sizes[size] || sizes.md} ${className}`}
    />
  );
}

export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
      <Spinner size="lg" />
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#777C75]">
        {message}
      </p>
    </div>
  );
}
