/** The boat of the logo. On a roadmap it marks the step the work has reached. */
export default function Boat({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size} height={size / 2} viewBox="0 0 24 12" aria-hidden="true"
      className={`shrink-0 text-brand rtl:-scale-x-100 ${className}`}
    >
      <path d="M1.500 1H14c5 0 9 5 9 5s-4 5-9 5H1.500A1.500 1.500 0 0 1 0 9.500v-7A1.500 1.500 0 0 1 1.500 1z" fill="currentColor" />
      <rect x="4" y="3.750" width="7" height="4.500" rx="1" fill="#fff" />
    </svg>
  );
}
