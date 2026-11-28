import type { PagePreview } from './PreviewResolver';

/** Writes a page's preview into the shell's title and meta tags, and makes image URLs absolute. */
export class MetaRewriter {
  constructor(
    private readonly url: URL,
    private readonly preview: PagePreview | null,
  ) {}

  transform(response: Response): Response {
    const values = this.values();

    const rewritten = new HTMLRewriter()
      .on('title', {
        element: (element) => {
          if (this.preview) element.setInnerContent(this.preview.title);
        },
      })
      .on('meta[name], meta[property]', {
        element: (element) => {
          const key = element.getAttribute('property') ?? element.getAttribute('name');
          const value = key ? values.get(key) : undefined;

          if (value !== undefined) element.setAttribute('content', value);
        },
      })
      .on('head', {
        element: (element) => {
          element.append(`<meta property="og:url" content="${escapeAttribute(this.url.href)}" />`, {
            html: true,
          });
        },
      })
      .transform(response);

    const headers = new Headers(rewritten.headers);
    headers.delete('ETag');

    return new Response(rewritten.body, { status: rewritten.status, headers });
  }

  private values(): Map<string, string> {
    const values = new Map<string, string>();
    const preview = this.preview;

    if (preview) {
      values.set('description', preview.description);
      values.set('og:type', preview.type);
      values.set('og:title', preview.title);
      values.set('og:description', preview.description);
      values.set('twitter:title', preview.title);
      values.set('twitter:description', preview.description);

      if (preview.image) {
        values.set('og:image', preview.image);
        values.set('twitter:image', preview.image);
        values.set('twitter:card', preview.type === 'profile' ? 'summary' : 'summary_large_image');
      }
    }

    return new Map([...this.absoluteDefaults(), ...values]);
  }

  /** The shell ships its default image as a root-relative path, which crawlers don't resolve. */
  private absoluteDefaults(): Map<string, string> {
    const image = new URL('/android-chrome-512x512.png', this.url.origin).href;

    return new Map([
      ['og:image', image],
      ['twitter:image', image],
    ]);
  }
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
