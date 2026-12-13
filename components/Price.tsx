export function Price({ cents, className = "" }: { cents: number; className?: string }) {
  const dollars = Math.floor(cents / 100);
  const remainder = String(cents % 100).padStart(2, "0");

  return (
    <span className={`font-semibold text-ink ${className}`}>
      <span className="align-super text-[0.62em] font-bold">$</span>
      {dollars.toLocaleString("en-US")}
      <span className="align-super text-[0.62em] font-bold">{remainder}</span>
    </span>
  );
}
