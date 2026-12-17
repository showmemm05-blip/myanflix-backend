import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { createHash } from 'node:crypto';
import { map } from 'rxjs';
import { parseCorsOrigins } from '../config/cors.config';

// The browser keeps only a public session selector. A separate cookie per
// origin and login prevents late refresh responses replacing a new login.
@Injectable()
export class BrowserSessionInterceptor implements NestInterceptor {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const http = context.switchToHttp();
    const req =
      http.getRequest<Request<object, unknown, { refreshToken?: string }>>();
    const res = http.getResponse<Response>();
    if (req.get('x-myanflix-session') !== 'cookie') return next.handle();
    const origin = req.get('origin');
    const allowed = parseCorsOrigins(this.config.get<string>('CORS_ORIGINS'));
    if (!origin || !allowed?.includes(origin.toLowerCase()))
      throw new ForbiddenException('Untrusted browser origin');
    const secure = origin.startsWith('https://');
    if (!secure && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      throw new ForbiddenException('HTTPS required');
    }
    const prefix =
      'mf_' +
      createHash('sha256').update(origin).digest('hex').slice(0, 16) +
      '_';
    const options = {
      httpOnly: true,
      sameSite: 'strict' as const,
      secure,
      path: '/api/auth',
    };
    res.setHeader('Cache-Control', 'no-store');
    const operation = context.getHandler().name;
    if (operation === 'refresh' || operation === 'logout') {
      const selector: unknown = req.body?.refreshToken;
      if (
        typeof selector !== 'string' ||
        !/^cookie\.[a-f0-9-]{36}$/.test(selector)
      )
        throw new UnauthorizedException('Missing browser session');
      const name = prefix + selector.slice(7);
      const raw = req.headers.cookie
        ?.split(';')
        .map((p) => p.trim())
        .find((p) => p.startsWith(name + '='))
        ?.slice(name.length + 1);
      if (
        !raw ||
        this.jwt.decode<{ fid?: string }>(raw)?.fid !== selector.slice(7)
      )
        throw new UnauthorizedException('Missing browser session');
      req.body.refreshToken = raw;
      if (operation === 'logout') res.clearCookie(name, options);
    }
    return next.handle().pipe(
      map((result: { refreshToken?: string }) => {
        if (!result?.refreshToken) return result;
        const { fid, exp } = this.jwt.decode<{ fid: string; exp: number }>(
          result.refreshToken,
        );
        res.cookie(prefix + fid, result.refreshToken, {
          ...options,
          expires: new Date(exp * 1000),
        });
        return { ...result, refreshToken: 'cookie.' + fid };
      }),
    );
  }
}
