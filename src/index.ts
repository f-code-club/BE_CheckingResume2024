import { Elysia } from 'elysia';
import { Database } from 'bun:sqlite';
import swagger from '@elysiajs/swagger';
import { judge } from './judge';
import { resume } from './resume';
import cors from '@elysiajs/cors';
import jwt, { JWTPayloadSpec } from '@elysiajs/jwt';
import { logger } from './logger';

const db = new Database(`${process.env.DB_NAME!}.db`, { strict: true });

const app = new Elysia()
    .use(
        jwt({
            name: 'jwt',
            secret: process.env.JWT_SECRET!,
        }),
    )
    .state('db', db)
    .use(
        cors({
            origin: process.env.FRONTEND_URL!,
            credentials: true,
        }),
    )
    .use(swagger());

export type Jwt = {
    readonly sign: (
        morePayload: Record<string, string | number> & JWTPayloadSpec,
    ) => Promise<string>;
    readonly verify: (
        jwt?: string,
    ) => Promise<false | (Record<string, string | number> & JWTPayloadSpec)>;
};
export type App = typeof app;

app.group('/judge', judge).group('/resume', resume);

app.listen(process.env.PORT!);

logger.info(`Server is running at ${app.server?.hostname}:${app.server?.port}`);
