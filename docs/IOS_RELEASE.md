# iOS release

`.github/workflows/ios-release.yml` builds a signed IPA and uploads it to App
Store Connect, where it appears in TestFlight.

It runs when a GitHub release is published, or manually from **Actions → iOS
release → Run workflow**. It runs alongside the Android release workflow on the
same release.

Submitting a build for App Review stays a manual step in App Store Connect.

## Versioning

| Field             | Source                                                        |
| ----------------- | ------------------------------------------------------------- |
| Marketing version | The release tag (or the `version` input) as `x.y.z`           |
| Build number      | `baseBuildNumber` in `package.json` + the workflow run number |

App Store versions can only be `x.y.z`, so the prerelease part of the tag is
dropped: `v1.2.0-beta.1` uploads as `1.2.0`. A later `1.2.0` release uploads a
new build of the same version. Once `1.2.0` is approved on the App Store, the
next release needs a higher version.

The workflow writes both values into
`src-capacitor/ios/App/App.xcodeproj/project.pbxproj` for the build
(`scripts/appstore/set-ios-version.sh`). After an upload it commits them to the
default branch as `chore(ios): set version to <version> (<build>) [skip ci]`,
so local Xcode builds start from the last released version.

The run number belongs to this workflow, so iOS and Android build numbers grow
separately. If a build number is ever rejected as already used, raise
`baseBuildNumber`.

## Outputs

- The IPA is uploaded as a run artifact named `itta-ios-<version>`.
- On a published release it is also attached to the release downloads.

## Manual runs

| Input     | Purpose                                                             |
| --------- | ------------------------------------------------------------------- |
| `version` | Version to build                                                    |
| `publish` | Upload to App Store Connect and commit the version; off builds only |

Turn `publish` off to check that signing and the archive work without touching
App Store Connect or the repo.

## Secrets

| Secret                            | Value                                                 |
| --------------------------------- | ----------------------------------------------------- |
| `APP_ENV_FILE`                    | Production `.env` contents for the web build (shared) |
| `IOS_DISTRIBUTION_CERT_BASE64`    | `base64 -i distribution.p12 \| tr -d '\n'`            |
| `IOS_DISTRIBUTION_CERT_PASSWORD`  | Password set when exporting the `.p12`                |
| `IOS_PROVISIONING_PROFILE_BASE64` | `base64 -i Itta.mobileprovision \| tr -d '\n'`        |
| `APP_STORE_CONNECT_API_KEY`       | Full text of the `AuthKey_<id>.p8` file               |
| `APP_STORE_CONNECT_KEY_ID`        | Key ID of that API key                                |
| `APP_STORE_CONNECT_ISSUER_ID`     | Issuer ID from the App Store Connect API keys page    |

### Distribution certificate

1. Open **Keychain Access** on the Mac that signs the app.
2. Under **My Certificates**, find **Apple Distribution: …** (team
   `4Q2H5V7YQ3`) and expand it to check the private key is there.
3. Right-click the certificate, choose **Export**, save as `.p12` and set a
   password.

If there is no distribution certificate, create one in Xcode under **Settings →
Accounts → Manage Certificates → + → Apple Distribution**.

### Provisioning profile

1. In the Apple Developer portal, open **Certificates, Identifiers & Profiles →
   Profiles**.
2. Download the **App Store** profile for `com.greysoft.itta.app` (the one named
   `Itta`). It must include the distribution certificate above and the Sign in
   with Apple capability.

The workflow installs the profile and points the Release build at it by its
UUID, so the profile name doesn't have to match. When the profile expires or is
regenerated, update the secret.

### App Store Connect API key

1. In App Store Connect, open **Users and Access → Integrations → App Store
   Connect API → Team Keys**.
2. Generate a key with the **App Manager** role (or **Admin**).
3. Download the `.p8` file (it can only be downloaded once) and note the key ID
   and the issuer ID shown above the list.

## Xcode

The job runs on GitHub's `xcode-27` runner (macOS 27) with the newest stable
Xcode 27 installed there, so uploads are built with the iOS 27 SDK that Apple
requires from April 2027. The archive step prints the SDK it used, so check it
against Apple's current minimum when an upload warning mentions ITMS-90725, and
move `runs-on` and `xcode-version` to the next Xcode image when Apple raises it.

## Signing

The certificate is imported into a temporary keychain and the profile is
installed only for the run. Nothing about signing is committed, so local Xcode
builds keep using the project's own settings. The keychain, certificate,
profile and API key are removed at the end of every run.

## Requirements

- The app must already exist in App Store Connect.
- If the default branch is protected, allow GitHub Actions to push to it, or
  the version commit step fails.
- Each upload needs a new build number. Re-running a job reuses its run number,
  so start a new run instead of re-running a failed upload.
- Builds show **Missing Compliance** in TestFlight until the export compliance
  question is answered, unless `ITSAppUsesNonExemptEncryption` is set in
  `Info.plist`.
