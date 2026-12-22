import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { escapeRegex } from '../../common/utils/query';
import { Job, JobDocument, Occupation, OccupationDocument } from '../../schemas';

@Injectable()
export class OccupationsService {
  constructor(
    @InjectModel(Occupation.name) private readonly occupationModel: Model<OccupationDocument>,
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
  ) {}

  async list(query: { category?: string; q?: string; sort?: string }) {
    const [catalog, rows, activeTotal, unclassified] = await Promise.all([
      this.occupationModel.find({}, { _id: 0, __v: 0 }).lean(),
      this.jobModel.aggregate<{ _id: string; count: number }>([
        { $match: { status: 'active' } },
        { $group: { _id: '$occupationId', count: { $sum: 1 } } },
      ]),
      this.jobModel.countDocuments({ status: 'active' }),
      this.jobModel.countDocuments({ status: 'active', occupationId: 'unclassified' }),
    ]);
    const countMap = new Map(rows.map((row) => [row._id, row.count]));
    const pattern = query.q ? new RegExp(escapeRegex(query.q), 'i') : null;
    let items = catalog
      .filter((occupation: any) => {
        if (query.category && occupation.category !== query.category) return false;
        if (pattern && !pattern.test(occupation.name) && !pattern.test(occupation.slug)) return false;
        return true;
      })
      .map((occupation: any) => {
        const count = countMap.get(occupation.slug) || 0;
        return {
          ...occupation,
          occupationId: occupation.slug,
          count,
          percentage: activeTotal ? Math.round((count / activeTotal) * 10000) / 10000 : 0,
        };
      });
    if (query.sort === 'name') {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }
    return {
      items,
      total: items.length,
      categories: Array.from(new Set(catalog.map((o: any) => o.category).filter(Boolean))).sort(),
      unclassified: {
        count: unclassified,
        percentage: activeTotal ? Math.round((unclassified / activeTotal) * 10000) / 10000 : 0,
      },
    };
  }
}
