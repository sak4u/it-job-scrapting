import { AnalyticsService } from './analytics.service';

const modelMock = () => ({
  aggregate: jest.fn().mockResolvedValue([]),
  countDocuments: jest.fn().mockResolvedValue(10),
  distinct: jest.fn().mockResolvedValue([]),
  findOne: jest.fn(),
  find: jest.fn(),
});

describe('AnalyticsService', () => {
  it('derives the dashboard mode from synthetic and real advertisement counts', async () => {
    const jobModel = modelMock();
    const snapshotModel = modelMock();
    jobModel.countDocuments.mockImplementation((filter: Record<string, any>) => {
      if (filter.status === 'duplicate') return Promise.resolve(2);
      if (filter.status === 'expired') return Promise.resolve(1);
      if (Object.keys(filter).length === 0) return Promise.resolve(10);
      if (filter.status && filter.status.$ne === 'duplicate') return Promise.resolve(8);
      if (filter.isSynthetic === true) return Promise.resolve(5);
      return Promise.resolve(0);
    });
    jobModel.findOne.mockReturnValue({ sort: () => ({ select: () => ({ lean: () => Promise.resolve({ collectedAt: new Date('2026-12-01T00:00:00Z') }) }) }) });
    const service = new AnalyticsService(jobModel as any, snapshotModel as any);
    const result = await service.overview();
    expect(result.totalAdvertisements).toBe(8);
    expect(result.totalCollected).toBe(10);
    expect(result.duplicateAdvertisements).toBe(2);
    expect(result.expiredAdvertisements).toBe(1);
    expect(['demo', 'mixed', 'live']).toContain(result.dataMode);
    expect(result.definition).toContain('deduplicated advertisements');
  });

  it('computes top occupations with safe percentages', async () => {
    const jobModel = modelMock();
    const snapshotModel = modelMock();
    jobModel.aggregate.mockResolvedValue([
      { _id: 'backend-developer', label: 'Backend Developer', category: 'Software Engineering', count: 3 },
      { _id: 'unclassified', label: 'Unclassified', category: 'Unclassified', count: 1 },
    ]);
    jobModel.countDocuments.mockResolvedValue(4);
    const service = new AnalyticsService(jobModel as any, snapshotModel as any);
    const result = await service.topOccupations({}, 5);
    expect(result[0]).toMatchObject({ occupationId: 'backend-developer', count: 3, percentage: 0.75, identified: true });
    expect(result[1]).toMatchObject({ occupationId: 'unclassified', identified: false });
  });

  it('forces technical skills for trend skill series', async () => {
    const jobModel = modelMock();
    const snapshotModel = modelMock();
    jobModel.aggregate.mockResolvedValue([{ _id: '2026-12', jobs: 4, companies: ['acme', 'acme', 'beta'] }]);
    const service = new AnalyticsService(jobModel as any, snapshotModel as any);
    const topSkillsSpy = jest.spyOn(service, 'topSkills').mockResolvedValue([]);
    await service.trends({ includeSkills: true }, 'month');
    expect(topSkillsSpy).toHaveBeenCalledWith(expect.objectContaining({ technicalOnly: true }), 5);
  });
});
