export function SparkMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <ellipse
          key={index}
          cx="32"
          cy="16"
          rx="6.5"
          ry="14"
          fill="#FFC220"
          transform={`rotate(${index * 60} 32 32)`}
        />
      ))}
    </svg>
  );
}
