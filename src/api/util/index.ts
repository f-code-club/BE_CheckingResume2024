import { Elysia, ModelValidator } from 'elysia';

export type ChangePrefix<TOriginal, TPrefix extends string> =
    TOriginal extends Elysia<infer _A, infer B, infer C>
        ? Elysia<TPrefix, B, C>
        : never;
export type ModelType<TValidator> =
    TValidator extends ModelValidator<infer T> ? T : never;
