import { t } from 'elysia';

export const ApiErrorModel = t.Object({
    message: t.String(),
});

export type ApiError = {
    message: string;
};
