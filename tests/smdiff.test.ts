import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../src/cli.ts';
import { diffEntries, formatJsonLines, formatText } from '../src/diff.ts';
import { normalizeUrl, parseSitemap } from '../src/sitemap.ts';

const OLD_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://docs.local/ssh/keys/</loc><lastmod>2024-01-02</lastmod></url>
  <url><loc>https://docs.local/ssh/agents</loc></url>
  <url><loc>https://docs.local/ssh/keys/#rotate</loc></url>
</urlset>`;

const NEW_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://docs.local/ssh/keys</loc><lastmod>2024-02-03</lastmod></url>
  <url><loc>https://docs.local/ssh/agents</loc></url>
  <url><loc>https://docs.local/ssh/tunnels?mode=local&amp;safe=1</loc></url>
</urlset>`;

test('parses sitemap entries and decodes entities', () => {
  const parsed = parseSitemap(NEW_XML);
  assert.equal(parsed.entries.length, 3);
  assert.equal(parsed.skipped, 0);
  assert.equal(parsed.entries[2]?.loc, 'https://docs.local/ssh/tunnels?mode=local&safe=1');
});

test('normalizes fragments and trailing slashes', () => {
  assert.equal(normalizeUrl('https://docs.local/ssh/keys/#rotate'), 'https://docs.local/ssh/keys');
  assert.equal(normalizeUrl('  https://docs.local/ssh/keys/  '), 'https://docs.local/ssh/keys');
});

test('skips url blocks without loc', () => {
  const parsed = parseSitemap('<urlset><url><lastmod>2024-01-01</lastmod></url><url><loc></loc></url></urlset>');
  assert.equal(parsed.entries.length, 0);
  assert.equal(parsed.skipped, 2);
});

test('diff reports added and removed urls', () => {
  const oldEntries = parseSitemap(OLD_XML).entries;
  const newEntries = parseSitemap(NEW_XML).entries;
  const result = diffEntries(oldEntries, newEntries);
  assert.deepEqual(result.added.map((entry) => entry.loc), ['https://docs.local/ssh/tunnels?mode=local&safe=1']);
  assert.deepEqual(result.removed.map((entry) => entry.loc), []);
  assert.equal(result.unchanged, 2);
});

test('diff finds removals', () => {
  const result = diffEntries(
    [{ loc: 'https://docs.local/a' }, { loc: 'https://docs.local/b' }],
    [{ loc: 'https://docs.local/b' }],
  );
  assert.deepEqual(result.removed.map((entry) => entry.loc), ['https://docs.local/a']);
  assert.equal(result.unchanged, 1);
});

test('json lines format emits one object per change', () => {
  const result = diffEntries([{ loc: 'https://docs.local/a' }], [{ loc: 'https://docs.local/b' }]);
  const lines = formatJsonLines(result).trimEnd().split('\n');
  assert.equal(lines.length, 2);
  assert.deepEqual(JSON.parse(lines[0] ?? '{}'), { change: 'added', loc: 'https://docs.local/b', lastmod: null });
  assert.deepEqual(JSON.parse(lines[1] ?? '{}'), { change: 'removed', loc: 'https://docs.local/a', lastmod: null });
});

test('text format groups changes', () => {
  const result = diffEntries([{ loc: 'https://docs.local/a' }], [{ loc: 'https://docs.local/b' }]);
  const output = formatText(result);
  assert.match(output, /added: 1/);
  assert.match(output, /\+ https:\/\/docs\.local\/b/);
  assert.match(output, /removed: 1/);
  assert.match(output, /- https:\/\/docs\.local\/a/);
  assert.match(output, /unchanged: 0/);
});

test('parse args accepts jsonl', () => {
  const options = parseArgs(['--jsonl', 'old.xml', 'new.xml']);
  assert.equal(options.jsonl, true);
  assert.equal(options.oldPath, 'old.xml');
  assert.equal(options.newPath, 'new.xml');
});

test('parse args rejects missing paths', () => {
  assert.throws(() => parseArgs(['old.xml']), /usage:/);
});
