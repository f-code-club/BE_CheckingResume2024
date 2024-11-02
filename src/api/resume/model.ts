MODEL
import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const ResumeModel = new Elysia().model({
    'resume.resume': t.Optional(
        t.Object({
            id: t.Number(),
            subject: t.String(),
            content: t.String(),
            pdfPath: t.String(),
            state: t.String(),
            createdAt: t.Date(),
        }),
    ),
    'resume.resume-metadata': t.Object({
        id: t.Number(),
        subject: t.String(),
        content: t.String(),
        pdfPath: t.String(),
        state: t.String(),
        candidateEmail: t.String(),
        judgeName: t.Nullable(t.String()),
    }),
    'resume.feedback': t.Object({
        id: t.Number(),
        score: t.Number(),
        feedback: t.String(),
    }),
    'resume.assign-data': t.Object({
        resumeId: t.Number(),
        judgeId: t.Number(),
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




