import { useQuery } from '@tanstack/react-query';
import { endpoints, type QueryParams } from '../api/client';

const common = { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false };

export const useHealth = () =>
  useQuery({ queryKey: ['health'], queryFn: endpoints.health, staleTime: 30_000, retry: 0, refetchInterval: 60_000 });

export const useOverview = (params?: QueryParams) =>
  useQuery({ queryKey: ['overview', params], queryFn: () => endpoints.overview(params), ...common });

export const useDashboard = (params?: QueryParams) =>
  useQuery({ queryKey: ['dashboard', params], queryFn: () => endpoints.dashboard(params), ...common });

export const useJobs = (params?: QueryParams) =>
  useQuery({ queryKey: ['jobs', params], queryFn: () => endpoints.jobs(params), ...common, placeholderData: (previous) => previous });

export const useJob = (id?: string) =>
  useQuery({ queryKey: ['job', id], queryFn: () => endpoints.job(id as string), enabled: Boolean(id), ...common });

export const useCompanies = (params?: QueryParams) =>
  useQuery({ queryKey: ['companies', params], queryFn: () => endpoints.companies(params), ...common, placeholderData: (previous) => previous });

export const useSkills = (params?: QueryParams) =>
  useQuery({ queryKey: ['skills', params], queryFn: () => endpoints.skills(params), ...common, placeholderData: (previous) => previous });

export const useOccupations = (params?: QueryParams) =>
  useQuery({ queryKey: ['occupations', params], queryFn: () => endpoints.occupations(params), ...common });

export const useSources = () =>
  useQuery({ queryKey: ['sources'], queryFn: endpoints.sources, ...common });

export const useTrends = (params?: QueryParams) =>
  useQuery({ queryKey: ['trends', params], queryFn: () => endpoints.trends(params), ...common });

export const useGovernorates = (params?: QueryParams) =>
  useQuery({ queryKey: ['governorates', params], queryFn: () => endpoints.byGovernorate(params), ...common });

export const useSalaryStats = (params?: QueryParams) =>
  useQuery({ queryKey: ['salary-stats', params], queryFn: () => endpoints.salaryStats(params), ...common });

export const useSnapshots = (limit = 30) =>
  useQuery({ queryKey: ['snapshots', limit], queryFn: () => endpoints.snapshots(limit), ...common });
