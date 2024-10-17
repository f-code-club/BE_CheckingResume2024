import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const JudgeModel = new Elysia().model({
    'judge.create_data': t.Object({
        username: t.String(),
        password: t.String(),
        name: t.String(),
    }),
    'judge.login_data': t.Object({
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

export type CreateData = ModelType<
    (typeof JudgeModel.models)['judge.create_data']
>;
export type LoginData = ModelType<
    (typeof JudgeModel.models)['judge.login_data']
>;
export type Overview = ModelType<
    (typeof JudgeModel.models)['judge.overview']
>;
