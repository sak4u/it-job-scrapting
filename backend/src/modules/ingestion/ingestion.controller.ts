import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiHeader,
  ApiOperation,
  ApiQuery,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { RunIngestionDto } from './dto/run-ingestion.dto';
import { IngestionService } from './ingestion.service';

@ApiTags('Ingestion')
@ApiSecurity('x-api-key')
@UseGuards(ApiKeyGuard)
@Controller('ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post('run')
  @HttpCode(200)
  @ApiOperation({ summary: 'Run authorised source connectors (protected by X-API-Key)' })
  @ApiHeader({ name: 'x-api-key', required: true })
  run(@Body() dto: RunIngestionDto) {
    return this.ingestionService.run(dto);
  }

  @Post('import')
  @HttpCode(200)
  @ApiOperation({ summary: 'Import a CSV or JSON file of job advertisements (protected by X-API-Key)' })
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        source: { type: 'string', example: 'csv-import' },
        isSynthetic: { type: 'boolean' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  importFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('source') source?: string,
    @Body('isSynthetic') isSynthetic?: string,
  ) {
    const flag = isSynthetic === undefined || isSynthetic === '' ? undefined : ['true', '1', 'yes'].includes(String(isSynthetic).toLowerCase());
    return this.ingestionService.importFile(file, source || 'csv-import', flag);
  }

  @Get('logs')
  @ApiOperation({ summary: 'Recent ingestion run logs (protected by X-API-Key)' })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  logs(@Query('limit') limit?: string) {
    return this.ingestionService.logs(Number(limit) || 20);
  }
}
