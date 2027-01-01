/** FitQuest's own icon set: 24px grid, angular 1.5px strokes, soft duotone fill. */
const soft = { fill: "currentColor", fillOpacity: 0.2 };

const ICONS = {
  // Quests and targets
  train: <><path {...soft} d="M5.5 6h3v12h-3zM15.5 6h3v12h-3z" /><path d="M8.5 12h7M3 9.5v5M21 9.5v5" /></>,
  recover: <><circle {...soft} cx="12" cy="4.75" r="2.25" /><path d="M12 7v6.5M12 9.5 6.5 12 4 16M12 9.5l5.5 2.5 2.5 4" /><path {...soft} d="M12 13.5 4.5 20h15Z" /></>,
  steps: <><path {...soft} d="M2.5 16.5V9.5L5 8c1.2 1.9 3.3 2.1 5 .5l1.5-1.5 6 5 2.5.8c1.2.5 1.5 1.7 1.5 3.7Z" /><path d="M2.5 16.5h19V19h-19zM10.5 11.5l2-2M13 13.5l2-2M2.5 12.5c2.5 0 4.5.5 6 4" /></>,
  protein: <><path {...soft} d="M13.5 3.8c3.7-1.5 8.2 3 6.7 6.7-1.3 3.3-4.6 5-8.2 4.5l-3-3c-.5-3.6 1.2-6.9 4.5-8.2Z" /><path d="m10.3 13.7-3.4 3.4a2 2 0 1 0-2.7 1.8 2 2 0 1 0 3.4 1.2c0-.6-.2-1-.5-1.4l4-3.9M15 7c1.2-.2 2.2.8 2 2" /></>,
  water: <><path {...soft} d="M12 2.5 17.7 10a7.1 7.1 0 1 1-11.4 0Z" /><path d="M8.8 14.5c0 1.9 1.3 3.3 3.2 3.3" /></>,
  sleep: <><path {...soft} d="M20 14.8A8.5 8.5 0 1 1 9.8 3.8 7 7 0 0 0 20 14.8Z" /><path d="m17.5 2.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" /></>,
  calories: <><path {...soft} d="M12.5 2.5c.5 4 6 6 6 11.7a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.3 2.8-5.9.2 1.9.9 2.9 2 3.4-.3-3.7.4-6.7 2.2-9.2Z" /><path d="M12 14c-1.4 1.3-2 2.3-2 3.4a2 2 0 0 0 4 0c0-1.1-.6-2.1-2-3.4Z" /></>,
  // Paths
  vanguard: <><path {...soft} d="m20.5 3.5-.8 4.3-9.7 9.7L6.5 14l9.7-9.7Z" /><path d="M4.5 12.5l7 7M7.8 16.2l-4.3 4.3M17.5 6.5l-7.3 7.3" /></>,
  ranger: <><path {...soft} d="M6 3c9 0 15 6 15 15Z" /><path d="M3.5 20.5 19.5 4.5M15.5 4h4.5v4.5M3.5 17v3.5H7" /></>,
  sentinel: <><path {...soft} d="m12 2.5 8 3v6c0 5-3.3 8.3-8 10-4.7-1.7-8-5-8-10v-6Z" /><path d="m12 7 3.5 4.5L12 16.5l-3.5-5Z" /></>,
  // Stats
  str: <><path {...soft} d="M5.5 6h3v12h-3zM15.5 6h3v12h-3z" /><path d="M8.5 12h7M3 9.5v5M21 9.5v5" /></>,
  end: <><path {...soft} d="M12 20.5 3.7 12A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 8.3 6Z" /><path d="M5 12.5h4l1.5-3 2.5 5.5 1.5-2.5H19" /></>,
  agi: <path {...soft} d="M13.5 2.5 5 13.5h5.5l-1 8L19 10h-6Z" />,
  vit: <><path d="M9 2.5h6M10.3 2.5V9L5 18a2.4 2.4 0 0 0 2.1 3.5h9.8A2.4 2.4 0 0 0 19 18l-5.3-9V2.5" /><path {...soft} d="M7.7 14h8.6l2.4 4.1a2 2 0 0 1-1.8 3.4H7.1a2 2 0 0 1-1.8-3.4Z" /></>,
  wis: <><path {...soft} d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" /><path d="m12 8.5 2.5 3.5-2.5 3.5L9.5 12ZM12 2v1.5M5.5 4l.8 1.3M18.5 4l-.8 1.3" /></>,
  // Food groups
  mine: <><path d="M8 3.5c-2 2 1.5 3 0 5M12.5 2.5c-2 2 1.5 3 0 5" /><path {...soft} d="M2.5 11.5h19c-.3 4.6-2.7 8-6.5 9.5H9C5.2 19.5 2.8 16.1 2.5 11.5Z" /><path d="m12 13.8.8 1.7 1.8.2-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2Z" /></>,
  silog: <><circle {...soft} cx="12" cy="12" r="9.5" /><path d="M6 11.5c-.6-3 1.5-5 4-4.6 1.6-2 5-1 5 1.3 2.2.6 2.4 3.6.4 4.5-.6 2.2-3.4 2.4-4.6 1.1-2 .9-4.3-.2-4.8-2.3Z" /><circle {...soft} cx="10.7" cy="10.7" r="1.8" /><path d="M8.5 18h7" /></>,
  rice: <><path {...soft} d="M2.5 12h19c-.3 4.5-2.7 7.6-6.5 9H9c-3.8-1.4-6.2-4.5-6.5-9Z" /><path d="M4.5 12C5 7 8 4 12 4s7 3 7.5 8M9 9l1-1.2M13.5 7.5l1.2 1M12 10.5l.8-.8M16 10.5l.6-.6" /></>,
  ulam: <><path {...soft} d="M3 9.5C3 5.5 7 3 12 3.5c5.5.5 9.5 4 9 9-.4 4-3.5 7.5-7.5 7.5-3 0-3-3-5-4.5C6 14 3 13 3 9.5Z" /><circle cx="15" cy="10.5" r="2.3" /><path d="M6.5 8c1-1.2 2.3-1.7 4-1.7M13.5 16.5c1.5.2 2.7-.5 3.5-1.7" /></>,
  fish: <><path {...soft} d="M2.5 12C5 7.5 8.5 5.5 12 5.5s5.5 2 7 4.5l2.5-3.5v11L19 14c-1.5 2.5-3.5 4.5-7 4.5S5 16.5 2.5 12Z" /><path d="M9.5 7c1.8 3.3 1.8 6.7 0 10M6.3 11v.6M13 10l1.5 2-1.5 2" /></>,
  soup: <><path d="M8 2.5c-2 2 1.5 3 0 5M12 2.5c-2 2 1.5 3 0 5M16 2.5c-2 2 1.5 3 0 5" /><path {...soft} d="M4 11h16v6.5L17.5 21h-11L4 17.5Z" /><path d="M1.5 13H4M20 13h2.5M4 14.5c2.7-1.5 5.3 1.5 8 0s5.3 1.5 8 0" /></>,
  gulay: <><path {...soft} d="M20.5 3.5C11 3 5 7 5 13c0 3 2 5 5 5 6.5 0 10.5-5.5 10.5-14.5Z" /><path d="M3 21 15 9M9 15V10M12 12h4.5" /></>,
  noodles: <><path {...soft} d="M2.5 12.5h19c-.3 4.3-2.7 7.2-6.5 8.5H9c-3.8-1.3-6.2-4.2-6.5-8.5Z" /><path d="M5.5 12.5V8M9 12.5V7M12.5 12.5V6M3 8.5 21 3M3.5 10.5 21.5 7M16 12.5c0-3 3-3 3 0" /></>,
  merienda: <><path {...soft} d="M7 3.5 9.5 2.5c0 7 3.5 11.5 11.5 13l-.5 2.5C11.5 21.5 3.5 14.5 7 3.5Z" /><path d="M8.5 6.5c.5 6.5 4.5 10.5 11 11.5" /></>,
  drinks: <><path {...soft} d="M6.3 10h11.4L16.5 21.5h-9Z" /><path d="M5 6.5h14M6 6.5l1.5 15h9l1.5-15M12 6.5l1.5-4.5H17" /></>,
  // Interface
  quest: <><path {...soft} d="M5 2.5h14v19l-7-4-7 4Z" /><path d="M12 6.5v5M12 14v.6" /></>,
  stats: <><path d="m12 2.5 9.5 7-3.6 11.5H6.1L2.5 9.5Z" /><path {...soft} d="m12 7.5 5 3.5-2.5 6.5h-5L6 11.5Z" /></>,
  target: <><circle {...soft} cx="12" cy="12" r="7.5" /><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5M12 11v2M11 12h2" /></>,
  flag: <><path {...soft} d="M5.5 3.5H19l-3.5 4.3L19 12H5.5Z" /><path d="M5.5 2v20M3 22h5" /></>,
  gold: <><path {...soft} d="m12 2.5 8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5Z" /><path d="m12 7 3.3 5-3.3 5-3.3-5Z" /></>,
  name: <><path {...soft} d="M12 3a4 4 0 0 1 4 4v1.5a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4Z" /><path {...soft} d="M4 21.5v-3l4-3h8l4 3v3Z" /></>,
  health: <><path {...soft} d="m12 2.5 8 3v6c0 5-3.3 8.3-8 10-4.7-1.7-8-5-8-10v-6Z" /><path d="M12 7.5v8M8 11.5h8" /></>,
  food: <><path d="M6 2.5v6.5M3.5 2.5V7a2.5 2.5 0 0 0 5 0V2.5M6 9.5v12" /><path {...soft} d="M18.5 2.5c-3 1.5-4.5 5-4.5 10h4.5Z" /><path d="M18.5 2.5v19" /></>,
  scan: <><path d="M2.5 7.5v-5h5M16.5 2.5h5v5M21.5 16.5v5h-5M7.5 21.5h-5v-5M2.5 12h19" /><path {...soft} d="m12 6.5 4.5 5.5-4.5 5.5L7.5 12Z" /></>,
  warning: <><path {...soft} d="M12 2.5 22 20.5H2Z" /><path d="M12 9v5.5M12 17v.6" /></>,
  lock: <><path {...soft} d="M4.5 10.5h15v11h-15z" /><path d="M7.5 10.5v-4L10 3h4l2.5 3.5v4M12 14.5v3" /></>,
  edit: <><path {...soft} d="M3.5 20.5 5 15.5 16 4.5 19.5 8l-11 11Z" /><path d="M13.5 7 17 10.5M13 20.5h7.5" /></>,
  exit: <path d="M10 3.5H3.5v17H10M9 12h12M16.5 7.5 21 12l-4.5 4.5" />,
  log: <><path {...soft} d="M4.5 2.5h12v8.5l-5.5 5.5-.8 5H4.5Z" /><path d="M16.5 7V2.5h-12v19h5M8 7h5M8 11h4M12 21.5l.8-3.8 6.2-6.2 3 3-6.2 6.2Z" /></>,
  progress: <><path {...soft} d="M3 21V16l5.5-5 4 3.5L21 6v15Z" /><path d="M3 2.5V21h18.5M3 16l5.5-5 4 3.5L21 6M16.5 5.5H21.5V10.5" /></>,
  scale: <><path {...soft} d="M3 5.5 5.5 3h13L21 5.5v13L18.5 21h-13L3 18.5Z" /><path d="M7 11a5 5 0 0 1 10 0ZM12 11l2-3.5" /></>,
  minus: <path d="M4.5 12h15" />,
  add: <path d="M12 4.5v15M4.5 12h15" />,
  glass: <><path d="M5 3h14l-2 18.5H7Z" /><path {...soft} d="M5.8 10c2.1-1.3 4.1-1.3 6.2 0s4.1 1.3 6.2 0L17 21.5H7Z" /></>,
  bottle: <><path {...soft} d="M7 11.5h10v10H7z" /><path d="M9.5 2.5h5v3h-5zM10 5.5v1.5L7 10v11.5h10V10l-3-3V5.5M7 16.5h10" /></>,
  plus: <><path {...soft} d="m12 2.5 9.5 9.5-9.5 9.5L2.5 12Z" /><path d="M12 8v8M8 12h8" /></>,
  undo: <path d="M8 4 3.5 8.5 8 13M4 8.5h10a6 6 0 0 1 0 12H8" />,
  close: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  star: <path {...soft} d="m12 2.5 2.9 6.3 6.6.8-4.9 4.6 1.3 6.8L12 17.6 6.1 21l1.3-6.8L2.5 9.6l6.6-.8Z" />,
  starred: <path fill="currentColor" d="m12 2.5 2.9 6.3 6.6.8-4.9 4.6 1.3 6.8L12 17.6 6.1 21l1.3-6.8L2.5 9.6l6.6-.8Z" />,
  recent: <><circle {...soft} cx="12" cy="12" r="9.5" /><path d="M12 6v6l4 2.5" /></>,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  search: <><circle {...soft} cx="10.5" cy="10.5" r="7" /><path d="m15.8 15.8 5.2 5.2" /></>,
  back: <path d="M21 12H3.5M10 5.5 3.5 12l6.5 6.5" />,
  next: <path d="M3 12h17.5M14 5.5l6.5 6.5-6.5 6.5" />,
};

export type IconName = keyof typeof ICONS;

/** Decorative by default: always pair it with visible text. */
export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="square">
      {ICONS[name]}
    </svg>
  );
}

/** Google's own mark, required on its sign-in button. */
export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-6 shrink-0 rounded-full bg-white p-1">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
