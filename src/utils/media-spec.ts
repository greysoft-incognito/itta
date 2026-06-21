// Visual quality + aspect rules for every image upload in the app. Keyed by
// MediaKind so the same uploader / cropper can be reused everywhere with one
// prop. Server should mirror these rules on receipt, see BACKEND_TODO.

export type MediaKind =
  | 'avatar'
  | 'design'
  | 'market-product'
  | 'fabric'
  | 'sew-post'
  | 'hero'
  | 'milestone'
  | 'dispute'
  | 'selfie';

export interface MediaSpec {
  /** Width / height. */
  aspect: number;
  minWidth: number;
  minHeight: number;
  /** Hard cap on the *uploaded* file size before crop. */
  maxBytes: number;
  outputType: 'image/jpeg' | 'image/png';
  /** 0..1, jpeg only. */
  outputQuality: number;
  /** Short label for the UI. */
  label: string;
  /** Short copy that explains what's expected. */
  hint: string;
}

const MB = 1024 * 1024;

export const MEDIA_SPECS: Record<MediaKind, MediaSpec> = {
  avatar: {
    aspect: 1,
    minWidth: 400,
    minHeight: 400,
    maxBytes: 5 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Avatar · 1:1',
    hint: 'Square, at least 400x400. Face well-lit and centred.',
  },
  design: {
    aspect: 3 / 4,
    minWidth: 600,
    minHeight: 800,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Design photo · 3:4',
    hint: 'Portrait, at least 600x800. Full garment, neutral backdrop.',
  },
  'market-product': {
    aspect: 1,
    minWidth: 800,
    minHeight: 800,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Product photo · 1:1',
    hint: 'Square, at least 800x800. Even lighting, neutral background.',
  },
  fabric: {
    aspect: 1,
    minWidth: 800,
    minHeight: 800,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Fabric closeup · 1:1',
    hint: 'Square, at least 800x800. Capture the pattern + texture sharply.',
  },
  'sew-post': {
    aspect: 4 / 5,
    minWidth: 600,
    minHeight: 750,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.88,
    label: 'Sew post · 4:5',
    hint: 'Portrait, at least 600x750. Inspiration shot or reference photo.',
  },
  hero: {
    aspect: 16 / 9,
    minWidth: 1200,
    minHeight: 675,
    maxBytes: 10 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Hero banner · 16:9',
    hint: 'Wide landscape, at least 1200x675.',
  },
  milestone: {
    aspect: 4 / 3,
    minWidth: 600,
    minHeight: 450,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.85,
    label: 'Milestone photo · 4:3',
    hint: 'Show the current state of the work.',
  },
  dispute: {
    aspect: 4 / 3,
    minWidth: 600,
    minHeight: 450,
    maxBytes: 8 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.85,
    label: 'Evidence photo · 4:3',
    hint: 'Clear shot of the issue. Multiple angles help.',
  },
  selfie: {
    aspect: 3 / 4,
    minWidth: 600,
    minHeight: 800,
    maxBytes: 5 * MB,
    outputType: 'image/jpeg',
    outputQuality: 0.9,
    label: 'Selfie · 3:4',
    hint: 'Face centred, well-lit, no sunglasses or hats.',
  },
};

/** File-level validation before crop, returns an error message or null. */
export function validateFile(file: File, spec: MediaSpec): string | null {
  if (!file.type.startsWith('image/')) return 'Pick an image file (JPG or PNG).';
  if (file.size > spec.maxBytes) {
    const mb = (spec.maxBytes / MB).toFixed(0);
    return `File too large. Max ${mb}MB.`;
  }
  return null;
}

/** Post-crop validation: the cropped canvas must meet the minimum dimensions. */
export function validateDimensions(width: number, height: number, spec: MediaSpec): string | null {
  if (width < spec.minWidth || height < spec.minHeight) {
    return `Source image is too small. We need at least ${spec.minWidth}x${spec.minHeight}px after cropping.`;
  }
  return null;
}

/** Read a File as a data URL. */
export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the file'));
    r.readAsDataURL(file);
  });
}

/** Measure an image data URL. */
export function probeDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Could not decode the image'));
    img.src = dataUrl;
  });
}
