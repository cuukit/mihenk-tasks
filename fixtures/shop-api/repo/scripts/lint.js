// Dependency-free checks run in CI before the tests:
//   - every .js file parses (node --check)
//   - no console.log in src/ (use the logger)
//   - no focused tests (.only) in test/
//   - LF line endings, no tabs, no trailing whitespace, final newline
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const DIRS = ['src', 'test', 'scripts'];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else if (entry.name.endsWith('.js')) out.push(path);
  }
  return out;
}

const problems = [];
const files = DIRS.flatMap((dir) => walk(join(root, dir)));

for (const file of files) {
  const rel = relative(root, file);
  const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (check.status !== 0) {
    problems.push(`${rel}: does not parse\n${check.stderr.trim()}`);
    continue;
  }
  const text = readFileSync(file, 'utf8');
  if (text.includes('\r')) problems.push(`${rel}: CRLF line endings`);
  if (!text.endsWith('\n')) problems.push(`${rel}: missing final newline`);
  text.split('\n').forEach((line, i) => {
    if (line.includes('\t')) problems.push(`${rel}:${i + 1}: tab character`);
    if (/\s+$/.test(line)) problems.push(`${rel}:${i + 1}: trailing whitespace`);
    if (rel.startsWith('src') && /console\.log\(/.test(line)) problems.push(`${rel}:${i + 1}: console.log in src`);
    if (rel.startsWith('test') && /\b(test|it|describe)\.only\(/.test(line)) problems.push(`${rel}:${i + 1}: focused test`);
  });
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n')}\n\nlint: ${problems.length} problem(s)\n`);
  process.exit(1);
}
process.stdout.write(`lint: ${files.length} files OK\n`);
