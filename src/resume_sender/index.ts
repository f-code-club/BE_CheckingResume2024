import { ResultAsync } from 'neverthrow';
import { pool } from '../database';
import * as query from '../database/query_sql';
import { logger } from '../logger';
import * as util from '../util';
import { mail_format } from './mail_format';

const process_resumes = (
    resume: query.get_approved_feedbacksRow,
): ResultAsync<void, string> => {
    return ResultAsync.fromPromise(
        query.count_resumes(pool, { email: resume.email }),
        (err) => {
            logger.error(err);
            return `Failed to count resumes for email: ${resume.email}`;
        },
    )
        .andThen((countResult) => {
            if (!countResult) {
                return ResultAsync.err(`No count found for email: ${resume.email}`);
            }
            const emailBody = mail_format(
                resume.feedback || "",
                Number(process.env.MAX_SUBMIT_TIME) - Number(countResult.count)
            );

            // Step 2: Send an email
            return ResultAsync.fromPromise(
                util.email.reply(
                    resume.email,
                    resume.gmailId,
                    resume.subject,
                    emailBody,
                ),
                (err) => {
                    logger.error(err);
                    return `Failed to send email for resume ID: ${resume.id}`;
                },
            );
        })
        .andThen(() => {
            // Step 3: Archive the resume
            return ResultAsync.fromPromise(
                query.archive_resume(pool, { id: resume.id }),
                (err) => {
                    logger.error(err);
                    return `Failed to archive resume ID: ${resume.id}`;
                },
            );
        })
        .map(() => {
            logger.info(`Successfully processed resume ID: ${resume.id}`);
        });
};

const main = () =>
    ResultAsync.fromPromise(query.get_approved_feedbacks(pool), (err) => {
        logger.error(err);
        return 'Failed to get approved feedback';
    }).andThen((resumes) => {
        if (resumes.length === 0) {
            logger.info('No resumes to send');
        }

        return ResultAsync.combineWithAllErrors(resumes.map(process_resumes))
            .map(() => { })
            .mapErr((errors) => errors.join('\n'));
    });

while (true) {
    const error = await main();
    if (error.isErr()) {
        logger.error(error.error);
    }

    await Bun.sleep(5000);
}
