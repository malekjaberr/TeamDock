/** Two-colour signal flags, like the ones ships use to identify themselves. */
const pairs = [
  ['#1d5fb8', '#f2f5f8'], ['#cf2b37', '#f2f5f8'], ['#efb42e', '#1d5fb8'],
  ['#cf2b37', '#efb42e'], ['#f2f5f8', '#46586b'], ['#efb42e', '#46586b'],
] as const;

const patterns = [
  'M0 0h6v12H0z',
  'M0 4h12v4H0z',
  'M4.500 0h3v4.500H12v3H7.500V12h-3V7.500H0v-3h4.500z',
  'M0 0h12L0 12z',
  'M3.500 3.500h5v5h-5z',
  'M0 0h2.500L6 3.500 9.500 0H12v2.500L8.500 6 12 9.500V12H9.500L6 8.500 2.500 12H0V9.500L3.500 6 0 2.500z',
  'M0 0h6v6H0zM6 6h6v6H6z',
  'M6 0l6 6-6 6-6-6z',
  'M4 0h4v12H4z',
  'M0 6h12v6H0z',
];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Every workspace flies its own flag, derived from its id, so it is recognisable everywhere. */
export default function Flag({ id, size = 20, muted = false }: { id: string; size?: number; muted?: boolean }) {
  const h = hash(id);
  const [ground, mark] = pairs[h % pairs.length];
  return (
    <svg
      width={size} height={size} viewBox="0 0 12 12" aria-hidden="true"
      className={`shrink-0 rounded-[3px] ring-1 ring-line ${muted ? 'opacity-40 grayscale' : ''}`}
    >
      <path d="M0 0h12v12H0z" fill={ground} />
      <path d={patterns[Math.floor(h / 64) % patterns.length]} fill={mark} />
    </svg>
  );
}
