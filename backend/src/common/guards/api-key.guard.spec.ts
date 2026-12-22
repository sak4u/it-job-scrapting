import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiKeyGuard } from './api-key.guard';

const contextFor = (headers: Record<string, string>): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ headers, header: (name: string) => headers[name.toLowerCase()] }),
    }),
  }) as unknown as ExecutionContext;

describe('ApiKeyGuard', () => {
  const config = { get: jest.fn(() => 'secret-key') } as unknown as ConfigService;
  const guard = new ApiKeyGuard(config);

  it('rejects missing API key headers', () => {
    expect(() => guard.canActivate(contextFor({}))).toThrow(UnauthorizedException);
  });

  it('rejects incorrect API keys', () => {
    expect(() => guard.canActivate(contextFor({ 'x-api-key': 'wrong' }))).toThrow(UnauthorizedException);
  });

  it('accepts the configured API key', () => {
    expect(guard.canActivate(contextFor({ 'x-api-key': 'secret-key' }))).toBe(true);
  });
});
