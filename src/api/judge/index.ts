import { JudgeModel } from './model';
import * as JudgeService from './service';
import { App } from '..';
import { ChangePrefix } from '../util';
import { t } from 'elysia';
import { admin_guard } from './middleware';

const admin_apis = (app: ChangePrefix<App, '/judge'>) =>
    app
        .use(JudgeModel)
        .use(admin_guard)
        .post(
            '/create',
            async ({ body, store, error }) => {
                const token = await JudgeService.create(body, store.db);
                if (token.isErr()) {
                    return error('Unauthorized', token.error);
                }
                return token.value;
            },
            {
                body: 'judge.create-data',
                detail: {
                    description: 'Create a judge account',
                    tags: ['Judge'],
                },
            },
        )
        .get(
            '/',
            async ({ store, error }) => {
                const ids = await JudgeService.get_all(store.db);
                if (ids.isErr()) {
                    return error('Bad Request', ids.error);
                }

                return ids.value;
            },
            {
                detail: {
                    description: 'Get all judges id',
                    tags: ['Judge'],
                },
            },
        )
        .get(
            '/:judge_id',
            async ({ params, store, error }) => {
                const overview = await JudgeService.get_overview(
                    params.judge_id,
                    store.db,
                );
                if (overview.isErr()) {
                    return error('Bad Request', overview.error);
                }

                return overview.value;
            },
            {
                params: t.Object({
                    judge_id: t.Number(),
                }),
                detail: {
                    description: 'Get all judges id',
                    tags: ['Judge'],
                },
            },
        );

const judge_apis = (app: ChangePrefix<App, '/judge'>) =>
    app.use(JudgeModel).post(
        '/login',
        async ({ body, cookie, jwt, store, error }) => {
            const token = await JudgeService.login(body, jwt, store.db);
            if (token.isErr()) {
                return error('Unauthorized', token.error);
            }
            cookie.token.set({
                value: token.value,
                sameSite: 'lax',
                // httpOnly: true,
                secure: false,
            });
        },
        {
            body: 'judge.login-data',
            detail: {
                description: 'Login and return a access token',
                tags: ['Judge'],
            },
        },
    );

export const judge = (app: ChangePrefix<App, '/judge'>) =>
    app.group('', admin_apis).group('', judge_apis);
