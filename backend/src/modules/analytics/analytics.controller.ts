import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Market overview KPIs (deduplicated advertisements)' })
  overview(@Query() query: Record<string, any>) {
    return this.analyticsService.overview(query);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Aggregated payload used by the dashboard (all real backend data)' })
  dashboard(@Query() query: Record<string, any>) {
    return this.analyticsService.dashboard(query);
  }

  @Get('top-occupations')
  @ApiOperation({ summary: 'Most demanded occupations' })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  topOccupations(@Query() query: Record<string, any>) {
    return this.analyticsService.topOccupations(query, Number(query.limit) || 10);
  }

  @Get('top-skills')
  @ApiOperation({ summary: 'Most demanded skills (technical only by default)' })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'technicalOnly', required: false, description: 'true (default) | false for all skills' })
  topSkills(@Query() query: Record<string, any>) {
    const technicalOnly = query.technicalOnly === undefined ? true : query.technicalOnly;
    return this.analyticsService.topSkills({ ...query, technicalOnly }, Number(query.limit) || 10);
  }

  @Get('by-governorate')
  @ApiOperation({ summary: 'Geographic distribution by Tunisian governorate' })
  byGovernorate(@Query() query: Record<string, any>) {
    return this.analyticsService.byGovernorate(query);
  }

  @Get('experience-levels')
  @ApiOperation({ summary: 'Requested experience level distribution' })
  experienceLevels(@Query() query: Record<string, any>) {
    return this.analyticsService.experienceLevels(query);
  }

  @Get('top-companies')
  @ApiOperation({ summary: 'Most active recruiting companies (confidential employers excluded)' })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  topCompanies(@Query() query: Record<string, any>) {
    return this.analyticsService.topCompanies(query, Number(query.limit) || 10);
  }

  @Get('trends')
  @ApiOperation({ summary: 'Monthly or weekly demand trends, optionally per top skill' })
  @ApiQuery({ name: 'granularity', required: false, enum: ['month', 'week'] })
  @ApiQuery({ name: 'includeSkills', required: false })
  trends(@Query() query: Record<string, any>) {
    return this.analyticsService.trends(query, query.granularity);
  }

  @Get('salary-stats')
  @ApiOperation({ summary: 'Salary statistics where explicit salary data exists' })
  salaryStats(@Query() query: Record<string, any>) {
    return this.analyticsService.salaryStats(query);
  }

  @Get('latest-jobs')
  @ApiOperation({ summary: 'Latest collected active advertisements' })
  latestJobs(@Query() query: Record<string, any>) {
    return this.analyticsService.latestJobs(query, Number(query.limit) || 8);
  }

  @Get('snapshots')
  @ApiOperation({ summary: 'Historical market snapshots' })
  snapshots(@Query() query: Record<string, any>) {
    return this.analyticsService.snapshots(Number(query.limit) || 30);
  }
}
