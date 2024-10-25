import { App } from '..';
import * as JudgeService from './service';

const get_judge_id = (app: App) =>
    app.derive(async ({ jwt, cookie, store }) => {
        if (cookie.token.value === undefined) return { judge_id: undefined };

        const judge_id = await JudgeService.get(
            cookie.token.value,
            jwt,
            store.db,
        );
        return { judge_id: judge_id.unwrapOr(undefined) };
    });

export const judge_guard = (app: App) =>
    app
        .use(get_judge_id)
        .onBeforeHandle(({ judge_id, error }) => {
            if (judge_id === undefined) {
                return error('Unauthorized', 'Invalid access token');
            }
        })
        .derive(({ judge_id }) => {
            return { judge_id: judge_id! };
        });

export const admin_guard = (app: App) =>
    app.onBeforeHandle(async ({ jwt, cookie, error }) => {
        if (cookie.token.value === undefined) {
            return error('Unauthorized', 'Invalid access token');
        }

        const is_admin = await JudgeService.is_admin(cookie.token.value, jwt);
        if (is_admin.isErr() || !is_admin.value) {
            return error('Unauthorized', 'Invalid access token');
        }
    });
