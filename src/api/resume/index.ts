import { t } from 'elysia';
import { ResumeModel } from './model';
import { ResumeService } from './service';
import { App } from '..';
import { ChangePrefix } from '../util';
import { JudgeService } from '../judge/service';
import { ApiErrorModel } from '../error';
import { logger } from '../../logger';

export const resume = (app: ChangePrefix<App, '/resume'>) => {
    app.use(ResumeModel)
        .decorate({
            resume_service: new ResumeService(),
        })
        .get(
            '/:id',
            async ({ params, set, resume_service, store, error }) => {
                set.headers['content-type'] = 'application/pdf';
                set.headers['content-disposition'] = `attachment;filename=${params.id}.pdf`;
                return (await resume_service.get_pending_resume(params.id, store.db))
                    .mapErr((e) => {
                        return error('Bad Request', e);
                    })
                    .value();
            },
            {
                params: t.Object({
                    id: t.Number()
                }),
                response: {
                    200: t.Uint8Array(),
                    400: ApiErrorModel,
                },
                detail: {
                    description: 'Get a resume pdf',
                    tags: ['Resume'],
                },
            },
        )
        .derive(async ({ jwt, cookie, store }) => {
            if (cookie.token.value === undefined)
                return { judge_id: undefined };

            return {
                judge_id: (
                    await JudgeService.get_id(cookie.token.value, jwt, store.db)
                ).value(),
            };
        })
        .onBeforeHandle(({ judge_id, error }) => {
            if (judge_id === undefined) {
                return error('Unauthorized', 'Invalid access token');
            }
        })
        .get(
            '/',
            async ({ resume_service, store, error }) => {
                return (await resume_service.get_resume(store.db))
                    .mapErr((e) => {
                        return error('Bad Request', e);
                    })
                    .value();
            },
            {
                response: {
                    200: 'resume.resume',
                    400: ApiErrorModel,
                },
                detail: {
                    description: 'Get a resume',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/feedback',
            async ({ body, judge_id, resume_service, store, error }) => {
                return (
                    await resume_service.add_feedback(
                        judge_id!,
                        {
                            id: body.id,
                            feedback: body.feedback,
                        },
                        store.db,
                    )
                )
                    .mapErr((e) => error('Bad Request', e))
                    .value();
            },
            {
                body: 'resume.feedback',
                response: {
                    200: t.Void(),
                    400: ApiErrorModel,
                },
                detail: {
                    description: 'Send a feedback',
                    tags: ['Resume'],
                },
            },
        );

    return app;
};
