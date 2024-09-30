import { JudgeModel } from './model';
import { JudgeService } from './service';
import { App } from '..';
import { ChangePrefix } from '../util';

export const judge = (app: ChangePrefix<App, '/judge'>) => {
    app.use(JudgeModel)
        .post(
            '/create',
            async ({ body, store, error }) => {
                return (await JudgeService.create(body, store.db))
                    .mapErr((e) => error('Bad Request', e))
                    .value();
            },
            {
                body: 'judge.create_data',
                detail: {
                    description: 'Create a judge account',
                    tags: ['Judge'],
                },
            },
        )
        .post(
            '/login',
            async ({ body, cookie, jwt, store, error }) => {
                return (await JudgeService.login(body, jwt, store.db)).cata({
                    Ok: (token) => {
                        cookie.token.set({
                            value: token,
                            sameSite: 'lax',
                            // httpOnly: true,
                            secure: false
                        })
                    },
                    Err: (e) => error('Bad Request', e),
                });
            },
            {
                body: 'judge.login_data',
                detail: {
                    description: 'Login and return a access token',
                    tags: ['Judge'],
                },
            },
        );

    return app;
};
