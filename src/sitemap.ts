export type SitemapEntry = {
  loc: string;
  lastmod?: string;
};

export type ParseResult = {
  entries: SitemapEntry[];
  skipped: number;
};

const URL_BLOCK_RE = /<url\b[^>]*>([\s\S]*?)<\/url>/gi;
const LOC_RE = /<loc>\s*([^<]+?)\s*<\/loc>/i;
const LASTMOD_RE = /<lastmod>\s*([^<]+?)\s*<\/lastmod>/i;

export function decodeXml(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return '';
  try {
    const url = new URL(trimmed);
    url.hash = '';
    if (url.pathname.length > 1) {
      url.pathname = url.pathname.replace(/\/+$/, '');
    }
    return url.toString();
  } catch {
    return trimmed;
  }
}

export function parseSitemap(xml: string): ParseResult {
  const entries: SitemapEntry[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  URL_BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null = URL_BLOCK_RE.exec(xml);

  while (match !== null) {
    const block = match[1] ?? '';
    const locMatch = LOC_RE.exec(block);
    if (locMatch === null) {
      skipped += 1;
      match = URL_BLOCK_RE.exec(xml);
      continue;
    }

    const loc = normalizeUrl(decodeXml(locMatch[1] ?? ''));
    if (loc.length === 0) {
      skipped += 1;
      match = URL_BLOCK_RE.exec(xml);
      continue;
    }

    if (!seen.has(loc)) {
      const lastmodMatch = LASTMOD_RE.exec(block);
      const entry: SitemapEntry = { loc };
      if (lastmodMatch !== null && lastmodMatch[1]) {
        entry.lastmod = lastmodMatch[1].trim();
      }
      entries.push(entry);
      seen.add(loc);
    } else {
      skipped += 1;
    }

    match = URL_BLOCK_RE.exec(xml);
  }

  return { entries, skipped };
}
