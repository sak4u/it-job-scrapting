import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { escapeRegex, toBool } from '../../common/utils/query';
import { Company, CompanyDocument } from '../../schemas';

@Injectable()
export class CompaniesService {
  constructor(@InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>) {}

  async list(query: {
    page?: number | string;
    limit?: number | string;
    q?: string;
    minJobs?: number | string;
    includeConfidential?: string | boolean;
    sort?: string;
    order?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const filter: Record<string, any> = {};
    if (toBool(query.includeConfidential) !== true) {
      filter.isConfidential = { $ne: true };
    }
    if (Number(query.minJobs) > 0) {
      filter.jobCount = { $gte: Number(query.minJobs) };
    }
    if (query.q) {
      filter.name = new RegExp(escapeRegex(query.q), 'i');
    }
    const sortField = query.sort === 'name' ? 'name' : query.sort === 'latest' ? 'lastSeenAt' : 'jobCount';
    const sortOrder = query.order === 'asc' ? 1 : -1;
    const [items, total] = await Promise.all([
      this.companyModel
        .find(filter, { _id: 0, __v: 0 })
        .sort({ [sortField]: sortOrder, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.companyModel.countDocuments(filter),
    ]);
    return { items, total, page, limit, totalPages: total === 0 ? 0 : Math.ceil(total / limit) };
  }
}
