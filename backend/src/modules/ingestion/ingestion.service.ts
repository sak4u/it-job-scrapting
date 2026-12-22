import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RunIngestionDto } from './dto/run-ingestion.dto';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(private readonly config: ConfigService) {}

  private async request<T>(path: string, init: RequestInit = {}, timeoutMs = 180_000): Promise<T> {
    const baseUrl = this.config.get<string>('dataEngineUrl');
    const apiKey = this.config.get<string>('dataEngineApiKey');
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: {
          ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
          'x-api-key': apiKey || '',
          ...(init.headers || {}),
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      this.logger.error(`Data engine unreachable (${path}): ${String(error)}`);
      throw new ServiceUnavailableException(
        'Data engine is unreachable. Start the data-engine service (python -m uvicorn app.api:app or Docker Compose).',
      );
    }
    const text = await response.text();
    let payload: any = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { detail: text };
    }
    if (!response.ok) {
      const detail = payload?.detail || payload?.message || `Data engine returned HTTP ${response.status}`;
      throw new BadGatewayException(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    return payload as T;
  }

  run(dto: RunIngestionDto) {
    return this.request('/ingestion/run', { method: 'POST', body: JSON.stringify(dto) }, 600_000);
  }

  importFile(file: Express.Multer.File, source = 'csv-import', isSynthetic?: boolean) {
    if (!file) {
      throw new BadGatewayException('Missing file');
    }
    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype || 'application/octet-stream' });
    form.append('file', blob, file.originalname || 'upload.csv');
    form.append('source', source || 'csv-import');
    if (isSynthetic !== undefined) form.append('is_synthetic', String(isSynthetic));
    return this.request('/ingestion/import', { method: 'POST', body: form }, 180_000);
  }

  logs(limit = 20) {
    return this.request(`/ingestion/logs?limit=${Math.min(Math.max(limit, 1), 100)}`, { method: 'GET' }, 15_000);
  }
}
