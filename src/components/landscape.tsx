export function Landscape() {
  return (
    <svg
      viewBox="0 0 600 340"
      role="img"
      aria-label="Illustration of a Malaysian rural community with solar rooftops"
      className="landscape"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#d9efee" />
          <stop offset="1" stopColor="#f3f9ed" />
        </linearGradient>
        <linearGradient id="hill" x2="0" y2="1">
          <stop stopColor="#4b9e7a" />
          <stop offset="1" stopColor="#b0d995" />
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#sky)" />
      <circle cx="440" cy="78" r="34" fill="#f7d789" />
      <path d="M-40 210 90 87 171 172 270 61 396 203 470 120 650 220V340H0Z" fill="#b2d4c8" />
      <path d="M-10 229 122 145 250 246 385 127 610 238V340H0Z" fill="#77b59a" />
      <path d="M0 250Q140 175 290 250T600 210V340H0" fill="url(#hill)" />
      <path d="M0 300Q240 205 600 284V340H0" fill="#c2dda2" />
      <path
        d="M-20 329Q280 238 620 313M150 350Q340 264 620 337"
        fill="none"
        stroke="#e8efc2"
        strokeWidth="13"
      />
      <g transform="translate(267 178)">
        <path d="M-26 43 52-7 145 38Z" fill="#375d57" />
        <path d="M-10 43H130V107H-10Z" fill="#f2e4b8" />
        <path d="M130 43 145 38V97L130 107" fill="#c5bc8f" />
        <path d="M-10 106V120M130 106V119M52 106V119" stroke="#6b7f61" strokeWidth="6" />
        <rect x="8" y="56" width="25" height="23" fill="#517c77" />
        <rect x="75" y="55" width="31" height="24" fill="#517c77" />
        <path d="M20 56V79M90 55V79" stroke="#e5d7ab" strokeWidth="2" />
        <rect x="45" y="65" width="18" height="42" fill="#547260" />
        <path d="M21 24 53 3 108 31 72 32Z" fill="#285e73" stroke="#b8d5d6" />
        <path d="m36 15 54 17m-1-28 17 27M68 12l-17 20m29-14-14 14" stroke="#9abfc7" />
      </g>
      <g fill="#297756">
        <path d="M103 287V184h5v103" />
        <ellipse cx="105" cy="212" rx="27" ry="40" />
        <path d="M487 296V202h5v94" />
        <ellipse cx="489" cy="231" rx="25" ry="39" />
      </g>
      <g fill="#43976a">
        <ellipse cx="85" cy="233" rx="22" ry="29" />
        <ellipse cx="511" cy="245" rx="19" ry="27" />
      </g>
      <path d="M225 93q10-10 20 0m8-5q8-8 16 0" fill="none" stroke="#8cb7a8" strokeWidth="2" />
    </svg>
  );
}
