#!/usr/bin/env node
/**
 * Resolves the version name, build number, iOS marketing version and Play
 * tracks for a release.
 *
 * Usage: node scripts/play/release-plan.mjs <version> <prerelease> <runNumber>
 *
 * Track mapping (by the semver prerelease identifier):
 *   1.2.3             -> production, beta, alpha, internal
 *   1.2.3-beta[.n]    -> beta, alpha, internal          (open testing)
 *   1.2.3-rc[.n]      -> beta, alpha, internal          (open testing)
 *   1.2.3-alpha[.n]   -> alpha, internal                (closed testing)
 *   1.2.3-internal    -> internal                       (internal testing)
 * A GitHub release marked as pre-release never reaches production and always
 * reaches open testing.
 *
 * Outputs are written to $GITHUB_OUTPUT when set, and printed either way.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export class ReleaseVersion {
  static pattern =
    /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/;

  constructor(raw) {
    const match = String(raw ?? '')
      .trim()
      .match(ReleaseVersion.pattern);

    if (!match) {
      throw new Error(`"${raw}" is not a semantic version (x.y.z, x.y.z-alpha, x.y.z-beta.1).`);
    }

    this.name = match[0].replace(/^v/, '');
    this.core = `${match[1]}.${match[2]}.${match[3]}`;
    this.prerelease = match[4] ?? null;
    this.channel = this.prerelease ? this.prerelease.split('.')[0].toLowerCase() : null;
  }
}

export class TrackPlan {
  static order = ['production', 'beta', 'alpha', 'internal'];

  static channels = {
    beta: 'beta',
    rc: 'beta',
    alpha: 'alpha',
    internal: 'internal',
  };

  constructor(version, markedPrerelease) {
    this.version = version;
    this.markedPrerelease = markedPrerelease;
  }

  highestTrack() {
    const track = this.version.channel ? TrackPlan.channels[this.version.channel] : 'production';

    if (!track) {
      throw new Error(
        `Unknown prerelease "${this.version.prerelease}". Use alpha, beta, rc or internal.`,
      );
    }

    if (!this.markedPrerelease) return track;

    return track === 'production' ? 'beta' : track;
  }

  tracks() {
    const highest = TrackPlan.order.indexOf(this.highestTrack());
    const tracks = new Set(TrackPlan.order.slice(highest));

    if (this.markedPrerelease) tracks.add('beta');

    return TrackPlan.order.filter((track) => tracks.has(track));
  }
}

export class BuildNumber {
  constructor(packageJson) {
    this.base = Number(packageJson.baseBuildNumber);

    if (!Number.isInteger(this.base) || this.base < 1) {
      throw new Error('package.json needs a positive integer "baseBuildNumber".');
    }
  }

  forRun(runNumber) {
    const run = Number(runNumber);

    if (!Number.isInteger(run) || run < 0) {
      throw new Error(`"${runNumber}" is not a valid run number.`);
    }

    return this.base + run;
  }
}

function main([version, prerelease, runNumber]) {
  const packageJson = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const release = new ReleaseVersion(version);
  const plan = new TrackPlan(release, String(prerelease) === 'true');

  const outputs = {
    version_name: release.name,
    version_code: new BuildNumber(packageJson).forRun(runNumber),
    marketing_version: release.core,
    tracks: plan.tracks().join(','),
  };

  const lines = Object.entries(outputs).map(([key, value]) => `${key}=${value}`);

  console.log(lines.join('\n'));

  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exit(1);
  }
}
