export function VerifiedBadge({
  size = 15,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="Администратор"
      title="Администратор"
      className={`inline-flex shrink-0 items-center justify-center text-accent ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M12 2l2.4 1.8 3-.4 1.2 2.8 2.8 1.2-.4 3L22 12l-1.8 2.4.4 3-2.8 1.2-1.2 2.8-3-.4L12 22l-2.4-1.8-3 .4-1.2-2.8-2.8-1.2.4-3L1.2 12l1.8-2.4-.4-3 2.8-1.2L6.6 2.6l3 .4L12 2z"
        />
        <path
          d="m8.2 12.1 2.5 2.5 5.2-5.3"
          stroke="var(--color-accent-ink)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
