import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';

@ApiTags('Companies')
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @ApiOperation({ summary: 'List recruiting companies with their active advertisement counts' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'minJobs', required: false })
  @ApiQuery({ name: 'includeConfidential', required: false })
  @ApiQuery({ name: 'sort', required: false, enum: ['jobCount', 'name', 'latest'] })
  list(@Query() query: Record<string, any>) {
    return this.companiesService.list(query);
  }
}
