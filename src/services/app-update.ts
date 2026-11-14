import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AppUpdate,
  AppUpdateAvailability,
  FlexibleUpdateInstallStatus,
  type AppUpdateInfo,
  type FlexibleUpdateState,
} from '@capawesome/capacitor-app-update';

export type UpdatePrompt =
  | { kind: 'store'; version?: string }
  | { kind: 'restart'; version?: string };

type PromptListener = (prompt: UpdatePrompt) => void;

/**
 * Checks the store for a newer build and drives the platform's update flow.
 *
 * Android: Play releases with update priority >= IMMEDIATE_PRIORITY run the blocking
 * immediate flow, anything else downloads in the background (flexible) and asks
 * for a restart once ready. iOS: asks the user to update and opens the App Store.
 */
export class AppUpdateService {
  static readonly IMMEDIATE_PRIORITY = 4;
  static readonly CHECK_INTERVAL_MS = 30 * 60 * 1000;
  static readonly SNOOZE_MS = 24 * 60 * 60 * 1000;
  static readonly SNOOZE_KEY = 'itta.appUpdate.snoozed';

  private lastCheckAt = 0;
  private checking = false;
  private flexibleListener: PluginListenerHandle | null = null;
  private onVisibility = () => {
    if (document.visibilityState === 'visible') void this.check();
  };

  constructor(private readonly onPrompt: PromptListener) {}

  static isSupported(): boolean {
    return Capacitor.isNativePlatform();
  }

  start() {
    if (!AppUpdateService.isSupported()) return;

    document.addEventListener('visibilitychange', this.onVisibility);
    void this.check(true);
  }

  async stop() {
    document.removeEventListener('visibilitychange', this.onVisibility);
    await this.flexibleListener?.remove();
    this.flexibleListener = null;
  }

  async check(force = false) {
    const now = Date.now();
    if (this.checking) return;
    if (!force && now - this.lastCheckAt < AppUpdateService.CHECK_INTERVAL_MS) return;

    this.checking = true;
    this.lastCheckAt = now;

    try {
      const info = await AppUpdate.getAppUpdateInfo();

      if (Capacitor.getPlatform() === 'android') await this.handleAndroid(info);
      else this.handleIos(info);
    } catch (err) {
      console.warn('[itta:app-update]', err);
    } finally {
      this.checking = false;
    }
  }

  async openStore() {
    await AppUpdate.openAppStore();
  }

  async completeFlexibleUpdate() {
    await AppUpdate.completeFlexibleUpdate();
  }

  snooze(version?: string) {
    try {
      localStorage.setItem(
        AppUpdateService.SNOOZE_KEY,
        JSON.stringify({ version: version ?? '', until: Date.now() + AppUpdateService.SNOOZE_MS }),
      );
    } catch {
      /* storage unavailable */
    }
  }

  private isSnoozed(version?: string): boolean {
    try {
      const raw = localStorage.getItem(AppUpdateService.SNOOZE_KEY);
      if (!raw) return false;

      const snooze = JSON.parse(raw) as { version: string; until: number };

      return snooze.version === (version ?? '') && snooze.until > Date.now();
    } catch {
      return false;
    }
  }

  private async handleAndroid(info: AppUpdateInfo) {
    const version = info.availableVersionName;

    if (info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
      this.onPrompt({ kind: 'restart', version });
      return;
    }

    if (info.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS) {
      if (info.immediateUpdateAllowed) await AppUpdate.performImmediateUpdate();
      return;
    }

    if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return;

    const urgent = (info.updatePriority ?? 0) >= AppUpdateService.IMMEDIATE_PRIORITY;

    if ((urgent || !info.flexibleUpdateAllowed) && info.immediateUpdateAllowed) {
      await AppUpdate.performImmediateUpdate();
      return;
    }

    if (info.flexibleUpdateAllowed) {
      if (this.isSnoozed(version)) return;

      await this.listenForFlexibleDownload(version);
      await AppUpdate.startFlexibleUpdate();
      return;
    }

    if (!this.isSnoozed(version)) this.onPrompt({ kind: 'store', version });
  }

  private handleIos(info: AppUpdateInfo) {
    const version = info.availableVersionName;

    if (info.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return;
    if (this.isSnoozed(version)) return;

    this.onPrompt({ kind: 'store', version });
  }

  private async listenForFlexibleDownload(version?: string) {
    if (this.flexibleListener) return;

    this.flexibleListener = await AppUpdate.addListener(
      'onFlexibleUpdateStateChange',
      (state: FlexibleUpdateState) => {
        if (state.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
          this.onPrompt({ kind: 'restart', version });
        }
      },
    );
  }
}
