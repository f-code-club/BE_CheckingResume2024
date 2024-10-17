import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const ResumeModel = new Elysia().model({
    'resume.resume': t.Optional(
        t.Object({
            id: t.Number(),
            subject: t.String(),
            content: t.String(),
            pdf: t.String(),
            state: t.String(),
        }),
    ),
    'resume.resume-metadata': t.Object({
        id: t.Number(),
        subject: t.String(),
        content: t.String(),
        pdf_path: t.String(),
        state: t.String(),
        candidate_email: t.String(),
        judge_name: t.Nullable(t.String()),
    }),
    'resume.feedback': t.Object({
        id: t.Number(),
        score: t.Number(),
        feedback: t.String(),
    }),
    'resume.assign-data': t.Object({
        resume_id: t.Number(),
        judge_id: t.Number(),
    }),
});

export type Resume = ModelType<(typeof ResumeModel.models)['resume.resume']>;
export type ResumeMetadata = ModelType<
    (typeof ResumeModel.models)['resume.resume-metadata']
>;
export type Feedback = ModelType<
    (typeof ResumeModel.models)['resume.feedback']
>;
export type AssignData = ModelType<
    (typeof ResumeModel.models)['resume.assign-data']
>;
