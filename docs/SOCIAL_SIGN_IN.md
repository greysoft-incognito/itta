# Social sign-in

The login page offers Google, Facebook and Apple through
`@capgo/capacitor-social-login` (`src/services/social-auth.ts`). The provider
returns a token, the app sends it to the API at `POST /auth/social/:provider`,
and the session is adopted like a password login.

Creating the provider apps and the API side is covered in itta-api's
[`docs/DEPLOY.md`](https://github.com/greysoft-incognito/itta-api/blob/main/docs/DEPLOY.md).
The ids below must be the same ones the API lists, or it rejects the tokens.

## Build env

A provider's button only shows when its ids are set. With none set, the
"Or continue with" section is hidden.

| Variable                     | Value                                                  |
| ---------------------------- | ------------------------------------------------------ |
| `VITE_GOOGLE_WEB_CLIENT_ID`  | Google **Web** OAuth client id (also used on Android)  |
| `VITE_GOOGLE_IOS_CLIENT_ID`  | Google **iOS** OAuth client id (iOS builds)            |
| `VITE_FACEBOOK_APP_ID`       | Facebook App ID                                        |
| `VITE_FACEBOOK_CLIENT_TOKEN` | Facebook Client Token (Settings → Advanced)            |
| `VITE_APPLE_CLIENT_ID`       | Apple **Services ID** on web, the **bundle id** on iOS |

## Apple return URLs (web only)

Apple sends the person back to `<the page's origin>/auth/login` after web
sign-in (`APPLE_RETURN_PATH` in `src/services/social-auth.ts`). There is no env
variable for it. Apple only accepts return URLs registered on the Services ID,
so every domain the web app is served from needs one:

| Domain                 | Return URL to register                    |
| ---------------------- | ----------------------------------------- |
| `itta.ng`              | `https://itta.ng/auth/login`              |
| `app.itta.ng`          | `https://app.itta.ng/auth/login`          |
| `itta.greysoft.com.ng` | `https://itta.greysoft.com.ng/auth/login` |
| `itta-ng.netlify.app`  | `https://itta-ng.netlify.app/auth/login`  |

Register them under Apple Developer → Identifiers → the Services ID → **Sign in
with Apple** → **Configure** → **Website URLs**: the domain under **Domains and
Subdomains**, the URL under **Return URLs**.

- **Local testing:** `localhost` can't be registered. Open the dev build through
  an HTTPS tunnel on a fixed domain and register that domain's `/auth/login`.
- **Preview deploys:** each Cloudflare Pages deploy gets a new `*.pages.dev`
  domain, so Apple only works on a preview whose branch domain is registered.
- **iOS:** native sign-in uses no return URL.
- **Android:** the Apple button is hidden, because the app is served from
  `https://localhost`, which Apple won't accept.

## Native setup

Run `npx cap sync` after changing the plugin or its config.

### iOS (`src-capacitor/ios/App`)

- Add the reversed Google iOS client id
  (`com.googleusercontent.apps.<id>`) as a URL scheme in `App/Info.plist`.
- Add the **Sign in with Apple** capability to the App target in Xcode.
- For Facebook, add `FacebookAppID`, `FacebookClientToken`,
  `FacebookDisplayName` and the `fb<App ID>` URL scheme to `App/Info.plist`, and
  `fbapi`, `fbauth`, `fbauth2`, `fb-messenger-share-api` and `fbshareextension`
  under `LSApplicationQueriesSchemes`. Add to an existing `CFBundleURLTypes`
  array rather than creating a second one.
- URL callbacks already reach the plugin: `SceneDelegate.swift` forwards
  `openURLContexts` to `SceneDelegateProxy`.
- App Store rules require Apple sign-in on iOS whenever Google or Facebook is
  offered.

### Android (`src-capacitor/android`)

- Register the SHA-1 of every signing key (debug, upload, Play App Signing) on
  the Google **Android** OAuth client for `com.greysoft.itta.app`.
- For Facebook, add `facebook_app_id` and `facebook_client_token` to
  `app/src/main/res/values/strings.xml`, and the matching
  `com.facebook.sdk.ApplicationId` and `com.facebook.sdk.ClientToken`
  `<meta-data>` entries inside `<application>` in `AndroidManifest.xml`.
- Register the app's key hashes on the Facebook app's Android platform.
