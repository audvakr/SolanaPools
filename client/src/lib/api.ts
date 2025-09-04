import { apiRequest } from './queryClient';

export const api = {
  tokens: {
    list: async (params?: { riskLevel?: string; timeFilter?: string; search?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.riskLevel) searchParams.set('riskLevel', params.riskLevel);
      if (params?.timeFilter) searchParams.set('timeFilter', params.timeFilter);
      if (params?.search) searchParams.set('search', params.search);
      
      const query = searchParams.toString();
      const url = `/api/tokens${query ? `?${query}` : ''}`;
      const response = await apiRequest('GET', url);
      return response.json();
    },
    
    get: async (address: string) => {
      const response = await apiRequest('GET', `/api/tokens/${address}`);
      return response.json();
    },
    
    create: async (token: any) => {
      const response = await apiRequest('POST', '/api/tokens', token);
      return response.json();
    },
    
    update: async (address: string, updates: any) => {
      const response = await apiRequest('PUT', `/api/tokens/${address}`, updates);
      return response.json();
    },
    
    delete: async (address: string) => {
      const response = await apiRequest('DELETE', `/api/tokens/${address}`);
      return response.json();
    },
  },
  
  metrics: {
    get: async () => {
      const response = await apiRequest('GET', '/api/metrics');
      return response.json();
    },
  },
  
  systemStatus: {
    get: async () => {
      const response = await apiRequest('GET', '/api/system-status');
      return response.json();
    },
  },
  
  refresh: async () => {
    const response = await apiRequest('POST', '/api/refresh');
    return response.json();
  },
};
