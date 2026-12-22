import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OccupationsService } from './occupations.service';

@ApiTags('Occupations')
@Controller('occupations')
export class OccupationsController {
  constructor(private readonly occupationsService: OccupationsService) {}

  @Get()
  @ApiOperation({ summary: 'List the occupation taxonomy with demand counts' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'sort', required: false, enum: ['count', 'name'] })
  list(@Query() query: Record<string, any>) {
    return this.occupationsService.list(query);
  }
}
