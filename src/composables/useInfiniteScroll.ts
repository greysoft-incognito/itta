import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

/**
 * Fires `onLoadMore` when a sentinel element scrolls into view. Pair with Alova's
 * `usePagination` in append mode: bump `page.value` in the callback and gate it on
 * `canLoadMore` (e.g. `!isLastPage && !fetching`).
 *
 * Usage:
 * ```ts
 * const { data, page, isLastPage, fetching } = usePagination(handler, { append: true, ... });
 * const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
 * const { sentinel } = useInfiniteScroll(() => page.value++, canLoadMore);
 * ```
 * Then render `<div ref="sentinel" />` at the end of the list.
 */
export function useInfiniteScroll(
  onLoadMore: () => void,
  canLoadMore: Ref<boolean>,
  options: { rootMargin?: string } = {},
) {
  const sentinel = ref<HTMLElement | null>(null);
  let observer: IntersectionObserver | null = null;

  const attach = (el: HTMLElement | null) => {
    observer?.disconnect();
    if (!el) return;
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && canLoadMore.value) onLoadMore();
      },
      { rootMargin: options.rootMargin ?? '240px' },
    );
    observer.observe(el);
  };

  watch(sentinel, attach, { flush: 'post' });
  onBeforeUnmount(() => observer?.disconnect());

  return { sentinel };
}
