export function LogoMark({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="codembly-logo"
    >
      <rect width="32" height="32" rx="8" fill="currentColor" className="logo-bg" />
      <rect x="9.5" y="9.5" width="13" height="13" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="13.5" y="13.5" width="5" height="5" rx="1" fill="#A8C7FA" />
      <path
        d="M13 6V9.5M19 6V9.5M13 22.5V26M19 22.5V26M6 13H9.5M6 19H9.5M22.5 13H26M22.5 19H26"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
