import type { ClientRequest } from 'node:http';
import type { Socket } from 'node:net';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { v4 as uuid } from 'uuid';

import { erLokalt } from '../../common/miljø.js';
import { logger } from '../logger.js';

import { AUTHORIZATION_HEADER } from './tokenProxy.js';

const restream = (proxyReq: ClientRequest, req: Request, _res: Response) => {
    if (req.body) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
    }
};

export const doProxy = (targetUrl: string): RequestHandler => {
    return createProxyMiddleware({
        changeOrigin: true,
        logger: console,
        target: targetUrl,
        secure: true,
        on: {
            proxyReq: restream,
            error: (err: Error, _req: Request, res: Response | Socket) => {
                logger.error({ err }, 'Feil under proxy til apiet');
                if ('writeHead' in res && !res.headersSent) {
                    res.writeHead(502);
                }
                res.end();
            },
        },
    });
};

export const addCallId = (): RequestHandler => {
    return (req: Request, _res: Response, next: NextFunction) => {
        req.headers['nav-call-id'] = req.headers['x-correlation-id'] ?? uuid();
        next();
    };
};

export const fjernAutentiseringHeaderHvisLokalt = (): RequestHandler => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        if (erLokalt()) {
            req.headers[AUTHORIZATION_HEADER] = '';
        }
        next();
    };
};
