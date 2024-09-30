import { Err, Ok, Result } from 'pratica';
import { Resume, Feedback } from './model';
import { ApiError } from '../error';
import { google } from 'googleapis';
import { logger } from '../../logger';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';

const SCOPES = ['https://www.googleapis.com/auth/drive'];

const auth = new google.auth.GoogleAuth({
    keyFile: process.env.TOKEN_PATH,
    scopes: SCOPES,
});

const drive = google.drive({
    version: 'v3',
    auth: auth,
});

export class ResumeService {
    private resume_infos: query.get_new_resumesRow[] = [];

    private async load_all_resume(pool: Pool): Promise<Result<void, ApiError>> {
        try {
            this.resume_infos = await query.get_new_resumes(pool);
            logger.info(`Loaded ${this.resume_infos.length} resumes`);
        } catch (error) {
            logger.error(error);
            return Err({
                message: 'Failed to load resume from database',
            });
        }

        return Ok();
    }

    public async get_resume(pool: Pool): Promise<Result<Resume, ApiError>> {
        if (this.resume_infos.length === 0) {
            const load_result = await this.load_all_resume(pool);
            if (load_result.isErr()) {
                return Err(load_result.value() as ApiError);
            }
        }

        const resume_info = this.resume_infos.pop();
        if (resume_info === undefined) {
            return Err({ message: 'All resumes have been processed' });
        }

        const response = await drive.files.get(
            { fileId: resume_info.path, alt: 'media' },
            {
                responseType: 'stream',
            },
        );
        const data = Buffer.concat(await response.data.toArray()).toString(
            'base64',
        );

        return Ok({
            id: resume_info.id,
            data: data,
        });
    }

    public async get_pending_resume(
        id: number,
        pool: Pool,
    ): Promise<Result<Uint8Array, ApiError>> {
        const resume = await query.get_pending_resumes(pool, { id: id });
        if (resume === null) {
            return Err({ message: 'No pending resumes' });
        }

        const response = await drive.files.get(
            { fileId: resume.path, alt: 'media' },
            {
                responseType: 'stream',
            },
        );

        const data = Buffer.concat(await response.data.toArray()).buffer;

        return Ok(new Uint8Array(data));
    }

    public async add_feedback(
        judge_id: number,
        feedback: Feedback,
        pool: Pool,
    ): Promise<Result<void, ApiError>> {
        try {
            const row = await query.add_feedback(pool, {
                id: feedback.id,
                feedback: feedback.feedback,
                judgeId: judge_id,
            });

            if (row === null) {
                return Err({
                    message: 'Resume not found or already has feedback',
                });
            }
        } catch (error) {
            logger.error(error);
            return Err({
                message: 'Database failed',
            });
        }

        return Ok();
    }
}
