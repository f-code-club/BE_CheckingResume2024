import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const ResumeModel = new Elysia().model({
    'resume.resume': t.Optional(
        t.Object({
            id: t.Number(),
            data: t.String(),
        }),
    ),
    'resume.unapproved-resume': t.Optional(
        t.Object({
            id: t.Number(),
            data: t.String(),
            judge_name: t.String(),
            feedback: t.String(),
        }),
    ),
    'resume.feedback': t.Object({
        id: t.Number(),
        feedback: t.String(),
    }),
});

export type Resume = ModelType<(typeof ResumeModel.models)['resume.resume']>;
export type UnapprovedResume = ModelType<(typeof ResumeModel.models)['resume.unapproved-resume']>;
export type Feedback = ModelType<(typeof ResumeModel.models)['resume.feedback']>;
