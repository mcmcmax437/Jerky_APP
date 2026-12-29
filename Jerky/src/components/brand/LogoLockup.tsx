export function LogoMark({
  className = "h-7 w-7",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path fill="currentColor" d="M2 6h28v4H2zm4 8h20v4H6zm4 8h12v4H10z" />
    </svg>
  );
}

export function LogoLockup() {
  return (
    <span className="inline-flex items-center gap-3 text-bone">
      <LogoMark className="h-4 w-4" />
      <span className="text-sm leading-none font-medium tracking-[0.3em]">JERKY</span>
    </span>
  );
}
