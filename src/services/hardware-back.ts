import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { Router } from 'vue-router';

type Dismiss = () => void;

/**
 * Handles the Android hardware back button: closes the most recently opened
 * overlay, otherwise goes back one page, and sends the app to the background
 * only when there is no page left to go back to.
 */
export class HardwareBack {
  private static readonly overlays: Dismiss[] = [];

  constructor(private readonly router: Router) {}

  static register(dismiss: Dismiss): void {
    HardwareBack.unregister(dismiss);
    HardwareBack.overlays.push(dismiss);
  }

  static unregister(dismiss: Dismiss): void {
    const index = HardwareBack.overlays.lastIndexOf(dismiss);

    if (index !== -1) HardwareBack.overlays.splice(index, 1);
  }

  install(): void {
    if (Capacitor.getPlatform() !== 'android') return;

    void App.addListener('backButton', () => this.handle());
  }

  private handle(): void {
    const dismiss = HardwareBack.overlays[HardwareBack.overlays.length - 1];

    if (dismiss) {
      dismiss();

      return;
    }

    // vue-router keeps the previous in-app entry on history.state.back.
    if (window.history.state?.back) {
      this.router.back();

      return;
    }

    void App.minimizeApp();
  }
}
