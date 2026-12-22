import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { QueryJobsDto } from './dto/query-jobs.dto';
import { JobsService } from './jobs.service';

@ApiTags('Jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @ApiOperation({ summary: 'List job advertisements with pagination, filters, search and sorting' })
  @ApiResponse({ status: 200, description: 'Paginated list of deduplicated job advertisements' })
  list(@Query() query: QueryJobsDto) {
    return this.jobsService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single job advertisement by id' })
  @ApiParam({ name: 'id', description: 'MongoDB ObjectId' })
  @ApiResponse({ status: 404, description: 'Job not found' })
  findOne(@Param('id') id: string) {
    return this.jobsService.findById(id);
  }
}
