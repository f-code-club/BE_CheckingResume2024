import { AssignData, Feedback, Resume, ResumeMetadata } from './model';
import { logger } from '../../logger';
import { Pool } from 'pg';
import * as query from '../../database/query_sql';
import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import fs from 'fs';

export const get_pdf = (
    resume_id: number,
    pool: Pool,
): ResultAsync<string, string> =>
    ResultAsync.fromPromise(
        query.get_resume_pdf_path(pool, { id: resume_id }),

        (err) => {
            logger.error(err);
            return 'Failed to get resumes';
        },
    ).andThen((resume) => {
        if (resume === null) {
            return errAsync('No resume with given id');
        }
        // HACK: use local file
        return okAsync(fs.readFileSync(resume.pdfPath).toString('base64'));
    });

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
    );

export const get_histories = (
    resume_id: number,
    pool: Pool,
): ResultAsync<Resume[], string> =>
    ResultAsync.fromPromise(
        query.get_resume_histories(pool, {
            id: resume_id,
        }),
        (err) => {
            logger.error(err);
            return "Failed to get resume's history";
        },
    );

// TODO: add judge_id check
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
    });

export const assign = (
    { resumeId, judgeId }: AssignData,
    pool: Pool,
): ResultAsync<void, string> => {
    pool.query('BEGIN');
    const tasks = [
        ResultAsync.fromPromise(
            query.assign_resumes(pool, {
                id: resumeId,
                judgeId: judgeId,
            }),
            (err) => err,
        ),

        ResultAsync.fromPromise(
            query.change_assigned_resumes_state(pool, {
                id: resumeId,
            }),
            (err) => err,
        ),
    ];
    pool.query('COMMIT');

    return ResultAsync.combineWithAllErrors(tasks)
        .mapErr((errors) => {
            logger.error(errors);
            pool.query('ROLLBACK');
            return `Failed to assign resume with id ${resumeId} to judge ${judgeId}`;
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

export const reject_feedback = (
    resume_id: number,
    pool: Pool,
): ResultAsync<void, string> =>
    ResultAsync.fromPromise(
        query.reject_feedback(pool, {
            id: resume_id,
        }),
        (err) => {
            logger.error(err);
            return 'Failed to approve feedback';
        },
    );
