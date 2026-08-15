export function WardIcon({ className = "", glow = true }: { className?: string; glow?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${glow ? "ward-glow" : ""} ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="32" cy="53" rx="14" ry="4" fill="#2a1638" />
      <path d="M32 46 L20 50 L32 54 L44 50 Z" fill="#4a2a5e" stroke="#7a4a90" strokeWidth="1" />
      <path
        d="M32 4 L48 24 L32 50 L16 24 Z"
        fill="url(#wardGemGradient)"
        stroke="#ff8fd6"
        strokeWidth="1.5"
      />
      <path d="M32 4 L48 24 L32 26 Z" fill="#ffb3e0" opacity="0.55" />
      <path d="M16 24 L32 4 L32 26 Z" fill="#ff2fb0" opacity="0.35" />
      <path d="M16 24 L32 50 L32 26 Z" fill="#c40e7f" opacity="0.55" />
      <path d="M48 24 L32 50 L32 26 Z" fill="#8f0a5e" opacity="0.65" />
      <circle cx="32" cy="24" r="3.2" fill="#fff0fa" opacity="0.9" />
      <defs>
        <linearGradient id="wardGemGradient" x1="16" y1="4" x2="48" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff9ede" />
          <stop offset="45%" stopColor="#ff2fb0" />
          <stop offset="100%" stopColor="#8f0a5e" />
        </linearGradient>
      </defs>
    </svg>
  );
}
