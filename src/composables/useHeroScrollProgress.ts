// Scroll progress driver shared by HeroShell + image-hero detail pages.
// Returns 0 at top, 1 once the referenced hero element is ~85% scrolled
// past the viewport top. Pages bind it to a sticky header's bg opacity
// + tone flip so the chrome fades transparent → white as the user scrolls
// past the hero.

import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

export interface HeroScrollProgress {
  /** 0..1 — how much of the hero has scrolled out (with a 0.85 target). */
  progress: Ref<number>;
  /** True past the 0.5 midpoint — used to flip text/icon tone to dark. */
  dark: Ref<boolean>;
}

export function useHeroScrollProgress(
  heroEl: Ref<HTMLElement | null>,
  options: { target?: number; flipAt?: number } = {},
): HeroScrollProgress {
  const target = options.target ?? 0.85;
  const flipAt = options.flipAt ?? 0.5;
  const progress = ref(0);

  function update() {
    const el = heroEl.value;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = el.offsetHeight;
    if (h <= 0) {
      progress.value = 0;
      return;
    }
    const scrolledOut = Math.max(0, h - rect.bottom);
    progress.value = Math.min(1, scrolledOut / (h * target));
  }

  onMounted(() => {
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
  });

  const dark = computed(() => progress.value >= flipAt);

  return { progress, dark };
}
