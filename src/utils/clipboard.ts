// Copy text to the OS clipboard, with a fallback for non-secure contexts.
//
// `navigator.clipboard` is only defined on `https://` and `http://localhost`.
// When testing on a real device via local IP (e.g. http://192.168.1.5:5173),
// `navigator.clipboard` is `undefined` and the modern API silently no-ops —
// the toast fires but the clipboard stays empty. This util tries the modern
// API first and falls back to a hidden textarea + execCommand('copy') for
// the legacy path.
//
// Returns true if the copy succeeded; callers should branch on it to decide
// whether to surface a "copied" or "couldn't copy" toast.

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  // Modern path — secure contexts.
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied, document not focused, etc. — fall through.
    }
  }

  // Legacy path — works on non-secure origins. Off-screen, readonly,
  // pointer-events: none so it never paints or steals taps.
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
