export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="var(--accent)" />
        <path d="M32 12 L37 27 L52 32 L37 37 L32 52 L27 37 L12 32 L27 27 Z" fill="var(--paper)" />
        <circle cx="46" cy="18" r="3.5" fill="var(--gold)" />
      </svg>
      <span className="logo-word">
        Anima<em>ginaire</em>
      </span>
    </span>
  )
}
