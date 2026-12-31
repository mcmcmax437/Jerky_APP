export function LogoMark({
  className = "h-7 w-7",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="2 5 28 18" className={className} aria-hidden="true">
      <path fill="currentColor" d="M2 6h28v4H2zm4 8h20v4H6zm4 8h12v4H10z" />
    </svg>
  );
}

export function LogoLockup() {
  return (
    <span className="inline-flex flex-col items-center gap-1.5 text-bone">
      <LogoMark className="h-6 w-7" />
      <span className="pl-[0.26em] text-[15px] leading-none font-medium tracking-[0.26em]">JERKY</span>
    </span>
  );
}
