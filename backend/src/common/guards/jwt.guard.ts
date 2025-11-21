import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

type RequestWithUser = Request & { user?: any };

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const auth = req.headers['authorization'];
    if (!auth) throw new UnauthorizedException('No token');
    const [, token] = auth.split(' ');
    try {
      const payload: { sub: number; email: string; role: string } =
        await this.jwtService.verify(token, {
          secret: process.env.JWT_SECRET,
        });
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid Token');
    }
  }
}
