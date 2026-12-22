import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Source, SourceDocument } from '../../schemas';

export const SOURCE_CATALOG: Record<string, any>[] = [
  {
    id: 'tanitjobs',
    name: 'Tanitjobs',
    baseUrl: 'https://www.tanitjobs.com',
    feedUrl: 'https://www.tanitjobs.com/llms-full.txt',
    robotsUrl: 'https://www.tanitjobs.com/robots.txt',
    termsUrl: 'https://www.tanitjobs.com/',
    type: 'public_feed',
    complianceStatus: 'authorized_public_feed',
    automatedCollectionAllowed: true,
    requiresReview: false,
    lastReviewed: '2026-12-22',
    notes:
      'Publisher offers a public llms-full.txt feed (active offers, 15-minute refresh) and Markdown details. Only feed URLs are read, with a rate limit.',
  },
  {
    id: 'keejob',
    name: 'Keejob',
    baseUrl: 'https://www.keejob.com',
    feedUrl: 'https://www.keejob.com/llms-full.txt',
    robotsUrl: 'https://www.keejob.com/robots.txt',
    termsUrl: 'https://www.keejob.com/',
    type: 'public_feed',
    complianceStatus: 'authorized_public_feed',
    automatedCollectionAllowed: true,
    requiresReview: false,
    lastReviewed: '2026-12-22',
    notes:
      'Publisher offers a public llms-full.txt feed and Markdown detail pages. robots.txt disallows account/application/paginated search URLs, which are never touched.',
  },
  {
    id: 'aneti',
    name: 'ANETI',
    baseUrl: 'https://www.aneti.nat.tn',
    feedUrl: null,
    robotsUrl: 'https://www.aneti.nat.tn/robots.txt',
    termsUrl: 'https://www.aneti.nat.tn/',
    type: 'unavailable',
    complianceStatus: 'unavailable',
    automatedCollectionAllowed: false,
    requiresReview: true,
    lastReviewed: '2026-12-22',
    notes:
      'No reachable public feed/API found (DNS resolution failed for www.aneti.nat.tn). Automated collection disabled; use an authorised CSV/JSON export.',
  },
  {
    id: 'demo-fixture',
    name: 'Synthetic demo fixtures',
    baseUrl: null,
    feedUrl: null,
    robotsUrl: null,
    termsUrl: null,
    type: 'fixture',
    complianceStatus: 'synthetic_demo_data',
    automatedCollectionAllowed: false,
    requiresReview: false,
    lastReviewed: '2026-12-22',
    notes: 'Clearly labelled synthetic advertisements. Not real market data.',
  },
  {
    id: 'csv-import',
    name: 'CSV import',
    baseUrl: null,
    feedUrl: null,
    robotsUrl: null,
    termsUrl: null,
    type: 'file_import',
    complianceStatus: 'authorized_local_import',
    automatedCollectionAllowed: false,
    requiresReview: false,
    lastReviewed: '2026-12-22',
    notes: 'Operator-provided CSV files. The operator must ensure data usage rights.',
  },
  {
    id: 'json-import',
    name: 'JSON import',
    baseUrl: null,
    feedUrl: null,
    robotsUrl: null,
    termsUrl: null,
    type: 'file_import',
    complianceStatus: 'authorized_local_import',
    automatedCollectionAllowed: false,
    requiresReview: false,
    lastReviewed: '2026-12-22',
    notes: 'Operator-provided JSON files. The operator must ensure data usage rights.',
  },
];

@Injectable()
export class SourcesService {
  constructor(@InjectModel(Source.name) private readonly sourceModel: Model<SourceDocument>) {}

  async list() {
    const docs = await this.sourceModel.find({}, { _id: 0, __v: 0 }).lean();
    const byId = new Map(docs.map((doc: any) => [doc.id, doc]));
    return SOURCE_CATALOG.map((definition) => {
      const stored = byId.get(definition.id) || {};
      return {
        ...definition,
        ...stored,
        enabled: stored.enabled ?? false,
        lastRunAt: stored.lastRunAt ?? null,
        lastStatus: stored.lastStatus ?? 'never_run',
        lastError: stored.lastError ?? null,
        jobsCollected: stored.jobsCollected ?? 0,
      };
    });
  }
}
