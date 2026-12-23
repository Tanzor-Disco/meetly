export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sea">
          <stop stopColor="#38bdf8" />
          <stop offset=".19" stopColor="#13d6b2" />
          <stop offset=".55" stopColor="#63ebcb" />
          <stop offset=".85" stopColor="#2dc1e4" />
          <stop offset="1" stopColor="#7d9dff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#sea)" strokeWidth="1" opacity=".38">
        {Array.from({ length: 38 }, (_, i) => (
          <path
            key={i}
            d={`M-30 ${142 + i * 4.6} C 135 ${98 - i * 2.5}, 195 ${400 + i}, 400 ${301 + i * 3} S 864 404, 1060 356 C 1220 ${315 - i * 5}, 1340 ${86 + i * 6}, 1470 ${152 - i * 2.2}`}
          />
        ))}
      </g>
    </svg>
  )
}
