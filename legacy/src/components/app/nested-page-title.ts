import type { RouteLocationNormalizedLoaded } from 'vue-router';

const detailTitleByParent: Record<string, string> = {
  jobs: 'Job Details',
  requests: 'Request Details',
  marketplace: 'Design Details',
};

export function resolveNestedPageTitle(route: RouteLocationNormalizedLoaded): string {
  const metaTitle = route.meta?.title;
  if (typeof metaTitle === 'string' && metaTitle.trim().length > 0) {
    return metaTitle;
  }

  const pathSegments = route.path.split('/').filter(Boolean);
  if (pathSegments.length === 0) return 'Details';

  const last = pathSegments[pathSegments.length - 1] ?? '';
  if (route.params.id && pathSegments.length >= 2) {
    const parent = pathSegments[pathSegments.length - 2] ?? '';
    return detailTitleByParent[parent] ?? 'Details';
  }

  if (last.length === 0) return 'Details';
  return last
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
