export default function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-control border border-line bg-canvas p-0.5">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`min-h-8 rounded-md px-3 text-sm font-medium transition-colors ${
            value === id ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
