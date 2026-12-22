import { Controller, Get, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Connection } from 'mongoose';
import { InjectConnection } from '@nestjs/mongoose';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Service, MongoDB and data-engine health' })
  async check(@Res({ passthrough: true }) res: Response) {
    const mongoReady = this.connection.readyState === 1;
    let dataEngine: Record<string, any> = { reachable: false };
    try {
      const url = `${this.config.get<string>('dataEngineUrl')}/health`;
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      const payload = await response.json().catch(() => ({}));
      dataEngine = { reachable: response.ok, status: payload?.status ?? 'unknown' };
    } catch {
      dataEngine = { reachable: false, status: 'unreachable' };
    }
    const status = mongoReady ? 'ok' : 'degraded';
    res.status(mongoReady ? 200 : 503);
    return {
      status,
      service: 'jmit-backend',
      version: '1.0.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      services: {
        mongodb: { ready: mongoReady, state: this.connection.readyState },
        dataEngine,
      },
    };
  }
}
