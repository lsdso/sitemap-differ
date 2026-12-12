import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { diffEntries, formatJsonLines, formatText } from './diff.ts';
import { parseSitemap } from './sitemap.ts';

export const USAGE = 'usage: smdiff [--jsonl] [--quiet] <old.xml> <new.xml>';

export type CliOptions = {
  oldPath: string;
  newPath: string;
  jsonl: boolean;
  quiet: boolean;
  help: boolean;
};

export function parseArgs(argv: string[]): CliOptions {
  let jsonl = false;
  let quiet = false;
  let help = false;
  const paths: string[] = [];

  for (const arg of argv) {
    if (arg === '--jsonl') {
      jsonl = true;
    } else if (arg === '--quiet' || arg === '-q') {
      quiet = true;
    } else if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown flag: ${arg}\n${USAGE}`);
    } else {
      paths.push(arg);
    }
  }

  if (help) return { oldPath: '', newPath: '', jsonl, quiet, help };
  if (paths.length !== 2) throw new Error(USAGE);
  return { oldPath: paths[0] ?? '', newPath: paths[1] ?? '', jsonl, quiet, help };
}

export async function run(
  argv: string[],
  write: (text: string) => void = (text) => process.stdout.write(text),
): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 2;
  }

  if (options.help) {
    write(`${USAGE}\n`);
    return 0;
  }

  try {
    const [oldXml, newXml] = await Promise.all([
      readFile(options.oldPath, 'utf8'),
      readFile(options.newPath, 'utf8'),
    ]);
    const oldParsed = parseSitemap(oldXml);
    const newParsed = parseSitemap(newXml);
    const result = diffEntries(oldParsed.entries, newParsed.entries);

    if (!options.quiet) {
      write(options.jsonl ? formatJsonLines(result) : formatText(result));
    }
    return result.added.length > 0 || result.removed.length > 0 ? 1 : 0;
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = await run(process.argv.slice(2));
  process.exitCode = code;
}
