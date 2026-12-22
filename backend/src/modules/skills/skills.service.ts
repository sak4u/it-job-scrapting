import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { escapeRegex, toBool } from '../../common/utils/query';
import { Job, JobDocument, Skill, SkillDocument } from '../../schemas';

@Injectable()
export class SkillsService {
  constructor(
    @InjectModel(Skill.name) private readonly skillModel: Model<SkillDocument>,
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
  ) {}

  async list(query: {
    category?: string;
    q?: string;
    technical?: string | boolean;
    limit?: number | string;
    includeZero?: string | boolean;
    sort?: string;
  }) {
    const [catalog, counts, activeTotal, categories] = await Promise.all([
      this.skillModel.find({}, { _id: 0, __v: 0 }).lean(),
      this.jobModel.aggregate<{ _id: string; count: number }>([
        { $match: { status: 'active' } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } },
      ]),
      this.jobModel.countDocuments({ status: 'active' }),
      this.skillModel.distinct('category'),
    ]);
    const countMap = new Map(counts.map((row) => [row._id, row.count]));
    const technical = toBool(query.technical);
    const includeZero = toBool(query.includeZero) === true;
    const pattern = query.q ? new RegExp(escapeRegex(query.q), 'i') : null;

    let items = catalog
      .filter((skill: any) => {
        if (query.category && skill.category !== query.category) return false;
        if (technical !== undefined && Boolean(skill.technical) !== technical) return false;
        if (pattern && !pattern.test(skill.name) && !(skill.aliases || []).some((a: string) => pattern.test(a))) return false;
        const count = countMap.get(skill.slug) || 0;
        if (!includeZero && count === 0) return false;
        return true;
      })
      .map((skill: any) => {
        const count = countMap.get(skill.slug) || 0;
        return {
          ...skill,
          skillId: skill.slug,
          count,
          percentage: activeTotal ? Math.round((count / activeTotal) * 10000) / 10000 : 0,
        };
      });

    if (query.sort === 'name') {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else if (query.sort === 'category') {
      items.sort((a, b) => a.category.localeCompare(b.category) || b.count - a.count);
    } else {
      items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }
    const total = items.length;
    const limit = Number(query.limit);
    if (limit > 0) items = items.slice(0, Math.min(limit, 500));
    return { items, total, catalogTotal: catalog.length, categories: (categories as string[]).sort() };
  }
}
