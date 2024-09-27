import { Database } from 'bun:sqlite';
import { CreateData, LoginData } from './model';
import bcrypt from 'bcrypt';
import { Err, Maybe, nullable, Ok, Result } from 'pratica';
import { ApiError } from '../error';
import { logger } from '../logger';
import { Jwt } from '..';

export abstract class JudgeService {
    public static async create(
        data: CreateData,
        db: Database,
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
            db.query(
                'INSERT INTO judges (username, password, name) VALUES ($username, $password, $name)',
            ).run(data);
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
        db: Database,
    ): Promise<Result<string, ApiError>> {
        try {
            const account = db
                .query<
                    {
                        id: string;
                        username: string;
                        password: string;
                    },
                    [string]
                >(
                    'SELECT id, username, password FROM judges WHERE username = ?',
                )
                .get(data.username);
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
        db: Database,
    ): Promise<Maybe<number>> {
        try {
            const verify = await jwt.verify(token);

            if (verify === false) {
                return nullable(null);
            }

            const id = db
                .query<
                    {
                        id: number;
                    },
                    [string]
                >('SELECT id FROM judges WHERE judges.id = $id')
                .get(verify.id.toString())?.id;

            return nullable(id);
        } catch (error) {
            return nullable(null);
        }
    }
}
