export function WardIcon({ className = "", glow = true }: { className?: string; glow?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${glow ? "ward-glow" : ""} ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M32 6 L54 32 L32 58 L10 32 Z"
        fill="url(#wardGemGradient)"
        stroke="#ff8fd6"
        strokeWidth="1.5"
      />
      <path d="M32 6 L54 32 L32 28 Z" fill="#ffb3e0" opacity="0.55" />
      <path d="M10 32 L32 6 L32 28 Z" fill="#ff2fb0" opacity="0.3" />
      <path d="M10 32 L32 58 L32 28 Z" fill="#a78bfa" opacity="0.5" />
      <path d="M54 32 L32 58 L32 28 Z" fill="#8f0a5e" opacity="0.65" />
      <circle cx="32" cy="28" r="3.4" fill="#fff0fa" opacity="0.9" />
      <defs>
        <linearGradient id="wardGemGradient" x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff9ede" />
          <stop offset="45%" stopColor="#ff2fb0" />
          <stop offset="100%" stopColor="#8f0a5e" />
        </linearGradient>
      </defs>
    </svg>
  );
}
