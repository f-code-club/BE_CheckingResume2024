import { t } from 'elysia';
import { ResumeModel } from './model';
import * as ResumeService from './service';
import { App } from '..';
import { ChangePrefix } from '../util';
import { admin_guard, judge_guard } from '../judge/middleware';

const judge_apis = (app: ChangePrefix<App, '/resume'>) =>
    app
        .use(ResumeModel)
        .use(judge_guard)
        .get(
            '/:id/pdf',
            async ({ params, store, error }) => {
                const pdf = await ResumeService.get_pdf(params.id, store.db);
                if (pdf.isErr()) {
                    return error('Bad Request', pdf.error);
                }

                return pdf.value;
            },
            {
                params: t.Object({
                    id: t.Number(),
                }),
                detail: {
                    description: 'Get pdf content of a resume',
                    tags: ['Resume'],
                },
            },
        )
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
                    description: 'Get all resume of a judge',
                    tags: ['Resume'],
                },
            },
        )
        .get(
            '/:id/history',
            async ({ params, store, error }) => {
                const resumes = await ResumeService.get_histories(
                    params.id,
                    store.db,
                );
                if (resumes.isErr()) {
                    return error('Bad Request', resumes.error);
                }

                return resumes.value;
            },
            {
                params: t.Object({
                    id: t.Number(),
                }),
                detail: {
                    description: 'Get histories of a resume',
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

const admin_apis = (app: ChangePrefix<App, '/resume'>) =>
    app
        .use(ResumeModel)
        .use(admin_guard)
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
            '/approve',
            async ({ body, store, error }) => {
                const e = await ResumeService.approve_feedback(
                    body.resumeId,
                    store.db,
                );
                if (e.isErr()) {
                    return error('Bad Request', e.error);
                }
            },
            {
                body: t.Object({
                    resumeId: t.Number(),
                }),
                detail: {
                    description: 'Approve a feedback',
                    tags: ['Resume'],
                },
            },
        )
        .post(
            '/reject',
            async ({ body, store, error }) => {
                const e = await ResumeService.reject_feedback(
                    body.resumeId,
                    store.db,
                );
                if (e.isErr()) {
                    return error('Bad Request', e.error);
                }
            },
            {
                body: t.Object({
                    resumeId: t.Number(),
                }),
                detail: {
                    description: 'Reject a feedback',
                    tags: ['Resume'],
                },
            },
        );

export const resume = (app: ChangePrefix<App, '/resume'>) =>
    app.group('', admin_apis).group('', judge_apis);
