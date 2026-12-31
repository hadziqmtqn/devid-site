// The window's icons, drawn on devid's 16 x 16 grid (crates/gui/ui/index.html). Class "f" fills a shape.

const PATHS = {
  sites: (<><circle cx="8" cy="8" r="6.2" /><ellipse cx="8" cy="8" rx="2.7" ry="6.2" /><path d="M2 8h12" /></>),
  php: <path d="M5 4 1.5 8 5 12M11 4l3.5 4L11 12M9.3 2.8 6.7 13.2" />,
  node: (<><path d="M8 1.7 13.4 4.8v6.4L8 14.3 2.6 11.2V4.8z" /><path d="M8 5.6v4.8" /></>),
  server: (<><rect x="2" y="2.5" width="12" height="4.5" rx="1.3" /><rect x="2" y="9" width="12" height="4.5" rx="1.3" /><circle className="f" cx="4.8" cy="4.75" r=".9" /><circle className="f" cx="4.8" cy="11.25" r=".9" /></>),
  mail: (<><rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1.6" /><path d="m2.4 4.3 5.6 4.5 5.6-4.5" /></>),
  database: (<><ellipse cx="8" cy="3.9" rx="5.2" ry="2" /><path d="M2.8 3.9v8.2c0 1.1 2.3 2 5.2 2s5.2-.9 5.2-2V3.9M2.8 8c0 1.1 2.3 2 5.2 2s5.2-.9 5.2-2" /></>),
  valkey: (<><path d="M8 1.8 13.4 4.9v6.2L8 14.2 2.6 11.1V4.9z" /><path d="M5.4 6.4 8 7.9l2.6-1.5M8 7.9v3.2" /></>),
  log: (<><rect x="3" y="1.8" width="10" height="12.4" rx="1.6" /><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" /></>),
  settings: (<><path d="M2.5 4.5h7M12.5 4.5h1M2.5 11.5h1M6.5 11.5h7" /><circle cx="11" cy="4.5" r="1.6" /><circle cx="5" cy="11.5" r="1.6" /></>),
  more: (<><circle className="f" cx="3.5" cy="8" r="1.3" /><circle className="f" cx="8" cy="8" r="1.3" /><circle className="f" cx="12.5" cy="8" r="1.3" /></>),
  back: <path d="M10 3.5 5.5 8l4.5 4.5" />,
  plus: <path d="M8 3v10M3 8h10" />,
  folder: <path d="M1.8 4.2a1.2 1.2 0 0 1 1.2-1.2h3.3l1.5 1.5H13a1.2 1.2 0 0 1 1.2 1.2v6.6A1.2 1.2 0 0 1 13 13.5H3a1.2 1.2 0 0 1-1.2-1.2z" />,
  down: <path d="m4 6 4 4 4-4" />,
  right: <path d="m6 3.5 4.5 4.5L6 12.5" />,
  info: (<><circle cx="8" cy="8" r="6.2" /><path d="M8 7.3v4" /><circle className="f" cx="8" cy="5" r=".85" /></>),
  play: <path className="f" d="M5 3.2v9.6L12.8 8z" />,
  stop: <rect className="f" x="4" y="4" width="8" height="8" rx="1.2" />,
  search: (<><circle cx="7" cy="7" r="5" /><path d="m11 11 3.5 3.5" /></>),
  clip: <path d="M10.5 5.5 6 10a1.4 1.4 0 0 0 2 2l5-5a2.8 2.8 0 0 0-4-4L4 8a4.2 4.2 0 0 0 6 6l3.5-3.5" />,
  trash: <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />,
  external: <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />,
  file: (<><path d="M4 1.8h5.2L12.5 5v9.2H4z" /><path d="M9 1.8V5h3.5" /></>),
  download: <path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2M3 13.5h10" />,
  check: <path d="m3.5 8.5 3 3 6-7" />,
  terminal: (<><rect x="1.8" y="2.5" width="12.4" height="11" rx="1.6" /><path d="m4.6 6.2 2 1.8-2 1.8M8.4 10.2h3" /></>),
};

export type IconName = keyof typeof PATHS;

export function Ico({ name, className = 'aw-ico' }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/** Devid's app icon, as the Updates list shows it. */
export function DevidIcon() {
  return (
    <svg className="up-icon" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="22" fill="#16151F" />
      <path d="M37 46 V37 A13 13 0 0 1 63 37 V46" fill="none" stroke="#34C77B" strokeWidth="10" strokeLinecap="round" />
      <rect x="24" y="44" width="52" height="38" rx="9" fill="#F4F4FA" />
      <path d="M37 56 L45 63 L37 70" fill="none" stroke="#16151F" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 70 H62" fill="none" stroke="#16151F" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
