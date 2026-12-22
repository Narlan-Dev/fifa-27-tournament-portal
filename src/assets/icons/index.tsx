export type IconName =
  | 'ball'
  | 'users'
  | 'ticket'
  | 'grid'
  | 'bracket'
  | 'shuffle'
  | 'reset'
  | 'plus'
  | 'printer'
  | 'arrow'
  | 'whistle'
  | 'trophy-line'
  | 'medal'
  | 'pencil'
  | 'info'
  | 'lock'
  | 'logout'
  | 'sliders'
  | 'close'
  | 'copy'
  | 'star'
  | 'check'
  | 'share';

export function Icon({ name, className = 'icon' }: { name: IconName; className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** Symbol definitions referenced by <Icon />. Rendered once by the layout. */
export function IconSprite() {
  return (
    <svg className="sprite" aria-hidden="true" focusable="false">
      <symbol id="i-ball" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="25.5" />
          <path d="M32 22.5 41 29l-3.4 10.6H26.4L23 29z" />
          <path d="M32 6.5V22.5M55.8 23.2 41 29M43.8 54.6 37.6 39.6M20.2 54.6 26.4 39.6M8.2 23.2 23 29" />
        </g>
      </symbol>
      <symbol id="i-users" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="21" r="9" />
          <path d="M7 52V49C7 40.5 14 35 24 35C34 35 41 40.5 41 49V52" />
          <circle cx="46" cy="23" r="7" />
          <path d="M45 36.5C52.5 37 57 42 57 49.5V52" />
        </g>
      </symbol>
      <symbol id="i-ticket" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 14h46a4 4 0 0 1 4 4v8a6 6 0 0 0 0 12v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-8a6 6 0 0 0 0-12v-8a4 4 0 0 1 4-4Z" />
          <path d="M24 14v6M24 28v8M24 44v6" />
          <path d="M36 32h10" />
        </g>
      </symbol>
      <symbol id="i-grid" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinejoin="round">
          <rect x="7" y="7" width="21" height="21" rx="5.5" />
          <rect x="36" y="7" width="21" height="21" rx="5.5" />
          <rect x="7" y="36" width="21" height="21" rx="5.5" />
          <rect x="36" y="36" width="21" height="21" rx="5.5" />
        </g>
      </symbol>
      <symbol id="i-bracket" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="15" r="4.5" />
          <circle cx="8" cy="49" r="4.5" />
          <path d="M12.5 15H23V49H12.5" />
          <path d="M23 15H32V32H41" />
          <path d="M23 49H32V32" />
          <circle cx="45.5" cy="32" r="5" />
          <path d="M50.5 32H59" />
        </g>
      </symbol>
      <symbol id="i-shuffle" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m18 14 4 4-4 4" />
          <path d="m18 2 4 4-4 4" />
          <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />
          <path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />
          <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
        </g>
      </symbol>
      <symbol id="i-reset" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </g>
      </symbol>
      <symbol id="i-plus" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </symbol>
      <symbol id="i-printer" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9V2h12v7" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" rx="1" />
        </g>
      </symbol>
      <symbol id="i-arrow" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </g>
      </symbol>
      <symbol id="i-whistle" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="26" cy="38" r="14" />
          <path d="M39 32h13a4 4 0 0 1 4 4 4 4 0 0 1-4 4H39" />
          <path d="M26 24v-6a4 4 0 0 1 4-4h5" />
          <circle cx="26" cy="38" r="4" />
        </g>
      </symbol>
      <symbol id="i-trophy-line" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 10h24v14c0 10-5 17-12 20-7-3-12-10-12-20V10Z" />
          <path d="M20 15H12c0 9 3 14 9 16" />
          <path d="M44 15h8c0 9-3 14-9 16" />
          <path d="M32 44v8M24 52h16" />
        </g>
      </symbol>
      <symbol id="i-medal" viewBox="0 0 64 64">
        <g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="24" r="12" />
          <path d="M24 34 18 54l14-7 14 7-6-20" />
          <path d="m28 20 4 4 5-6" />
        </g>
      </symbol>
      <symbol id="i-pencil" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </g>
      </symbol>
      <symbol id="i-info" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </g>
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          <path d="M12 14.5v2.5" />
        </g>
      </symbol>
      <symbol id="i-logout" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
          <path d="M15 8l4 4-4 4M19 12H9" />
        </g>
      </symbol>
      <symbol id="i-sliders" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h3M11 12h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
          <circle cx="7" cy="12" r="2" />
        </g>
      </symbol>
      <symbol id="i-close" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M6 6l12 12M18 6 6 18" />
        </g>
      </symbol>
      <symbol id="i-copy" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
        </g>
      </symbol>
      <symbol id="i-star" viewBox="0 0 64 64">
        <path
          d="M32 7l7.6 15.6 17.2 2.5-12.4 12.1 2.9 17.1L32 46l-15.3 8.3 2.9-17.1L7.2 25.1l17.2-2.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="i-share" viewBox="0 0 24 24">
        <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.2 10.8l7.6-4.5M8.2 13.2l7.6 4.5" />
        </g>
      </symbol>
    </svg>
  );
}
