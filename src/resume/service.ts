import { Err, Ok, Result } from 'pratica';
import { Resume, Feedback } from './model';
import { Database } from 'bun:sqlite';
import { ApiError } from '../error';
import { google } from 'googleapis';
import { logger } from '../logger';

type ResumeInfo = { id: number; path: string };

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
    private resume_infos: ResumeInfo[] = [];

    private load_all_resume(db: Database): Result<void, ApiError> {
        try {
            this.resume_infos = db
                .query<
                    ResumeInfo,
                    []
                >('SELECT id, path FROM resumes WHERE judge_id IS NULL')
                .all();
        } catch (error) {
            logger.error(error);
            return Err({
                message: 'Failed to load resume from database',
            });
        }

        return Ok();
    }

    public async get_resume(db: Database): Promise<Result<Resume, ApiError>> {
        if (this.resume_infos.length === 0) {
            const load_result = this.load_all_resume(db);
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

    public add_feedback(
        judge_id: number,
        feedback: Feedback,
        db: Database,
    ): Result<void, ApiError> {
        try {
            const query_result = db
                .query(
                    `
                UPDATE resumes
                SET
                    feedback = $feedback,
                    judge_id = $judge_id
                WHERE
                    id = $resume_id AND
                    judge_id IS NULL
            `,
                )
                .run({
                    resume_id: feedback.id,
                    feedback: feedback.feedback,
                    judge_id,
                });

            if (query_result.changes === 0) {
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
