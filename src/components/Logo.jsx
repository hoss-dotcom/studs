// The Studs logo: a stack of glowing Roblox-style bricks
export default function Logo({ size = 52, showName = true }) {
  return (
    <div className="logo">
      <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden="true">
        <defs>
          <linearGradient id="studsGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb547" />
            <stop offset="1" stopColor="#ff4f7b" />
          </linearGradient>
        </defs>
        <rect width="256" height="256" rx="60" fill="#14121f" />
        <g fill="url(#studsGrad)">
          {/* bottom brick */}
          <rect x="44" y="146" width="168" height="62" rx="12" />
          {/* top brick */}
          <rect x="78" y="88" width="100" height="52" rx="12" />
          {/* studs */}
          <rect x="96" y="66" width="24" height="18" rx="6" />
          <rect x="136" y="66" width="24" height="18" rx="6" />
          <rect x="58" y="124" width="24" height="18" rx="6" />
          <rect x="174" y="124" width="24" height="18" rx="6" />
        </g>
      </svg>
      {showName && <span>st<b>uds</b></span>}
    </div>
  )
}
