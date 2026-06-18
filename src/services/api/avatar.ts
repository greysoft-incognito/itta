// Avatar upload — dedicated endpoint (also sets the profile's avatarMediaId).
// Uses the AXIOS instance because it submits a multipart file.
import { alova as alovaAxios } from '@/services/axios';
import type { ApiResponse } from '@/services/alova';

export interface AvatarMedia {
  id: string;
  url: string;
}

export const avatarApi = {
  /** Upload a new avatar image → returns the stored Media (with its `url`). */
  upload: (file: File) => {
    const form = new FormData();
    form.append('avatar', file);

    return alovaAxios.Post<AvatarMedia, ApiResponse<AvatarMedia>>('/me/avatar', form, {
      transform: (res) => res.data,
    });
  },
};
