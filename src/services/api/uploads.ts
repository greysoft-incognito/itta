// Image uploads go through the AXIOS Alova instance (FormData/multipart) — the
// fetch adapter does not serialize file uploads. The backend stores the file and
// returns its URL; callers keep the URL string, never the image bytes/data-URL.
import { alova as alovaAxios } from '@/services/axios';
import type { ApiResponse } from '@/services/alova';

export interface UploadedImage {
  id: string;
  url: string;
}

export const uploadsApi = {
  /** Upload one image file → returns the stored Media (with its `url`). */
  image: (file: File) => {
    const form = new FormData();
    form.append('file', file);

    return alovaAxios.Post<UploadedImage, ApiResponse<UploadedImage>>('/me/uploads', form, {
      transform: (res) => res.data,
    });
  },
};
