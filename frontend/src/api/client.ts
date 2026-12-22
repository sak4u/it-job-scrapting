import axios, { AxiosError } from 'axios';
import type {
  CompaniesResponse,
  Company,
  DashboardResponse,
  GovernorateCount,
  HealthResponse,
  IngestionLog,
  IngestionResult,
  Job,
  JobsResponse,
  LoginResponse,
  MarketSnapshot,
  OccupationsResponse,
  Overview,
  SalaryStats,
  SkillsResponse,
  SourceInfo,
  TrendsResponse,
} from '../types/api';
import { buildParams, type ParamValue } from '../utils/params';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45_000,
  headers: { Accept: 'application/json' },
});

export type QueryParams = Record<string, ParamValue>;

const get = async <T>(url: string, params?: QueryParams): Promise<T> => {
  const response = await api.get<T>(url, { params: params ? buildParams(params) : undefined });
  return response.data;
};

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string | string[]; error?: string }>;
    const message = axiosError.response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string' && message) return message;
    if (axiosError.code === 'ECONNABORTED') return 'The request timed out. Is the backend running?';
    if (!axiosError.response) {
      return 'Cannot reach the JMIT API. Check that the backend is running and VITE_API_BASE_URL is correct.';
    }
    return axiosError.response?.data?.error || `Request failed with HTTP ${axiosError.response.status}`;
  }
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
};

export const endpoints = {
  health: () => get<HealthResponse>('/health'),
  overview: (params?: QueryParams) => get<Overview>('/analytics/overview', params),
  dashboard: (params?: QueryParams) => get<DashboardResponse>('/analytics/dashboard', params),
  trends: (params?: QueryParams) => get<TrendsResponse>('/analytics/trends', params),
  salaryStats: (params?: QueryParams) => get<SalaryStats>('/analytics/salary-stats', params),
  byGovernorate: (params?: QueryParams) => get<GovernorateCount[]>('/analytics/by-governorate', params),
  snapshots: (limit = 30) => get<MarketSnapshot[]>('/analytics/snapshots', { limit }),
  jobs: (params?: QueryParams) => get<JobsResponse>('/jobs', params),
  job: (id: string) => get<Job>(`/jobs/${encodeURIComponent(id)}`),
  companies: (params?: QueryParams) => get<CompaniesResponse>('/companies', params),
  skills: (params?: QueryParams) => get<SkillsResponse>('/skills', params),
  occupations: (params?: QueryParams) => get<OccupationsResponse>('/occupations', params),
  sources: () => get<SourceInfo[]>('/sources'),
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', { username, password });
    return response.data;
  },
  ingestionLogs: (apiKey: string, limit = 20): Promise<IngestionLog[]> => {
    return api
      .get<IngestionLog[]>('/ingestion/logs', { params: { limit }, headers: { 'x-api-key': apiKey } })
      .then((response) => response.data);
  },
  runIngestion: (
    apiKey: string,
    payload: { source?: string; limit?: number },
  ): Promise<IngestionResult> => {
    return api
      .post<IngestionResult>('/ingestion/run', payload, {
        headers: { 'x-api-key': apiKey },
        timeout: 600_000,
      })
      .then((response) => response.data);
  },
  importJobs: (apiKey: string, form: FormData): Promise<IngestionResult> => {
    return api
      .post<IngestionResult>('/ingestion/import', form, {
        headers: { 'x-api-key': apiKey, 'Content-Type': 'multipart/form-data' },
        timeout: 300_000,
      })
      .then((response) => response.data);
  },
};

export type { Company };
