import type { Member } from '../api/members';

/** Members whose "@Display name" appears in the text. Longer names win, so "@Sam" is not found in "@Samuel". */
export function findMentions(text: string, members: Member[]): string[] {
  let rest = text;
  const ids: string[] = [];
  for (const m of [...members].sort((a, b) => b.displayName.length - a.displayName.length)) {
    const tag = `@${m.displayName}`;
    if (!rest.includes(tag)) continue;
    ids.push(m.userId);
    rest = rest.split(tag).join('\n');
  }
  return ids;
}
