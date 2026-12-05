export function BrandMark({
  compact = false,
  showTagline = true,
}: {
  compact?: boolean;
  showTagline?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold leading-none text-white"
      >
        e
      </span>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold tracking-tight text-ink">
            e-prácticas
          </span>
          {showTagline && (
            <span className="block truncate text-[9px] font-medium uppercase tracking-widest text-faint">
              Aprende · Aplica · Crece
            </span>
          )}
        </div>
      )}
    </div>
  );
}
