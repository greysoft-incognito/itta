#!/usr/bin/env node
/**
 * Writes Play "What's new" notes from the non-admin `feat` commits since the
 * previous release tag.
 *
 * Usage: node scripts/play/release-notes.mjs <outputDir> [ref] [locale]
 *
 * Produces <outputDir>/whatsnew-<locale> (default en-US), capped at Play's
 * 500 character limit.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export class FeatureCommit {
  static pattern = /^feat(?:\(([^)]+)\))?!?:\s*(.+)$/i;

  constructor(subject) {
    const match = subject.match(FeatureCommit.pattern);

    this.valid = Boolean(match);
    this.scope = match?.[1]?.toLowerCase() ?? '';
    this.summary = (match?.[2] ?? '').replace(/\s*\(#\d+\)\s*$/, '').trim();
  }

  isForUsers() {
    return this.valid && this.summary !== '' && !/admin/i.test(`${this.scope} ${this.summary}`);
  }

  toNote() {
    return `• ${this.summary.charAt(0).toUpperCase()}${this.summary.slice(1)}`;
  }
}

export class ReleaseNotes {
  static limit = 500;
  static fallback = 'Bug fixes and performance improvements.';
  static tagPattern = 'v[0-9]*.[0-9]*.[0-9]*';

  constructor(ref = 'HEAD') {
    this.ref = ref;
  }

  git(...args) {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  }

  previousTag() {
    for (const match of [ReleaseNotes.tagPattern, ReleaseNotes.tagPattern.slice(1)]) {
      try {
        return this.git('describe', '--tags', '--abbrev=0', `--match=${match}`, `${this.ref}^`);
      } catch {
        // No earlier tag in this format.
      }
    }

    return null;
  }

  subjects() {
    const previous = this.previousTag();
    const range = previous ? `${previous}..${this.ref}` : this.ref;
    const output = this.git('log', '--no-merges', '--format=%s', '--max-count=200', range);

    return output ? output.split('\n') : [];
  }

  text() {
    const notes = [];
    let length = 0;

    for (const subject of this.subjects()) {
      const commit = new FeatureCommit(subject);

      if (!commit.isForUsers()) continue;

      const note = commit.toNote();

      if (notes.includes(note)) continue;
      if (length + note.length + 1 > ReleaseNotes.limit) break;

      notes.push(note);
      length += note.length + 1;
    }

    return notes.length ? notes.join('\n') : ReleaseNotes.fallback;
  }

  write(directory, locale = 'en-US') {
    const text = this.text();

    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, `whatsnew-${locale}`), `${text}\n`);

    return text;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [directory = 'whatsnew', ref, locale] = process.argv.slice(2);

  console.log(new ReleaseNotes(ref || 'HEAD').write(directory, locale || 'en-US'));
}
