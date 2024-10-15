import { t } from 'elysia';
import { UnapprovedResume, ResumeModel } from './model';
import { ResumeService } from './service';
import { App } from '..';
import { ChangePrefix } from '../util';
import { JudgeService } from '../judge/service';
import { ApiError, ApiErrorModel } from '../error';

export const resume = (app: ChangePrefix<App, '/resume'>) => {
    app.use(ResumeModel)
        .decorate({
            resume_service: new ResumeService(),
        })
        .get(
            '/admin/get-unapproved',
            async ({ resume_service, store, error }) => {
                const resume_err = await resume_service.get_unapproved_resume(
                    store.db,
                );
                if (resume_err.isErr()) {
                    return error('Bad Request', resume_err.value() as ApiError);
                }
                const resume = resume_err.value() as UnapprovedResume;

                return resume;
            },
            {
                response: {
                    200: 'resume.unapproved-resume',
                    400: ApiErrorModel,
                },
                detail: {
                    description: 'Get a resume pdf',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/admin/approve',
            async ({ body, resume_service, store }) => {
                resume_service.approve_resume(body.id, store.db);
            },
            {
                body: t.Object({
                    id: t.Number(),
                }),
                detail: {
                    description: 'Approve a resume pdf',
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
