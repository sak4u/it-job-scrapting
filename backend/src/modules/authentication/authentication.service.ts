import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { timingSafeEqual } from 'crypto';

const safeEqual = (a: string, b: string): boolean => {
  const left = Buffer.from(a || '');
  const right = Buffer.from(b || '');
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
};

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(username: string, password: string) {
    const expectedUsername = this.config.get<string>('adminUsername') || '';
    const expectedPassword = this.config.get<string>('adminPassword') || '';
    if (!safeEqual(username, expectedUsername) || !safeEqual(password, expectedPassword)) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload = { sub: 'admin', username, role: 'admin' };
    const accessToken = await this.jwtService.signAsync(payload);
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('jwtExpiresIn'),
      user: { username, role: 'admin' },
    };
  }
}
