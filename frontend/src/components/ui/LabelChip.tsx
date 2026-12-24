import type { CSSProperties } from 'react';
import { labelHex } from '../../api/labels';
import type { Label } from '../../api/labels';

export default function LabelChip({ label }: { label: Pick<Label, 'name' | 'color'> }) {
  return (
    <span
      dir="auto"
      style={{ '--chip': labelHex[label.color] } as CSSProperties}
      className="chip inline-block max-w-40 truncate rounded px-2 py-0.5 text-xs font-medium"
    >
      {label.name}
    </span>
  );
}
