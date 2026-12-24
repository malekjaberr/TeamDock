export default function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-raised font-semibold"
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
