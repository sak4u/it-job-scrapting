import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthenticationService } from './authentication.service';

describe('AuthenticationService', () => {
  const values: Record<string, string> = {
    adminUsername: 'admin',
    adminPassword: 'strong-password',
    jwtExpiresIn: '12h',
  };
  const jwt = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') } as unknown as JwtService;
  const config = { get: (key: string) => values[key] } as unknown as ConfigService;
  const service = new AuthenticationService(jwt, config);

  it('returns a JWT for valid credentials', async () => {
    const result = await service.login('admin', 'strong-password');
    expect(result).toMatchObject({ accessToken: 'signed.jwt.token', tokenType: 'Bearer', expiresIn: '12h' });
    expect(result.user).toEqual({ username: 'admin', role: 'admin' });
  });

  it('rejects a wrong password', async () => {
    await expect(service.login('admin', 'wrong-password')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a wrong username of a different length', async () => {
    await expect(service.login('root', 'strong-password')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
