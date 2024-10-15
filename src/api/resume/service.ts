import { Err, Ok, Result } from 'pratica';
import { Resume, Feedback, UnapprovedResume } from './model';
import { ApiError } from '../error';
import { logger } from '../../logger';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';
import * as drive from '../util/drive';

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

        return Ok({
            id: resume_info.id,
            data: await drive.get_by_path(resume_info.path),
        });
    }

    public async get_unapproved_resume(
        pool: Pool,
    ): Promise<Result<UnapprovedResume, ApiError>> {
        const resume = await query.get_unapproved_resume(pool);
        if (resume === null) {
            return Err({ message: 'No pending resumes' });
        }

        return Ok({
            id: resume.id,
            data: await drive.get_by_path(resume.path),
            judge_name: resume.judgeName,
            feedback: resume.feedback!,
        });
    }

    public async approve_resume(id: number, pool: Pool): Promise<void> {
        await query.approve_resume(pool, {
            id: id,
        });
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
