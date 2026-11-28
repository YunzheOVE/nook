import type { Mode } from "@/config";

type Props = {
  mode: Mode;
  running: boolean;
  fraction: number; // 1 = fresh candle, 0 = burned down
  candlesToday: number;
};

// Rain streaks are generated once; the whole group slides down in one CSS animation.
// The second copy sits one step up and right, so the diagonal loop is seamless.
const DROPS = Array.from({ length: 60 }, (_, i) => {
  const x = (i * 157) % 900;
  const y = (i * 89) % 440;
  const len = 14 + ((i * 7) % 16);
  return { x, y, len };
});

export function Room({ mode, running, fraction, candlesToday }: Props) {
  const resting = mode !== "focus";
  return (
    <div className="room" data-resting={resting} data-running={running} aria-hidden="true">
      <div className="room-window">
        <svg viewBox="0 0 700 440" preserveAspectRatio="xMidYMid slice">
          <rect width="700" height="440" fill="var(--sky)" />
          <circle cx="600" cy="27" r="16" fill="var(--moon)" opacity="0.9" />
          <path
            d="M0 440V330h60v-40h50v60h40v-90h70v70h50v-30h60v70h40v-110h80v90h40v-50h60v80h50v-40h100v140z"
            fill="var(--city-2)"
          />
          <path
            d="M0 440V370h80v-30h70v50h60v-40h90v40h50v-60h70v60h80v-30h60v40h70v-20h70v90z"
            fill="var(--city)"
          />
          <g className="room-rain">
            {["0 0", "132 -440"].map((offset) => (
              <g key={offset} transform={`translate(${offset})`}>
                {DROPS.map((d, i) => (
                  <line
                    key={i}
                    x1={d.x}
                    y1={d.y}
                    x2={d.x - d.len * 0.3}
                    y2={d.y + d.len}
                    stroke="var(--rain)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                ))}
              </g>
            ))}
          </g>
        </svg>
        <div className="room-transom" />
      </div>
      <div className="room-sill" />

      <div className="room-desk" />

      <svg className="room-lamp" viewBox="-80 0 320 300">
        {/* light cone: a flat translucent shape, shown only on breaks */}
        <path className="room-lamp-light" d="M0 110h160l80 182H-80z" fill="var(--lamp)" />
        <path d="M30 0h100l30 110H0z" fill="var(--lamp-shade)" />
        <rect x="72" y="110" width="16" height="170" fill="var(--lamp-stem)" />
        <rect x="35" y="276" width="90" height="16" rx="8" fill="var(--lamp-stem)" />
      </svg>

      <svg className="room-books" viewBox="0 0 220 120">
        <rect x="0" y="20" width="44" height="100" rx="3" fill="#6e5aa8" />
        <rect x="46" y="0" width="36" height="120" rx="3" fill="#d98a5b" />
        <rect x="84" y="14" width="50" height="106" rx="3" fill="#3d6b7d" />
        <rect x="136" y="30" width="38" height="90" rx="3" fill="#c4a35a" />
        <rect x="176" y="8" width="44" height="112" rx="3" fill="#8a4f6b" />
      </svg>

      <div className="room-pool" data-lit={running && !resting} style={{ ["--burn" as string]: fraction }} />
      <div className="room-candle" style={{ ["--burn" as string]: fraction }}>
        <div className="room-flame" data-lit={running && !resting} />
        <div className="room-wax" />
        <div className="room-dish" />
      </div>

      <div className="room-shelf">
        <div className="room-stubs">
          {Array.from({ length: Math.min(candlesToday, 12) }, (_, i) => (
            <span key={i} className="room-stub" />
          ))}
        </div>
        <div className="room-plank">
          <span className="room-bracket" />
          <span className="room-bracket" />
        </div>
        <p className="room-shelf-caption">
          {candlesToday === 0 ? "No candles yet today" : `${candlesToday} ${candlesToday === 1 ? "candle" : "candles"} today`}
        </p>
      </div>
    </div>
  );
}
