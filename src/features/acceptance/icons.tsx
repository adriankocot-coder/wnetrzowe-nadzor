// Ikona statusu „Częściowo" — wypełnione pół-koło (czytelniejsze niż outline).
export function HalfCircle({
  size = 16,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M12 3 a9 9 0 0 1 0 18 z" fill="currentColor" />
    </svg>
  );
}
