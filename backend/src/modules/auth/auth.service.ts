import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { LoginDto, RegisterDto } from './dto';
import { User } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(body: RegisterDto) {
    const existing = await this.usersService.findByEmail(body.email);
    if (existing) throw new ConflictException('Email already exists');
    const hashed = await bcrypt.hash(body.password, 10);
    const user = await this.usersService.create({ ...body, password: hashed });
    return this.signToken(user);
  }

  async login(body: LoginDto) {
    const user = await this.usersService.findByEmail(body.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const match = await bcrypt.compare(body.password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentails');
    return this.signToken(user);
  }

  private async signToken(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    await this.usersService.setRefreshToken(user.id, refreshToken);
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      tokens: { accessToken, refreshToken },
    };
  }

  getTokens(userId: number, email: string, role: string) {
    const payload = { sub: userId, email, role };
    const accessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    return { accessToken, refreshToken };
  }

  async refreshTokens(userId: number, token: string) {
    const user = await this.usersService.findById(userId);
    if (!user || user.refreshToken !== token)
      throw new UnauthorizedException('Invalid refresh token');
    const tokens = this.getTokens(user.id, user.email, user.role);
    await this.usersService.setRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }
  async logout(userId: number) {
    return this.usersService.clearRefreshToken(userId);
  }

  sanitizeUser(user: User) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, refreshToken, ...safe } = user;
    return safe;
  }

  async getProfile(userId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.sanitizeUser(user);
  }
}
