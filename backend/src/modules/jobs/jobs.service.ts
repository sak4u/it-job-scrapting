import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { buildJobFilter } from '../../common/utils/query';
import { Job, JobDocument } from '../../schemas';
import { QueryJobsDto } from './dto/query-jobs.dto';

@Injectable()
export class JobsService {
  constructor(@InjectModel(Job.name) private readonly jobModel: Model<JobDocument>) {}

  private serialize(job: Record<string, any>, preview = true): Record<string, any> {
    const result: Record<string, any> = {
      ...job,
      id: String(job._id),
      duplicateOf: job.duplicateOf ? String(job.duplicateOf) : null,
    };
    delete result._id;
    delete result.__v;
    if (preview) {
      result.descriptionPreview = (job.description || '').slice(0, 280);
      result.skillNames = (job.skillMatches || []).map((match: any) => match.name);
      delete result.description;
      delete result.skillMatches;
    }
    return result;
  }

  async list(query: QueryJobsDto) {
    const filter = buildJobFilter(query, { defaultStatus: 'active' });
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const sortField = query.sort || 'publishedAt';
    const sortOrder = query.order === 'asc' ? 1 : -1;
    const sort: Record<string, 1 | -1> = { [sortField]: sortOrder, _id: 1 };

    const [jobs, total] = await Promise.all([
      this.jobModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      this.jobModel.countDocuments(filter),
    ]);

    return {
      items: jobs.map((job) => this.serialize(job)),
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    };
  }

  async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid job id');
    }
    const job = await this.jobModel.findById(id).lean();
    if (!job) {
      throw new NotFoundException('Job not found');
    }
    return this.serialize(job, false);
  }
}
