#!/usr/bin/env node
/**
 * Behavioural checks for the logic a green build cannot vouch for.
 *
 * These are NOT a test framework and nothing new is installed. Each check is
 * a standalone TypeScript file that imports real app code, runs it against
 * fixtures, prints what it produced, and asserts. esbuild (already a Vite
 * dependency) bundles it; node runs it.
 *
 * Contract: every check prints exactly one line `CHECK: PASS` or
 * `CHECK: FAIL` as its verdict. A check that prints neither is treated as a
 * failure — a silent crash must not read as success.
 *
 * Why these exist: every bug listed in checks/README.md passed `pnpm build`
 * AND passed eslint. Type-checking cannot tell you a timeline step is lying,
 * a currency is off by 100x, or one role's action never reaches another's
 * screen.
 *
 * Usage:  pnpm check
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const out = mkdtempSync(join(tmpdir(), 'itta-checks-'));

const files = readdirSync(here)
  .filter((f) => f.endsWith('.check.ts'))
  .sort();

if (!files.length) {
  console.error('No .check.ts files found in checks/');
  process.exit(1);
}

let failed = 0;

for (const file of files) {
  const name = file.replace('.check.ts', '');
  const bundle = join(out, `${name}.cjs`);
  process.stdout.write(`\n${'='.repeat(60)}\n${name}\n${'='.repeat(60)}\n`);

  try {
    await build({
      entryPoints: [join(here, file)],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile: bundle,
      logLevel: 'error',
      // `@/…` is the app's path alias, which esbuild does not read from tsconfig.
      alias: { '@': join(root, 'src') },
    });
  } catch {
    console.error(`  BUILD FAILED: ${file}`);
    failed++;
    continue;
  }

  let stdout = '';
  try {
    stdout = execFileSync(process.execPath, [bundle], { cwd: root, encoding: 'utf8' });
    process.stdout.write(stdout);
  } catch (err) {
    process.stdout.write(err.stdout ?? '');
    console.error(`  RUN FAILED: ${file}`);
    failed++;
    continue;
  }

  // Match the verdict EXACTLY. Substring-matching "FAILED" meant a scenario
  // LABEL ("3. Garment run FAILED") reported a failure for a passing check.
  const verdict = /^CHECK: (PASS|FAIL)$/m.exec(stdout);
  if (!verdict) {
    console.error(`  NO VERDICT: ${file} printed neither PASS nor FAIL`);
    failed++;
  } else if (verdict[1] === 'FAIL') {
    failed++;
  }
}

rmSync(out, { recursive: true, force: true });

console.log(`\n${'='.repeat(60)}`);
if (failed) {
  console.error(`${failed} of ${files.length} checks FAILED`);
  process.exit(1);
}
console.log(`all ${files.length} checks passed`);
