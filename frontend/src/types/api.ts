export type DataMode = 'demo' | 'mixed' | 'live';

export interface Overview {
  totalAdvertisements: number;
  totalCollected: number;
  activeAdvertisements: number;
  duplicateAdvertisements: number;
  expiredAdvertisements: number;
  recruitingCompanies: number;
  identifiedOccupations: number;
  distinctSkills: number;
  syntheticAdvertisements: number;
  realAdvertisements: number;
  salaryDataCount: number;
  salaryCoverage: number;
  needsReview: number;
  latestCollectedAt: string | null;
  dataMode: DataMode;
  definition: string;
}

export interface OccupationDemand {
  occupationId: string;
  label: string;
  category: string | null;
  count: number;
  percentage: number;
  identified: boolean;
}

export interface SkillDemand {
  skillId: string;
  name: string;
  category: string | null;
  technical: boolean;
  count: number;
  percentage: number;
}

export interface GovernorateCount {
  governorate: string;
  count: number;
  percentage: number;
}

export interface ExperienceLevelCount {
  level: string;
  count: number;
  percentage: number;
}

export interface TopCompany {
  companyId: string;
  name: string;
  count: number;
  percentage: number;
  governorates: string[];
  occupations: string[];
}

export interface TrendPoint {
  period: string;
  jobs: number;
  companies: number;
}

export interface TrendSkill {
  skillId: string;
  name: string;
  values: { period: string; count: number }[];
}

export interface TrendsResponse {
  granularity: 'month' | 'week';
  series: TrendPoint[];
  skills?: TrendSkill[];
}

export interface SalaryCurrency {
  currency: string;
  advertisements: number;
  count: number;
  valueCount: number;
  min: number;
  max: number;
  average: number;
  median: number;
  reliable: boolean;
}

export interface SalaryStats {
  advertisementsWithSalary: number;
  activeAdvertisements: number;
  coverage: number;
  currencies: SalaryCurrency[];
  note: string;
}

export interface MarketSnapshot {
  _id?: string;
  id?: string;
  capturedAt: string;
  source?: string | null;
  runId?: string | null;
  totalAdvertisements?: number;
  activeAdvertisements?: number;
  recruitingCompanies?: number;
  identifiedOccupations?: number;
  distinctSkills?: number;
  syntheticAdvertisements?: number;
  [key: string]: unknown;
}

export interface SkillMatch {
  slug: string;
  name: string;
  category?: string;
  technical?: boolean;
  occurrences?: number;
  matchedAliases?: string[];
}

export interface OccupationCandidate {
  slug: string;
  name: string;
  score?: number;
  matchedAlias?: string;
}

export interface Job {
  id: string;
  source: string;
  externalId: string;
  url?: string | null;
  canonicalUrl?: string | null;
  sourceCanonicalUrl?: string | null;
  originalTitle: string;
  normalizedTitle: string;
  occupationId: string;
  occupationLabel?: string;
  occupationCategory?: string;
  occupationConfidence?: number;
  occupationCandidates?: OccupationCandidate[];
  needsReview?: boolean;
  companyId?: string;
  companyName: string;
  companyKey?: string;
  isConfidentialCompany?: boolean;
  governorate: string;
  city?: string;
  isRemote?: boolean;
  description?: string;
  descriptionPreview?: string;
  skills: string[];
  skillNames?: string[];
  skillMatches?: SkillMatch[];
  experienceLevel: string;
  contractType: string;
  contractTypes?: string[];
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
  salaryPeriod?: string | null;
  salarySourceText?: string | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  collectedAt?: string;
  updatedAt?: string;
  status: string;
  duplicateOf?: string | null;
  duplicateReason?: string | null;
  isSynthetic?: boolean;
  workMode?: string | null;
  taxonomyVersion?: string;
}

export interface JobsResponse {
  items: Job[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Company {
  key: string;
  slug: string;
  name: string;
  normalizedName?: string;
  isConfidential?: boolean;
  jobCount: number;
  governorates: string[];
  occupations: string[];
  lastPublishedAt?: string | null;
  lastSeenAt?: string | null;
}

export interface CompaniesResponse {
  items: Company[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Skill {
  slug: string;
  name: string;
  category: string;
  aliases: string[];
  technical: boolean;
  skillId: string;
  count: number;
  percentage: number;
}

export interface SkillsResponse {
  items: Skill[];
  total: number;
  catalogTotal: number;
  categories: string[];
}

export interface Occupation {
  slug: string;
  name: string;
  category: string;
  aliases: string[];
  priorityTerms?: string[];
  occupationId: string;
  count: number;
  percentage: number;
}

export interface OccupationsResponse {
  items: Occupation[];
  total: number;
  categories: string[];
  unclassified: { count: number; percentage: number };
}

export interface SourceInfo {
  id: string;
  name: string;
  baseUrl?: string | null;
  feedUrl?: string | null;
  robotsUrl?: string | null;
  termsUrl?: string | null;
  type?: string;
  complianceStatus?: string;
  automatedCollectionAllowed?: boolean;
  requiresReview?: boolean;
  lastReviewed?: string;
  notes?: string;
  enabled?: boolean;
  lastRunAt?: string | null;
  lastStatus?: string;
  lastError?: string | null;
  jobsCollected?: number;
}

export interface IngestionStats {
  fetched: number;
  inserted: number;
  updated: number;
  duplicates: number;
  rejected: number;
  needsReview: number;
  expired: number;
  companies?: number;
}

export interface ConnectorResult {
  source: string;
  fetched: number;
  skipped?: number;
  errors: string[];
  stats?: IngestionStats;
  mode?: string;
  status?: string;
  runId?: string;
}

export interface IngestionResult {
  runId?: string;
  status: string;
  source?: string;
  stats?: IngestionStats;
  errors?: string[];
  snapshotCaptured?: boolean;
  connector?: { source: string; fetched: number; errors: string[]; details_fetched?: number; stats?: IngestionStats };
  results?: ConnectorResult[];
}

export interface IngestionLog {
  runId: string;
  source: string;
  mode: string;
  status: string;
  startedAt: string;
  finishedAt?: string | null;
  stats?: IngestionStats;
  errors?: string[];
  createdAt?: string;
}

export interface DashboardResponse {
  overview: Overview;
  topOccupations: OccupationDemand[];
  topSkills: SkillDemand[];
  byGovernorate: GovernorateCount[];
  experienceLevels: ExperienceLevelCount[];
  topCompanies: TopCompany[];
  trends: TrendsResponse;
  salaryStats: SalaryStats;
  latestJobs: Job[];
  snapshots: MarketSnapshot[];
  generatedAt?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  services: {
    mongodb: { ready: boolean; state: number };
    dataEngine: { reachable: boolean; status?: string };
  };
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: string;
  user: { username: string; role: string };
}
