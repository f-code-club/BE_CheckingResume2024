import { t } from 'elysia';
import { ResumeModel } from './model';
import * as ResumeService from './service';
import { App } from '..';
import { ChangePrefix } from '../util';
import * as JudgeService from '../judge/service';

export const resume = (app: ChangePrefix<App, '/resume'>) => {
    app.use(ResumeModel)
        .get(
            '/get-all',
            async ({ store, error }) => {
                const resumes = await ResumeService.get_all(store.db);
                if (resumes.isErr()) {
                    return error('Bad Request', resumes.error);
                }

                return resumes.value;
            },
            {
                detail: {
                    description: 'Get all resumes info',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/assign',
            async ({ body, store, error }) => {
                const e = await ResumeService.assign(body, store.db);
                if (e.isErr()) {
                    return error('Bad Request', e.error);
                }
            },
            {
                body: 'resume.assign-data',
                detail: {
                    description:
                        'Assign a resume along with its history to a judge',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/assign',
            async ({ body, store, error }) => {
                const e = await ResumeService.approve_feedback(
                    body.resume_id,
                    store.db,
                );
                if (e.isErr()) {
                    return error('Bad Request', e.error);
                }
            },
            {
                body: t.Object({
                    resume_id: t.Number(),
                }),
                detail: {
                    description:
                        'Assign a resume along with its history to a judge',
                    tags: ['Resume'],
                },
            },
        )
        .derive(async ({ jwt, cookie, store }) => {
            if (cookie.token.value === undefined)
                return { judge_id: undefined };

            const judge_id = await JudgeService.get(
                cookie.token.value,
                jwt,
                store.db,
            );
            return { judge_id: judge_id.unwrapOr(undefined) };
        })
        .onBeforeHandle(({ judge_id, error }) => {
            if (judge_id === undefined) {
                return error('Unauthorized', 'Invalid access token');
            }
        })
        .derive(({ judge_id }) => {
            return { judge_id: judge_id! };
        })
        .get(
            '/',
            async ({ judge_id, store, error }) => {
                const resumes = await ResumeService.get(judge_id, store.db);
                if (resumes.isErr()) {
                    return error('Bad Request', resumes.error);
                }

                return resumes.value;
            },
            {
                detail: {
                    description: 'Get a resume',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/feedback',
            async ({ body, store, error }) => {
                const e = await ResumeService.feedback(body, store.db);
                if (e.isErr()) {
                    return error('Bad Request', e.error);
                }
            },
            {
                body: 'resume.feedback',
                detail: {
                    description: 'Send a feedback',
                    tags: ['Resume'],
                },
            },
        );

    return app;
};
