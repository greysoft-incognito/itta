import { alova, type ApiResponse } from 'src/services/alova';
import type { Job, ProgressUpdate } from 'src/types/domain';

export interface JobsQuery {
  status?: Job['status'];
  excludeStatus?: Job['status'];
  seweeId?: string;
  fashioneerId?: string;
  limit?: number;
}

export function buildJobsQueryString (query?: JobsQuery) {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const jobsApi = {
  createJob (payload: Job) {
    return alova.Post('/jobs', payload, {
      transform: (e: ApiResponse<Job>) => e.data,
    });
  },
  fetchJob (id: string) {
    return alova.Get(`/jobs/${id}`, {
      transform: (e: ApiResponse<Job>) => e.data,
    });
  },
  fetchJobs (query?: JobsQuery) {
    return alova.Get(`/jobs${buildJobsQueryString(query)}`, {
      transform: (e: ApiResponse<Job[]>) => e.data,
    });
  },
  updateJobStatus (id: string, status: Job['status']) {
    return alova.Put(`/jobs/${id}`, { status }, {
      transform: (e: ApiResponse<Job>) => e.data,
    });
  },
  requestExtension (id: string, newDate: string) {
    return alova.Put(`/jobs/${id}`, { dueDate: newDate }, {
      transform: (e: ApiResponse<Job>) => e.data,
    });
  },
  addProgressUpdate (id: string, update: ProgressUpdate) {
    return alova.Put(`/jobs/${id}`, { progressUpdates: [update] }, {
      transform: (e: ApiResponse<Job>) => e.data,
    });
  },
};
