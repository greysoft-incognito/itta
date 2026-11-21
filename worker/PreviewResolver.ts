import { ApiClient, isRecord } from './ApiClient';

export interface PagePreview {
  title: string;
  description: string;
  image: string | null;
  type: 'profile' | 'website';
}

type Data = { [key: string]: unknown };
type Mapper = (data: Data) => PagePreview | null;

const DESCRIPTION_LIMIT = 200;

/** A shareable client route, the API resource behind it and how that resource reads as a preview. */
class PreviewRoute {
  constructor(
    private readonly pattern: RegExp,
    private readonly endpoint: (param: string) => string,
    readonly map: Mapper,
  ) {}

  endpointFor(pathname: string): string | null {
    const match = this.pattern.exec(pathname);

    if (!match) return null;

    try {
      return this.endpoint(encodeURIComponent(decodeURIComponent(match[1])));
    } catch {
      return null;
    }
  }
}

/** Builds the link preview for a path from the public API, or null when the path has none. */
export class PreviewResolver {
  private readonly routes: PreviewRoute[] = [
    new PreviewRoute(/^\/tailors\/@([^/]+)\/?$/, (h) => `/tailors/handle/${h}`, tailor),
    new PreviewRoute(/^\/tailors\/([^/@][^/]*)\/?$/, (id) => `/tailors/${id}`, tailor),
    new PreviewRoute(/^\/sellers\/@([^/]+)\/?$/, (h) => `/sellers/handle/${h}`, seller),
    new PreviewRoute(/^\/sellers\/([^/@][^/]*)\/?$/, (id) => `/sellers/${id}`, seller),
    new PreviewRoute(/^\/marketplace\/([^/]+)\/?$/, (id) => `/marketplace/${id}`, product),
    new PreviewRoute(/^\/designs\/([^/]+)\/?$/, (id) => `/designs/${id}`, design),
    new PreviewRoute(/^\/catalogs\/([^/]+)\/?$/, (id) => `/catalogs/${id}`, catalog),
    new PreviewRoute(/^\/c\/([^/]+)\/?$/, (slug) => `/collections/${slug}`, collection),
  ];

  constructor(private readonly api: ApiClient) {}

  async resolve(pathname: string): Promise<PagePreview | null> {
    for (const route of this.routes) {
      const endpoint = route.endpointFor(pathname);

      if (!endpoint) continue;

      const data = await this.api.get(endpoint);

      return data ? route.map(data) : null;
    }

    return null;
  }
}

function tailor(data: Data): PagePreview | null {
  const name = text(data.name) ?? text(data.username);

  if (!name) return null;

  const location = text(data.location);

  return {
    title: `${name} · Tailor on Itta`,
    description: clip(
      text(data.bio) ??
        `${name} makes made-to-measure fashion${location ? ` in ${location}` : ''}. Book them on Itta.`,
    ),
    image: imageUrl(data.avatarUrl),
    type: 'profile',
  };
}

function seller(data: Data): PagePreview | null {
  const name = text(data.businessName) ?? text(data.name) ?? text(data.username);

  if (!name) return null;

  const location = text(data.location);

  return {
    title: `${name} · Seller on Itta`,
    description: clip(
      text(data.bio) ??
        `Shop fabrics and fashion from ${name}${location ? ` in ${location}` : ''} on Itta.`,
    ),
    image: imageUrl(data.avatarUrl),
    type: 'profile',
  };
}

function product(data: Data): PagePreview | null {
  const name = text(data.name);

  if (!name) return null;

  const sellerName = text(data.sellerName);

  return {
    title: `${name} · Itta Marketplace`,
    description: clip(
      sellerName
        ? `${name} from ${sellerName}, on the Itta Marketplace.`
        : `${name} on the Itta Marketplace.`,
    ),
    image: firstImage(data.images) ?? imageUrl(data.imageUrl),
    type: 'website',
  };
}

function design(data: Data): PagePreview | null {
  const title = text(data.title);

  if (!title) return null;

  const designer = text(data.providerName);

  return {
    title: designer ? `${title} by ${designer} · Itta` : `${title} · Itta`,
    description: clip(
      text(data.description) ??
        `${title}${designer ? `, a design by ${designer}` : ''}. Get it made to your measurements on Itta.`,
    ),
    image: firstImage(data.images) ?? imageUrl(data.imageUrl),
    type: 'website',
  };
}

function catalog(data: Data): PagePreview | null {
  const name = text(data.name);

  if (!name) return null;

  const count = typeof data.designCount === 'number' ? data.designCount : 0;

  return {
    title: `${name} · Itta`,
    description: clip(
      count
        ? `A catalog of ${count} design${count === 1 ? '' : 's'} on Itta.`
        : `A design catalog on Itta.`,
    ),
    image: firstImage(data.previewSwatches),
    type: 'website',
  };
}

function collection(data: Data): PagePreview | null {
  const title = text(data.title);

  if (!title) return null;

  return {
    title: `${title} · Itta`,
    description: clip(text(data.subtitle) ?? `${title}, curated on Itta.`),
    image: imageUrl(data.heroImageUrl),
    type: 'website',
  };
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function clip(value: string): string {
  return value.length > DESCRIPTION_LIMIT
    ? `${value.slice(0, DESCRIPTION_LIMIT - 1).trimEnd()}…`
    : value;
}

function imageUrl(value: unknown): string | null {
  return typeof value === 'string' && /^https?:\/\//.test(value) ? value : null;
}

function firstImage(value: unknown): string | null {
  if (!Array.isArray(value)) return null;

  for (const item of value) {
    const url = imageUrl(isRecord(item) ? item.url : item);

    if (url) return url;
  }

  return null;
}
