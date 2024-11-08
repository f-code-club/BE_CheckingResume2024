import { CreateData, JudgeInfo, LoginData, Overview } from './model';
import bcrypt from 'bcrypt';
import { logger } from '../../logger';
import { Jwt } from '..';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';
import { err, ok, Result, ResultAsync } from 'neverthrow';

const hash = (password: string): ResultAsync<string, string> =>
    ResultAsync.fromPromise(
        bcrypt.hash(password, Number(process.env.HASH_ROUND!)),
        (err) => {
            logger.error(err);
            return 'Something went wrong while processing password';
        },
    );

const compare_password = (
    password: string,
    database_password: string,
): ResultAsync<boolean, string> =>
    ResultAsync.fromPromise(
        bcrypt.compare(password, database_password),
        (err) => {
            logger.error(err);
            return 'Malformed password';
        },
    );

export const create = async (
    data: CreateData,
    pool: Pool,
): Promise<Result<void, string>> => {
    const hashed_password = await hash(data.password);
    if (hashed_password.isErr()) {
        return err(hashed_password.error);
    }

    await ResultAsync.fromPromise(
        query.create_judge(pool, {
            username: data.username,
            password: hashed_password.value,
            name: data.name,
        }),
        (err) => {
            logger.error(err);
            return 'This username already exists';
        },
    );

    logger.info(`Judge ${data.name} created`);

    return ok(undefined);
};

export const get_all = (pool: Pool): ResultAsync<JudgeInfo[], string> =>
    ResultAsync.fromPromise(query.get_all_judges(pool), (err) => {
        logger.error(err);
        return 'Failed to get all judges id';
    });

export const login = async (data: LoginData, jwt: Jwt, pool: Pool) => {
    if (
        data.username === process.env.ADMIN_USERNAME &&
        data.password === process.env.ADMIN_PASSWORD
    ) {
        logger.info('Admin logged in');
        return await ResultAsync.fromPromise(
            jwt.sign({
                id: -1,
            }),
            (err) => {
                logger.error(err);
                return 'Failed to generate token';
            },
        );
    }

    const judge = await ResultAsync.fromPromise(
        query.get_judge_by_username(pool, {
            username: data.username,
        }),
        (err) => {
            logger.error(err);
            return `User with name ${data.username} does not exist`;
        },
    );
    if (judge.isErr()) {
        return err(judge.error);
    }
    if (judge.value === null) {
        return err(`User with name ${data.username} does not exist`);
    }

    const is_password_identical = await compare_password(
        data.password,
        judge.value.password,
    );
    if (is_password_identical.isErr()) return err('Wrong password');
    if (!is_password_identical.value) {
        return err('Wrong password');
    }

    return await ResultAsync.fromPromise(
        jwt.sign({
            id: judge.value.id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to generate token';
        },
    );
};

export const get = async (
    token: string,
    jwt: Jwt,
    pool: Pool,
): Promise<Result<number | undefined, string>> => {
    const verify = await ResultAsync.fromPromise(jwt.verify(token), (e) => {
        logger.error(e);
        return 'Failed to verify token';
    });
    if (verify.isErr()) {
        return err(verify.error);
    }
    if (verify.value === false) {
        return ok(undefined);
    }
    if (verify.value !== null && verify.value.id === -1) {
        return ok(-1);
    }

    const judge = await ResultAsync.fromPromise(
        query.get_judge(pool, {
            id: verify.value.id as number,
        }),
        (e) => {
            logger.error(e);
            return 'Failed to get judge';
        },
    );
    if (judge.isErr()) {
        return err(judge.error);
    }

    return ok(judge.value?.id);
};

export const get_overview = (
    judge_id: number,
    pool: Pool,
): ResultAsync<Overview[], string> =>
    ResultAsync.fromPromise(
        query.get_judge_overview(pool, {
            id: judge_id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to get judges overview';
        },
    );

// HACK: use negative id for admin
export const is_admin = async (
    token: string,
    jwt: Jwt,
): Promise<Result<boolean, string>> => {
    const verify = await ResultAsync.fromPromise(jwt.verify(token), (e) => {
        logger.error(e);
        return 'Failed to verify token';
    });
    if (verify.isErr()) {
        return err(verify.error);
    }
    if (verify.value === false) {
        return ok(false);
    }

    return ok(verify.value.id == '-1');
};
