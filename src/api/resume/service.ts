import { Feedback, Resume, ResumeMetadata } from './model';
import { logger } from '../../logger';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';
import { ResultAsync } from 'neverthrow';
import * as util from '../../util';

export const get = (
    judge_id: number,
    pool: Pool,
): ResultAsync<Resume[], string> =>
    ResultAsync.fromPromise(
        query.get_resumes(pool, {
            judgeId: judge_id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to get resumes';
        },
    ).andThen((resumes) => {
        const tasks = resumes.map((resume) =>
            util.drive.get(resume.pdfPath).map((pdf) => ({
                id: resume.id,
                subject: resume.subject,
                content: resume.content,
                pdf,
                state: resume.state,
            })),
        );
        return ResultAsync.combineWithAllErrors(tasks).mapErr((errors) =>
            errors.join('\n'),
        );
    });

export const feedback = (
    feedback: Feedback,
    pool: Pool,
): ResultAsync<void, string> =>
    ResultAsync.fromPromise(query.feedback_resume(pool, feedback), (err) => {
        logger.error(err);
        return `Failed to feedback resume with id ${feedback.id}`;
    });

export const get_all = (pool: Pool): ResultAsync<ResumeMetadata[], string> =>
    ResultAsync.fromPromise(query.get_all_resumes(pool), (err) => {
        logger.error(err);
        return 'Failed to get all resumes';
    }).map((raws) =>
        raws.map((raw) => ({
            id: raw.id,
            subject: raw.subject,
            content: raw.content,
            pdf_path: raw.pdfPath,
            state: raw.state,
            candidate_email: raw.candidateEmail,
            judge_name: raw.judgeName,
        })),
    );

export const assign = (
    resume_id: number,
    judge_id: number,
    pool: Pool,
): ResultAsync<void, string> => {
    pool.query('BEGIN');
    const tasks = [
        ResultAsync.fromPromise(
            query.assign_resumes(pool, {
                id: resume_id,
                judgeId: judge_id,
            }),
            (err) => err,
        ),

        ResultAsync.fromPromise(
            query.change_assigned_resumes_state(pool, {
                id: resume_id,
            }),
            (err) => err,
        ),
    ];
    pool.query('COMMIT');

    return ResultAsync.combineWithAllErrors(tasks)
        .mapErr((errors) => {
            logger.error(errors);
            pool.query('ROLLBACK');
            return `Failed to assign resume with id ${resume_id} to judge ${judge_id}`;
        })
        .map(() => undefined);
};

export const approve_feedback = (
    resume_id: number,
    pool: Pool,
): ResultAsync<void, string> =>
    ResultAsync.fromPromise(
        query.approve_feedback(pool, {
            id: resume_id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to approve feedback';
        },
    );

export const archive = (
    resume_id: number,
    pool: Pool,
): ResultAsync<void, string> =>
    ResultAsync.fromPromise(
        query.archive_resume(pool, {
            id: resume_id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to archive resume';
        },
    );
