const paths = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  tasks: 'M4 6.5l1.5 1.5L8.5 5M4 17l1.5 1.5 3-3M12 7h8M12 17h8',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20.5 20.5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  chevron: 'M9 5.5 15.5 12 9 18.5',
  left: 'M15 5.5 8.5 12 15 18.5',
  up: 'M12 19V5.5M6 11l6-6 6 6',
  down: 'M12 5v13.5M6 13l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  comment: 'M4 5h16v11H11l-4.5 4v-4H4z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.700 2 7.500 6',
  mail: 'M3.500 6h17v12.500h-17zM4 6.500l8 6.500 8-6.500',
  folder: 'M3.500 6h6l2 2.500h9V19h-17z',
  file: 'M6 3.500h8l4.500 4.500v12.500H6zM14 3.500V8h4.500',
  upload: 'M12 15.500V4.500M7.500 9 12 4.500 16.500 9M4.500 15v4.500h15V15',
  download: 'M12 4.500v11M7.500 11l4.500 4.500 4.500-4.500M4.500 15v4.500h15V15',
  trash: 'M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13',
  edit: 'M4.500 19.500l1-4L16 5l3 3L8.500 18.500zM14 7l3 3',
  tag: 'M4 4.500h8l8 8-7.500 7.500-8.500-8.500zM8 8.500h.01',
  history: 'M4.500 12a7.500 7.500 0 1 0 2.500-5.600M4.500 4v4h4M12 8v4.500l3 2',
  board: 'M4 5h4.500v14H4zM10 5h4.500v9H10zM16 5h4.500v11.500H16z',
  language: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM3.500 12h17M12 3.500c2.500 2.500 3.500 5.300 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.300-3.500-8.500s1-6 3.500-8.500z',
  list: 'M4 6.500h16M4 12h16M4 17.500h16',
  archive: 'M3.500 5h17v4h-17zM5 9v10.500h14V9M10 13h4',
  signout: 'M10 4.500H5v15h5M14 8l4 4-4 4M18 12H9.500',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700',
  moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
  plan: 'M5 4.500v13h5M5 9.500h5M13 7.500h7v4h-7zM13 15.500h7v4h-7z',
} as const;

// These follow the reading direction.
const directional = new Set<string>(['chevron', 'left', 'signout', 'plan', 'tasks', 'list']);

export type IconName = keyof typeof paths;

export default function Icon({ name, size = 18, className = '' }: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className={`shrink-0 ${directional.has(name) ? 'rtl:-scale-x-100' : ''} ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
