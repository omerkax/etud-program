import { logger } from './logger';
import { NextRequest, NextResponse } from 'next/server';

type ApiHandler = (req: NextRequest, ...args: unknown[]) => Promise<NextResponse>;

export function withLogging(handler: ApiHandler): ApiHandler {
  return async (req: NextRequest, ...args: unknown[]) => {
    const reqId = crypto.randomUUID();
    const start = Date.now();

    logger.info({ reqId, method: req.method, url: req.nextUrl.pathname }, `[REQ] ${req.method} ${req.nextUrl.pathname}`);

    try {
      const res = await handler(req, ...args);
      logger.info({ reqId, status: res.status, duration_ms: Date.now() - start }, `[RES] ${res.status} ${req.method} ${req.nextUrl.pathname}`);
      return res;
    } catch (err) {
      const error = err as Error;
      logger.error({ reqId, error: { message: error.message, stack: error.stack } }, `[ERR] ${req.method} ${req.nextUrl.pathname}`);

      const responseBody = {
        error: error.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
      };

      return new NextResponse(JSON.stringify(responseBody), { status: 500 });
    }
  };
}
