import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const JudgeModel = new Elysia().model({
    'judge.info': t.Object({
        id: t.Number(),
        name: t.String(),
    }),
    'judge.create-data': t.Object({
        username: t.String(),
        password: t.String(),
        name: t.String(),
    }),
    'judge.login-data': t.Object({
        username: t.String(),
        password: t.String(),
    }),
    'judge.overview': t.Object({
        id: t.Number(),
        subject: t.String(),
        state: t.String(),
        email: t.String(),
    }),
});

export type JudgeInfo = ModelType<
    (typeof JudgeModel.models)['judge.info']
>;
export type CreateData = ModelType<
    (typeof JudgeModel.models)['judge.create-data']
>;
export type LoginData = ModelType<
    (typeof JudgeModel.models)['judge.login-data']
>;
export type Overview = ModelType<
    (typeof JudgeModel.models)['judge.overview']
>;
