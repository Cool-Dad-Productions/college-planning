/**
 * Fails if any tracked file names her high school or school district.
 *
 * The repo is public, so the names themselves can't appear here either:
 * the check compares SHA-256 hashes of every word and word pair in each
 * file against a list of hashed private terms.
 *
 * Run: npm run privacy
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BLOCKED = new Set([
  // district abbreviation
  'd60243e5d42d157bab6a3bf9cced8a3ad98fdf5937801267b5bda7f06cc4f6e4',
  // district county (two words)
  '19d1c418cbf7978445c227a2113270dcf3e0f8de585236f177b9a2358bbfa403',
  // school name (two words)
  '6843d4821d7be845fa25a02ffd6328586803a5ec7a6d0a6d0a855c66ddaff38a',
]);

const hash = (s: string): string => createHash('sha256').update(s).digest('hex');

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((f) => f && f !== 'package-lock.json' && !/\.(png|jpe?g|gif|ico|woff2?)$/i.test(f));

const hits: string[] = [];
for (const file of files) {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const words = line
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    for (let w = 0; w < words.length; w++) {
      const one = words[w];
      const two = w + 1 < words.length ? `${one} ${words[w + 1]}` : '';
      if (BLOCKED.has(hash(one)) || (two && BLOCKED.has(hash(two)))) {
        hits.push(`${file}:${i + 1}`);
        break;
      }
    }
  });
}

if (hits.length) {
  console.error('✗ Privacy check failed: a private school or district name appears in:');
  for (const h of hits) console.error(`  • ${h}`);
  console.error('Use "Her high school" instead.');
  process.exit(1);
}
console.log(`✓ Privacy check passed (${files.length} files scanned).`);
