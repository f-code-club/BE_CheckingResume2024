import { CreateData, LoginData } from './model';
import bcrypt from 'bcrypt';
import { Err, Maybe, nullable, Ok, Result } from 'pratica';
import { ApiError } from '../error';
import { logger } from '../../logger';
import { Jwt } from '..';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';

export abstract class JudgeService {
    public static async create(
        data: CreateData,
        pool: Pool,
    ): Promise<Result<void, ApiError>> {
        try {
            data.password = await bcrypt.hash(
                data.password,
                Number(process.env.HASH_ROUND!),
            );
        } catch (error) {
            logger.error(error);
            return Err({
                message: 'Something went wrong while processing password',
            });
        }

        try {
            await query.create_judge(pool, data);
        } catch (error) {
            logger.error(error);
            return Err({
                message: 'This username already exists',
            });
        }

        logger.info(`Judge ${data.name} created`);

        return Ok();
    }

    /// Return access_token
    public static async login(
        data: LoginData,
        jwt: Jwt,
        pool: Pool,
    ): Promise<Result<string, ApiError>> {
        try {
            const account = await query.get_judge_by_username(pool, {
                username: data.username,
            });
            if (account === null) {
                return Err({
                    message: `User with name ${data.username} does not exist`,
                });
            }

            const is_password_matched = await bcrypt.compare(
                data.password,
                account.password,
            );
            if (!is_password_matched) {
                return Err({ message: 'Wrong password' });
            }

            const token = await jwt.sign({
                id: account.id,
            });

            return Ok(token);
        } catch (error) {
            logger.error(error);
            return Err({ message: 'Invalid login data' });
        }
    }

    public static async get_id(
        token: string,
        jwt: Jwt,
        pool: Pool,
    ): Promise<Maybe<number>> {
        try {
            const verify = await jwt.verify(token);

            if (verify === false) {
                return nullable(null);
            }

            const judge = await query.get_judge(pool, {
                id: verify.id as number,
            });

            return nullable(judge?.id);
        } catch (error) {
            return nullable(null);
        }
    }
}
