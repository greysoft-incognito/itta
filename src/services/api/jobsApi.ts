import { httpClient } from './httpClient';
import type { Job, ProgressUpdate } from 'src/types/domain';

export const jobsApi = {
  async createJob(payload: Job) {
    return httpClient.post<Job>('/jobs', payload);
  },
  async fetchJobs() {
    return httpClient.get<Job[]>('/jobs');
  },
  async updateJobStatus(id: string, status: Job['status']) {
    return httpClient.put<Job>(`/jobs/${id}`, { status });
  },
  async requestExtension(id: string, newDate: string) {
    return httpClient.put<Job>(`/jobs/${id}`, { dueDate: newDate });
  },
  async addProgressUpdate(id: string, update: ProgressUpdate) {
    return httpClient.put<Job>(`/jobs/${id}`, { progressUpdates: [update] });
  },
};
