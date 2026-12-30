import type { NewItem } from '@quest-log/sdk';

export class QuestName {
  static readonly DEFAULT = 'inbox';

  static slug(name: string): string {
    return name
      .normalize('NFKD')
      .replace(/\p{M}+/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
  }

  static of(item: Pick<NewItem, 'quest' | 'context'>): string {
    // The caller may be on another OS, so node:path would split its cwd wrongly.
    const folder = item.context?.cwd.split(/[\\/]/).filter(Boolean).at(-1);
    return QuestName.slug(item.quest ?? '') || QuestName.slug(folder ?? '') || QuestName.DEFAULT;
  }
}
