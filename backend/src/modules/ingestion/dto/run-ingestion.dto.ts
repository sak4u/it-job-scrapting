import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class RunIngestionDto {
  @ApiPropertyOptional({ description: 'Run a single source, e.g. tanitjobs or keejob' })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiPropertyOptional({ type: [String], description: 'Run several sources' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sources?: string[];

  @ApiPropertyOptional({ description: 'Maximum number of detail pages fetched per source (capped by COLLECTOR_MAX_DETAILS_PER_RUN)', minimum: 0, maximum: 500 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(500)
  limit?: number;
}
