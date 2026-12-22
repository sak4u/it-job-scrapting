import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class QueryJobsDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @ApiPropertyOptional({ description: 'Full-text style search on title, company and description' }) @IsOptional() @IsString() q?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() source?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() governorate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() occupationId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() experienceLevel?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contractType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() company?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() companyId?: string;
  @ApiPropertyOptional({ description: 'Skill slug, e.g. react' }) @IsOptional() @IsString() skill?: string;
  @ApiPropertyOptional({ enum: ['active', 'expired', 'duplicate', 'all'], default: 'active' }) @IsOptional() @IsString() status?: string;
  @ApiPropertyOptional({ description: 'ISO date (YYYY-MM-DD)' }) @IsOptional() @IsString() dateFrom?: string;
  @ApiPropertyOptional({ description: 'ISO date (YYYY-MM-DD)' }) @IsOptional() @IsString() dateTo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() isSynthetic?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsString() includeSynthetic?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() needsReview?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() isRemote?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() salaryMin?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsNumber() salaryMax?: number;
  @ApiPropertyOptional({ enum: ['publishedAt', 'collectedAt', 'salaryMin', 'originalTitle', 'companyName', 'occupationConfidence'], default: 'publishedAt' })
  @IsOptional()
  @IsIn(['publishedAt', 'collectedAt', 'salaryMin', 'originalTitle', 'companyName', 'occupationConfidence'])
  sort?: string;
  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' }) @IsOptional() @IsIn(['asc', 'desc']) order?: 'asc' | 'desc';
}
