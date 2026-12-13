export function Stars({ rating, count }: { rating: number; count: number }) {
  const rounded = Math.round(rating);

  return (
    <p className="flex items-center gap-1 text-xs text-muted">
      <span aria-hidden="true" className="tracking-tight text-spark">
        {"★★★★★".slice(0, rounded)}
        <span className="text-neutral-300">{"★★★★★".slice(rounded)}</span>
      </span>
      <span className="sr-only">{rating} out of 5 stars.</span>
      <span>{count.toLocaleString("en-US")}</span>
    </p>
  );
}
