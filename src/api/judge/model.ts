import { Elysia, t } from 'elysia';
import { ModelType } from '../util';

export const JudgeModel = new Elysia()
    .model({
        'judge.create_data': t.Object({
            username: t.String(),
            password: t.String(),
            name: t.String()
        }),
        'judge.login_data': t.Object({
            username: t.String(),
            password: t.String()
        }),
    })

export type CreateData = ModelType<typeof JudgeModel.models['judge.create_data']>;
export type LoginData = ModelType<typeof JudgeModel.models['judge.login_data']>;
