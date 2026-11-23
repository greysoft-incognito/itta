# Android release

`.github/workflows/android-release.yml` builds a signed APK and AAB and submits
the AAB to Google Play with
[`r0adkll/upload-google-play`](https://github.com/r0adkll/upload-google-play).

It runs when a GitHub release is published, or manually from **Actions →
Android release → Run workflow**.

## Versioning

| Field        | Source                                                         |
| ------------ | -------------------------------------------------------------- |
| Version name | The release tag (or the `version` input), leading `v` optional |
| Version code | `baseBuildNumber` in `package.json` + the workflow run number  |

Versions must be semantic: `1.2.0`, `v1.2.0`, `1.2.0-alpha`, `1.2.0-beta.1`.

The workflow writes both values into `src-capacitor/android/app/build.gradle`
for the build (`scripts/play/set-android-version.sh`). After a Play upload it
commits them to the default branch as
`chore(android): set version to <name> (<code>) [skip ci]`, so local builds and
the next manual run start from the last released version.

`baseBuildNumber` only changes if the version code ever needs to jump (for
example after a re-upload outside this workflow); raise it so that
`baseBuildNumber + run number` stays above the last code on Play.

## Tracks

The prerelease part of the version picks the highest track, and every lower
track gets the same build (`scripts/play/release-plan.mjs`).

| Version                          | Tracks                                            |
| -------------------------------- | ------------------------------------------------- |
| `x.y.z`                          | production, beta (open), alpha (closed), internal |
| `x.y.z-beta[.n]`, `x.y.z-rc[.n]` | beta, alpha, internal                             |
| `x.y.z-alpha[.n]`                | alpha, internal                                   |
| `x.y.z-internal`                 | internal                                          |

A release marked as **pre-release** on GitHub (or the `prerelease` input) never
goes to production and always includes open testing. Any other prerelease
identifier fails the run.

## Release notes

`scripts/play/release-notes.mjs` collects the `feat:` commits since the previous
release tag, drops anything scoped to or mentioning admin, and writes them to
`whatsnew-en-US`, capped at Play's 500 characters. With no user-facing features
the note reads "Bug fixes and performance improvements."

Write `feat` commit subjects as the line users should read in the store.

## Outputs

- The APK and AAB are uploaded as run artifacts, named
  `itta-<version name>-<version code>.apk` / `.aab`.
- On a published release they are also attached to the release downloads.

## Manual runs

| Input        | Purpose                                                   |
| ------------ | --------------------------------------------------------- |
| `version`    | Version name to build                                     |
| `prerelease` | Treat as a pre-release (skips production, adds open test) |
| `publish`    | Upload to Play and commit the version; off builds only    |

Turn `publish` off to check a build without touching Play or the repo.

## Secrets

| Secret                      | Value                                                     |
| --------------------------- | --------------------------------------------------------- |
| `APP_ENV_FILE`              | Production `.env` contents for the web build              |
| `ANDROID_KEYSTORE_BASE64`   | `base64 -w0 upload.jks`                                   |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password                                         |
| `ANDROID_KEY_ALIAS`         | Upload key alias                                          |
| `ANDROID_KEY_PASSWORD`      | Optional; defaults to the keystore password               |
| `PLAY_SERVICE_ACCOUNT_JSON` | Play Console service account key with release permissions |
| `GOOGLE_SERVICES_JSON`      | Optional; `google-services.json` for Firebase push        |

Signing is passed to Gradle as `android.injected.signing.*` properties, so
`build.gradle` has no signing setup and local builds are unaffected.

## Requirements

- The app must already exist on Play with at least one manually uploaded build.
- If the default branch is protected, allow GitHub Actions to push to it, or
  the version commit step fails.
- Each upload needs a new version code. Re-running a job reuses its run number,
  so start a new run instead of re-running a failed upload.
