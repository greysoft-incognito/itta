// Native sign-in with Google and Apple. The provider SDK proves who the
// person is; the token it returns goes to `POST /auth/social/:provider`, which
// verifies it and issues the Itta session.

import { Capacitor } from '@capacitor/core';
import { SocialLogin, type InitializeOptions } from '@capgo/capacitor-social-login';

export type SocialProvider = 'google' | 'apple';

/** What the backend needs from a provider sign-in. */
export interface SocialCredential {
  token: string;
  firstname?: string;
  lastname?: string;
}

/**
 * Where Apple's web sign-in returns to, on the page's own origin. Each origin the
 * app is served from must be a Return URL on the Apple Services ID.
 */
const APPLE_RETURN_PATH = '/auth/login';

const config = {
  googleWebClientId: import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined,
  googleIosClientId: import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID as string | undefined,
  appleClientId: import.meta.env.VITE_APPLE_CLIENT_ID as string | undefined,
};

class SocialAuthClient {
  private initialized: Promise<void> | null = null;

  /** Providers configured for this build, in display order. */
  available(): SocialProvider[] {
    const platform = Capacitor.getPlatform();
    const ios = platform === 'ios';
    const providers: SocialProvider[] = [];

    if (config.googleWebClientId && (!ios || config.googleIosClientId)) providers.push('google');
    // Android has no web origin Apple accepts as a Return URL.
    if (config.appleClientId && platform !== 'android') providers.push('apple');

    return providers;
  }

  /** Runs the provider's sign-in. Resolves null when the person cancels it. */
  async signIn(provider: SocialProvider): Promise<SocialCredential | null> {
    await this.initialize();

    try {
      if (provider === 'google') return await this.google();

      return await this.apple();
    } catch (error) {
      if (this.isCancellation(error)) return null;
      throw error;
    }
  }

  private async google(): Promise<SocialCredential> {
    const { result } = await SocialLogin.login({
      provider: 'google',
      options: { scopes: ['email', 'profile'] },
    });

    if (result.responseType !== 'online' || !result.idToken) {
      throw new Error('Google did not return a sign-in token.');
    }

    return { token: result.idToken };
  }

  // Apple shares the name only on the first sign-in, so it travels with the token.
  private async apple(): Promise<SocialCredential> {
    const { result } = await SocialLogin.login({
      provider: 'apple',
      options: { scopes: ['email', 'name'] },
    });

    if (!result.idToken) throw new Error('Apple did not return a sign-in token.');

    return {
      token: result.idToken,
      firstname: result.profile.givenName ?? undefined,
      lastname: result.profile.familyName ?? undefined,
    };
  }

  private initialize(): Promise<void> {
    this.initialized ??= SocialLogin.initialize(this.options()).catch((error) => {
      this.initialized = null;
      throw error;
    });

    return this.initialized;
  }

  private options(): InitializeOptions {
    const options: InitializeOptions = {};

    if (config.googleWebClientId) {
      options.google = {
        webClientId: config.googleWebClientId,
        iOSClientId: config.googleIosClientId,
        iOSServerClientId: config.googleWebClientId,
        mode: 'online',
      };
    }

    if (config.appleClientId) {
      options.apple = {
        clientId: config.appleClientId,
        // Native iOS signs in without a redirect.
        redirectUrl:
          Capacitor.getPlatform() === 'ios' ? '' : `${window.location.origin}${APPLE_RETURN_PATH}`,
      };
    }

    return options;
  }

  private isCancellation(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error ?? '');

    return /cancel|closed|dismiss/i.test(message);
  }
}

export const socialAuth = new SocialAuthClient();
