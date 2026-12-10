import type { SitemapEntry } from './sitemap.ts';

export type DiffResult = {
  added: SitemapEntry[];
  removed: SitemapEntry[];
  unchanged: number;
};

export function diffEntries(oldEntries: SitemapEntry[], newEntries: SitemapEntry[]): DiffResult {
  const oldMap = new Map(oldEntries.map((entry) => [entry.loc, entry]));
  const newMap = new Map(newEntries.map((entry) => [entry.loc, entry]));
  const added = [...newMap.values()]
    .filter((entry) => !oldMap.has(entry.loc))
    .sort((left, right) => left.loc.localeCompare(right.loc));
  const removed = [...oldMap.values()]
    .filter((entry) => !newMap.has(entry.loc))
    .sort((left, right) => left.loc.localeCompare(right.loc));
  return { added, removed, unchanged: oldMap.size - removed.length };
}

export function formatJsonLines(result: DiffResult): string {
  const lines: string[] = [];
  for (const entry of result.added) {
    lines.push(JSON.stringify({ change: 'added', loc: entry.loc, lastmod: entry.lastmod ?? null }));
  }
  for (const entry of result.removed) {
    lines.push(JSON.stringify({ change: 'removed', loc: entry.loc, lastmod: entry.lastmod ?? null }));
  }
  return lines.length === 0 ? '' : `${lines.join('\n')}\n`;
}

export function formatText(result: DiffResult): string {
  const lines: string[] = [];
  lines.push(`added: ${result.added.length}`);
  for (const entry of result.added) lines.push(`+ ${entry.loc}`);
  lines.push(`removed: ${result.removed.length}`);
  for (const entry of result.removed) lines.push(`- ${entry.loc}`);
  lines.push(`unchanged: ${result.unchanged}`);
  return `${lines.join('\n')}\n`;
}
