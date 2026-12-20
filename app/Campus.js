export default function Campus() {
  const trees = (xs, color) =>
    xs.map(([x, y, s]) => (
      <use
        key={x}
        href="#pine"
        transform={`translate(${x} ${y}) scale(${s})`}
        fill={color}
      />
    ));
  return (
    <svg className="campus" aria-hidden="true" viewBox="0 0 680 320">
      <defs>
        <path
          id="pine"
          d="M0 0L-10 28l5-2-13 24 8-3-17 28 13-5-20 31 29-8v18h9V93l30 8-20-31 13 5-17-28 8 3L5 26l5 2Z"
        />
        <pattern
          id="glass"
          width="29"
          height="35"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#600e24" d="M0 0h29v35H0z" />
          <path fill="#e4595b" d="M2 2h24v30H2z" />
          <path fill="#ffa584" d="M2 2h24L2 29z" />
        </pattern>
        <linearGradient id="fade">
          <stop stopColor="#980029" />
          <stop offset=".4" stopColor="#980029" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="430" cy="171" r="132" fill="#ec5156" />
      <path
        fill="#fd8270"
        d="M250 130h206l-61-6-27-8-34 7zm187-35h171l-49-4-28-8-22 6z"
      />
      {Array.from({ length: 55 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 97) % 680}
          cy={(i * i * 21) % 237}
          r={(i % 3) * 0.65 + 0.6}
          fill="#ffc2b1"
          opacity=".68"
        />
      ))}
      {trees(
        Array.from({ length: 19 }, (_, i) => [
          35 + i * 37,
          125 + ((i * 77) % 72),
          1.6,
        ]),
        "#b82038",
      )}
      <path fill="#720822" d="M87 245l242-90 351 53v112H87z" />
      <g transform="matrix(1,-.16,0,1,121,215)">
        <path fill="#ba2538" d="M0 0h283v155H0z" />
        <path fill="url(#glass)" d="M0 35h283v70H0z" />
        <path
          stroke="#650d24"
          strokeWidth="9"
          d="M0 0h283M0 33h283M0 105h283"
        />
        <path stroke="#ffad9b" strokeWidth="4" d="M0 -5h283" />
      </g>
      <path fill="#5b0920" d="M421 99l103 48v156H421z" />
      <path fill="#820d27" d="M494 171l186 34v104H494z" />
      <path stroke="#fd9889" strokeWidth="5" d="M503 168l177 32" />
      <g transform="matrix(1,-.23,0,1,267,135)">
        <path fill="#d53b43" d="M0 0h158v235H0z" />
        <path fill="url(#glass)" d="M17 70h124v135H17z" />
        <path stroke="#6c0722" strokeWidth="9" d="M-6 0h170M8 68h142" />
        <path stroke="#ffbeaa" strokeWidth="5" d="M-6 -6h170M8 62h142" />
        <text
          x="79"
          y="48"
          fill="#ffe2cc"
          fontFamily="Georgia,serif"
          fontSize="36"
          textAnchor="middle"
          fontWeight="bold"
        >
          RIDER
        </text>
      </g>
      <path d="M247 247l207-26 84 18-205 23Z" fill="#ffd1ba" />
      <path d="M247 247l207-19 84 11v13l-81-6-210 18Z" fill="#500b22" />
      <path
        stroke="#570922"
        strokeWidth="13"
        d="M268 260v60m171-84v84m79-77v77"
      />
      {trees(
        [
          [92, 127, 2],
          [159, 173, 1.4],
          [215, 199, 1.2],
          [550, 121, 2],
          [623, 65, 2.7],
          [677, 123, 2],
        ],
        "#670820",
      )}
      <path fill="#670820" d="M0 269q200-17 328 21t352-21v60H0" />
      {trees(
        [
          [121, 163, 1.6],
          [187, 221, 1],
          [587, 166, 1.6],
          [656, 137, 2],
        ],
        "#49091d",
      )}
      <path fill="#49091d" d="M0 300Q250 320 680 266v54H0" />
      <path fill="url(#fade)" d="M0 0h680v320H0z" />
    </svg>
  );
}
