export function HeroTrophy() {
  return (
    <svg
      className="hero-trophy"
      viewBox="0 0 180 195"
      fill="none"
      stroke="#0A3A2C"
      strokeWidth="9.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M58 30H122V66C122 96 108 115 90 122C72 115 58 96 58 66V30Z" fill="#C2F45B" />
      <path d="M58 43H38C38 68 46 84 64 88" />
      <path d="M122 43H142C142 68 134 84 116 88" />
      <path d="M90 122V151" />
      <path d="M68 151H112" />
      <path d="M74 151 66 177" />
      <path d="M106 151 114 177" />
      <path d="M56 177H124" />
      <path
        d="M90 56 94.2 65.2 104.2 66.4 96.9 73.4 98.8 83.4 90 78.3 81.2 83.4 83.1 73.4 75.8 66.4 85.8 65.2Z"
        fill="#0A3A2C"
        stroke="none"
      />
      <path d="M152 32 166 16" strokeWidth="8.5" />
      <path d="M166 50 181 46" strokeWidth="8.5" />
      <circle cx="152" cy="4" r="5.5" fill="#C2F45B" strokeWidth="5" />
    </svg>
  );
}

export function HeroBall() {
  return (
    <svg className="hero-ball" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="heroBallClip">
          <circle cx="60" cy="60" r="54" />
        </clipPath>
        <radialGradient id="heroBallShade" cx="34%" cy="28%" r="78%">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".52" stopColor="#F5FAF4" />
          <stop offset="1" stopColor="#CBDED1" />
        </radialGradient>
        <radialGradient id="heroBallGloss" cx="36%" cy="26%" r="58%">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".62" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath="url(#heroBallClip)">
        <circle cx="60" cy="60" r="54" fill="url(#heroBallShade)" />
        <g stroke="#0A3A2C" strokeWidth="2.1" fill="none" strokeLinecap="round">
          <path d="M60 43.5 60 2" />
          <path d="M75.7 54.9 118 42" />
          <path d="M69.7 73.3 95 110" />
          <path d="M50.3 73.3 25 110" />
          <path d="M44.3 54.9 2 42" />
        </g>
        <g fill="#0A3A2C">
          <polygon points="60.0,27.5 45.3,16.8 50.9,-0.5 69.1,-0.5 74.7,16.8" />
          <polygon points="90.9,50.0 96.5,32.6 114.8,32.6 120.4,50.0 105.7,60.7" />
          <polygon points="79.1,86.3 97.3,86.3 103.0,103.6 88.2,114.3 73.5,103.6" />
          <polygon points="40.9,86.3 46.5,103.6 31.8,114.3 17.0,103.6 22.7,86.3" />
          <polygon points="29.1,50.0 14.3,60.7 -0.4,50.0 5.2,32.6 23.5,32.6" />
          <polygon points="60.0,43.5 75.7,54.9 69.7,73.3 50.3,73.3 44.3,54.9" />
        </g>
        <ellipse cx="42" cy="36" rx="35" ry="27" fill="url(#heroBallGloss)" transform="rotate(-27 42 36)" />
      </g>
    </svg>
  );
}

export function ChampionTrophy() {
  return (
    <svg
      className="podium-icon"
      viewBox="0 0 180 195"
      fill="none"
      stroke="#0A3A2C"
      strokeWidth="9.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M58 30H122V66C122 96 108 115 90 122C72 115 58 96 58 66V30Z" fill="#F7FBF5" />
      <path d="M58 43H38C38 68 46 84 64 88" />
      <path d="M122 43H142C142 68 134 84 116 88" />
      <path d="M90 122V151" />
      <path d="M68 151H112" />
      <path d="M74 151 66 177" />
      <path d="M106 151 114 177" />
      <path d="M56 177H124" />
      <path
        d="M90 56 94.2 65.2 104.2 66.4 96.9 73.4 98.8 83.4 90 78.3 81.2 83.4 83.1 73.4 75.8 66.4 85.8 65.2Z"
        fill="#0A3A2C"
        stroke="none"
      />
      <path d="M152 32 166 16" strokeWidth="8.5" />
      <path d="M166 50 181 46" strokeWidth="8.5" />
      <circle cx="152" cy="4" r="5.5" fill="#F7FBF5" strokeWidth="5" />
    </svg>
  );
}
