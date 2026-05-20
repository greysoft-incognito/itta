import { alova, type ApiResponse } from 'src/services/alova';
import type { SewRequest } from 'src/types/domain';

export interface RequestsQuery {
  status?: SewRequest['status'];
  excludeStatus?: SewRequest['status'];
  limit?: number;
}

export function buildRequestsQueryString(query?: RequestsQuery) {
  const params = new URLSearchParams();

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

export const requestsApi = {
  createRequest(payload: SewRequest) {
    return alova.Post<SewRequest, ApiResponse<SewRequest>>('/requests', payload, {
      transform: (response) => response.data,
    });
  },
  fetchRequests(query?: RequestsQuery) {
    return alova.Get<SewRequest[], ApiResponse<SewRequest[]>>(`/requests${buildRequestsQueryString(query)}`, {
      transform: (response) => response.data,
    });
  },
  fetchRequestDetail(id: string) {
    return alova.Get<SewRequest, ApiResponse<SewRequest>>(`/requests/${id}`, {
      transform: (response) => response.data,
    });
  },
};
