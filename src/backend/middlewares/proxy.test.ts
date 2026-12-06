import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express from 'express';
import { vi } from 'vitest';

import { doProxy } from './proxy.js';

vi.mock('../logger.js', () => ({ logger: { error: vi.fn() } }));

const start = async (server: Server) => {
    await new Promise<void>(resolve => server.listen(0, resolve));
    return `http://localhost:${(server.address() as AddressInfo).port}`;
};

describe('doProxy', () => {
    const servere: Server[] = [];

    afterEach(() => {
        servere.forEach(server => {
            server.closeAllConnections();
            server.close();
        });
    });

    it('Svarer 502 når forbindelsen til apiet brytes', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const api = createServer(req => req.socket.destroy());
        const app = createServer(express().use(doProxy(await start(api))));
        servere.push(api, app);

        const respons = await fetch(await start(app));

        expect(respons.status).toBe(502);
    });
});
