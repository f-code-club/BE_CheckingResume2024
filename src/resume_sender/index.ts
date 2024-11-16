import { ResultAsync } from 'neverthrow';
import { pool } from '../database';
import * as query from '../database/query_sql';
import { logger } from '../logger';
import * as util from '../util';
import { mail_format } from './mail_format';

const process_resumes = (
    resume: query.get_approved_feedbacksRow,
): ResultAsync<void, string> =>
    ResultAsync.fromPromise(
        util.email.reply(
            resume.email,
            resume.gmailId,
            resume.subject,
            mail_format(resume.feedback ? resume.feedback : ""),
        ),
        (err) => {
            logger.error(err);
            return `Failed to query approved feedback for resume ${resume.id}`;
        },
    )
        .andThen(() =>
            ResultAsync.fromPromise(
                query.archive_resume(pool, { id: resume.id }),
                (err) => {
                    logger.error(err);
                    return `Failed to archive resume ${resume.id}`;
                },
            ),
        )
        .map(() => {
            logger.info(`Sent email for id: ${resume.id}`);
        });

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
