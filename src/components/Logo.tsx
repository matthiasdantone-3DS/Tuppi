export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" fill="#F4C95D" />
      <path d="M19 27h26v17a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7V27Z" fill="#183F33" />
      <path d="M32 27c0-8 5-13 13-13 0 8-5 13-13 13Z" fill="#EF6A3A" />
      <path d="M32 27c-1-5-4-8-9-9" fill="none" stroke="#183F33" strokeWidth="4" strokeLinecap="round" />
      <circle cx="26" cy="36" r="2" fill="#FFFDF8" />
      <circle cx="38" cy="36" r="2" fill="#FFFDF8" />
      <path d="M27 43c3 3 7 3 10 0" fill="none" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">tuppi</span>
    </span>
  );
}
