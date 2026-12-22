import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import {
  JobFilterInput,
  buildJobFilter,
  parseStartDate,
  parseEndDate,
  toBool,
} from '../../common/utils/query';
import { Job, JobDocument, MarketSnapshot, MarketSnapshotDocument } from '../../schemas';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
    @InjectModel(MarketSnapshot.name) private readonly snapshotModel: Model<MarketSnapshotDocument>,
  ) {}

  private activeFilter(filters: JobFilterInput = {}): Record<string, any> {
    const cleanInput: JobFilterInput = { ...filters, status: undefined };
    const filter = buildJobFilter(cleanInput, { defaultStatus: 'active' });
    filter.status = 'active';
    return filter;
  }

  private percentage(count: number, total: number): number {
    return total ? Math.round((count / total) * 10000) / 10000 : 0;
  }

  async overview(filters: JobFilterInput = {}) {
    const active = this.activeFilter(filters) as FilterQuery<JobDocument>;
    const [
      totalAdvertisements,
      totalCollected,
      duplicateAdvertisements,
      expiredAdvertisements,
      activeAdvertisements,
      syntheticAdvertisements,
      salaryDataCount,
      latest,
      companyKeys,
      occupationIds,
      skills,
      needsReview,
    ] = await Promise.all([
      this.jobModel.countDocuments({ status: { $ne: 'duplicate' } }),
      this.jobModel.countDocuments({}),
      this.jobModel.countDocuments({ status: 'duplicate' }),
      this.jobModel.countDocuments({ status: 'expired' }),
      this.jobModel.countDocuments(active),
      this.jobModel.countDocuments({ ...active, isSynthetic: true }),
      this.jobModel.countDocuments({ ...active, salaryMin: { $ne: null } }),
      this.jobModel.findOne({ status: 'active' }).sort({ collectedAt: -1 }).select({ collectedAt: 1 }).lean(),
      this.jobModel.distinct('companyKey', { ...active, isConfidentialCompany: { $ne: true } }),
      this.jobModel.distinct('occupationId', { ...active, occupationId: { $ne: 'unclassified' } }),
      this.jobModel.distinct('skills', active),
      this.jobModel.countDocuments({ ...active, needsReview: true }),
    ]);

    const realAdvertisements = activeAdvertisements - syntheticAdvertisements;
    return {
      totalAdvertisements,
      totalCollected,
      activeAdvertisements,
      duplicateAdvertisements,
      expiredAdvertisements,
      recruitingCompanies: (companyKeys as string[]).filter(Boolean).length,
      identifiedOccupations: (occupationIds as string[]).filter(Boolean).length,
      distinctSkills: (skills as string[]).filter(Boolean).length,
      syntheticAdvertisements,
      realAdvertisements,
      salaryDataCount,
      salaryCoverage: this.percentage(salaryDataCount, activeAdvertisements),
      needsReview,
      latestCollectedAt: latest?.collectedAt ?? null,
      dataMode:
        syntheticAdvertisements > 0 && realAdvertisements > 0
          ? 'mixed'
          : syntheticAdvertisements > 0
            ? 'demo'
            : 'live',
      definition: 'Counts are deduplicated advertisements, not vacancies or unique positions.',
    };
  }

  async topOccupations(filters: JobFilterInput = {}, limit = 10) {
    const active = this.activeFilter(filters);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 10), 50);
    const [rows, total] = await Promise.all([
      this.jobModel.aggregate([
        { $match: active },
        {
          $group: {
            _id: '$occupationId',
            label: { $first: '$occupationLabel' },
            category: { $first: '$occupationCategory' },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, label: 1 } },
        { $limit: safeLimit },
      ]),
      this.jobModel.countDocuments(active),
    ]);
    return rows.map((row) => ({
      occupationId: row._id,
      label: row.label || row._id,
      category: row.category || null,
      count: row.count,
      percentage: this.percentage(row.count, total),
      identified: row._id !== 'unclassified',
    }));
  }

  async topSkills(
    filters: JobFilterInput & { category?: string; technicalOnly?: string | boolean } = {},
    limit = 10,
  ) {
    const active = this.activeFilter(filters);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 10), 50);
    const technicalOnly = toBool(filters.technicalOnly);
    const pipeline: any[] = [
      { $match: active },
      { $unwind: '$skillMatches' },
      {
        $group: {
          _id: '$skillMatches.slug',
          name: { $first: '$skillMatches.name' },
          category: { $first: '$skillMatches.category' },
          technical: { $first: '$skillMatches.technical' },
          count: { $sum: 1 },
        },
      },
    ];
    if (filters.category) pipeline.push({ $match: { category: filters.category } });
    if (technicalOnly === true) pipeline.push({ $match: { technical: true } });
    pipeline.push({ $sort: { count: -1, name: 1 } }, { $limit: safeLimit });
    const [rows, total] = await Promise.all([
      this.jobModel.aggregate(pipeline),
      this.jobModel.countDocuments(active),
    ]);
    return rows.map((row) => ({
      skillId: row._id,
      name: row.name,
      category: row.category || null,
      technical: row.technical !== false,
      count: row.count,
      percentage: this.percentage(row.count, total),
    }));
  }

  async byGovernorate(filters: JobFilterInput = {}) {
    const active = this.activeFilter(filters);
    const [rows, total] = await Promise.all([
      this.jobModel.aggregate([
        { $match: active },
        { $group: { _id: '$governorate', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      this.jobModel.countDocuments(active),
    ]);
    return rows.map((row) => ({
      governorate: row._id || 'Unknown',
      count: row.count,
      percentage: this.percentage(row.count, total),
    }));
  }

  async experienceLevels(filters: JobFilterInput = {}) {
    const active = this.activeFilter(filters);
    const [rows, total] = await Promise.all([
      this.jobModel.aggregate([
        { $match: active },
        { $group: { _id: '$experienceLevel', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      this.jobModel.countDocuments(active),
    ]);
    return rows.map((row) => ({
      level: row._id || 'unspecified',
      count: row.count,
      percentage: this.percentage(row.count, total),
    }));
  }

  async topCompanies(filters: JobFilterInput = {}, limit = 10) {
    const active = this.activeFilter(filters);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 10), 50);
    const rows = await this.jobModel.aggregate([
      { $match: { ...active, isConfidentialCompany: { $ne: true } } },
      {
        $group: {
          _id: '$companyKey',
          name: { $first: '$companyName' },
          count: { $sum: 1 },
          latestPublishedAt: { $max: '$publishedAt' },
          governorates: { $addToSet: '$governorate' },
          occupations: { $addToSet: '$occupationLabel' },
        },
      },
      { $sort: { count: -1, name: 1 } },
      { $limit: safeLimit },
    ]);
    return rows.map((row) => ({
      companyId: row._id,
      name: row.name,
      count: row.count,
      latestPublishedAt: row.latestPublishedAt || null,
      governorates: (row.governorates || []).filter(Boolean).slice(0, 5),
      occupations: (row.occupations || []).filter(Boolean).slice(0, 5),
    }));
  }

  private monthRange(filters: JobFilterInput, series: { period: string }[]): string[] {
    const startFilter = parseStartDate(filters.dateFrom);
    const endFilter = parseEndDate(filters.dateTo);
    let start: Date;
    let end: Date;
    if (startFilter) {
      start = new Date(Date.UTC(startFilter.getUTCFullYear(), startFilter.getUTCMonth(), 1));
    } else if (series.length) {
      const [year, month] = series[0].period.split('-').map(Number);
      start = new Date(Date.UTC(year, month - 1, 1));
    } else {
      return [];
    }
    if (endFilter) {
      end = new Date(Date.UTC(endFilter.getUTCFullYear(), endFilter.getUTCMonth(), 1));
    } else if (series.length) {
      const [year, month] = series[series.length - 1].period.split('-').map(Number);
      end = new Date(Date.UTC(year, month - 1, 1));
    } else {
      end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
    }
    const periods: string[] = [];
    const cursor = new Date(start.getTime());
    let guard = 0;
    while (cursor <= end && guard < 120) {
      periods.push(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`);
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      guard += 1;
    }
    return periods;
  }

  async trends(
    filters: JobFilterInput & { granularity?: string; includeSkills?: string | boolean } = {},
    granularityInput?: string,
  ) {
    const granularity = (granularityInput || filters.granularity || 'month') === 'week' ? 'week' : 'month';
    const active = this.activeFilter(filters);
    active.publishedAt = { ...(active.publishedAt || {}), $ne: null };
    const dateFormat = granularity === 'week' ? '%G-W%V' : '%Y-%m';

    const rows = await this.jobModel.aggregate([
      { $match: active },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$publishedAt' } },
          jobs: { $sum: 1 },
          companies: { $addToSet: '$companyKey' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    let series: { period: string; jobs: number; companies: number }[] = rows.map((row) => ({
      period: row._id,
      jobs: row.jobs,
      companies: (row.companies || []).filter(Boolean).length,
    }));

    if (granularity === 'month' && series.length) {
      const periods = this.monthRange(filters, series);
      const map = new Map(series.map((item) => [item.period, item]));
      series = periods.map((period) => map.get(period) || { period, jobs: 0, companies: 0 });
    }

    const result: Record<string, any> = { granularity, series };
    if (toBool(filters.includeSkills) === true) {
      const top = await this.topSkills({ ...filters, technicalOnly: true }, 5);
      const skillSeries: { skillId: any; name: any; values: { period: string; count: number }[] }[] = [];
      for (const skill of top) {
        const skillRows = await this.jobModel.aggregate([
          { $match: { ...active, skills: skill.skillId } },
          {
            $group: {
              _id: { $dateToString: { format: dateFormat, date: '$publishedAt' } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]);
        const countMap = new Map(skillRows.map((row) => [row._id, row.count]));
        const values = granularity === 'month'
          ? series.map((item) => ({ period: item.period, count: countMap.get(item.period) || 0 }))
          : skillRows.map((row) => ({ period: row._id, count: row.count }));
        skillSeries.push({ skillId: skill.skillId, name: skill.name, values });
      }
      result.skills = skillSeries;
    }
    return result;
  }

  async salaryStats(filters: JobFilterInput = {}) {
    const active = this.activeFilter(filters);
    const [rows, activeAdvertisements] = await Promise.all([
      this.jobModel.aggregate([
        { $match: { ...active, salaryMin: { $ne: null } } },
        {
          $group: {
            _id: { $ifNull: ['$currency', 'TND'] },
            advertisements: { $sum: 1 },
            values: { $push: { min: '$salaryMin', max: '$salaryMax' } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      this.jobModel.countDocuments(active),
    ]);

    let advertisementsWithSalary = 0;
    const currencies = rows.map((row) => {
      advertisementsWithSalary += row.advertisements;
      const values: number[] = [];
      for (const item of row.values) {
        if (item.min !== null && item.min !== undefined) values.push(Number(item.min));
        if (item.max !== null && item.max !== undefined && item.max !== item.min) values.push(Number(item.max));
      }
      values.sort((a, b) => a - b);
      const mid = Math.floor(values.length / 2);
      const median = values.length === 0 ? null : values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid];
      return {
        currency: row._id || 'TND',
        advertisements: row.advertisements,
        count: values.length,
        valueCount: values.length,
        min: values.length ? Math.round(Math.min(...values) * 100) / 100 : null,
        max: values.length ? Math.round(Math.max(...values) * 100) / 100 : null,
        average: values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100 : null,
        median: median === null ? null : Math.round(median * 100) / 100,
        reliable: row.advertisements >= 5,
      };
    });

    return {
      advertisementsWithSalary,
      activeAdvertisements,
      coverage: this.percentage(advertisementsWithSalary, activeAdvertisements),
      currencies,
      note: 'Missing salary data is excluded, never treated as zero. Monthly normalised values.',
    };
  }

  async latestJobs(filters: JobFilterInput = {}, limit = 8) {
    const active = this.activeFilter(filters);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 8), 50);
    const jobs = await this.jobModel
      .find(active)
      .sort({ collectedAt: -1, publishedAt: -1 })
      .limit(safeLimit)
      .lean();
    return jobs.map((job: Record<string, any>) => ({
      ...job,
      id: String(job._id),
      duplicateOf: job.duplicateOf ? String(job.duplicateOf) : null,
      _id: undefined,
      __v: undefined,
      descriptionPreview: (job.description || '').slice(0, 220),
      description: undefined,
      skillMatches: undefined,
    }));
  }

  async snapshots(limit = 30) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 30), 100);
    const rows = await this.snapshotModel.find({}, { __v: 0 }).sort({ capturedAt: -1 }).limit(safeLimit).lean();
    return rows.map((row: Record<string, any>) => ({ ...row, id: String(row._id), _id: undefined }));
  }

  async dashboard(filters: JobFilterInput = {}) {
    const [overview, occupations, skills, governorates, experience, companies, trend, latest, salary] =
      await Promise.all([
        this.overview(filters),
        this.topOccupations(filters, 10),
        this.topSkills({ ...filters, technicalOnly: true }, 10),
        this.byGovernorate(filters),
        this.experienceLevels(filters),
        this.topCompanies(filters, 8),
        this.trends({ ...filters, granularity: 'month', includeSkills: true }),
        this.latestJobs(filters, 8),
        this.salaryStats(filters),
      ]);
    return { overview, topOccupations: occupations, topSkills: skills, byGovernorate: governorates, experienceLevels: experience, topCompanies: companies, trends: trend, latestJobs: latest, salaryStats: salary, generatedAt: new Date().toISOString() };
  }
}
