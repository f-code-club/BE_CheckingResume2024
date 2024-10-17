import { pool } from '../database';
import * as query from '../database/query_sql';
import { logger } from '../logger';
import * as util from '../util';

const main = async () => {
    const resumes = await query.get_approved_feedbacks(pool);
    if (resumes.length === 0) {
        logger.info('No resumes to send');
        return;
    }

    const tasks = resumes.map(async (resume) => {
        await util.email.send(
            resume.email,
            'Feedback from Judge',
            `<p>Score: ${resume.score}</p>`,
            `<p>Feedback: ${resume.feedback}</p>`,
        );
        logger.info(`Sent email for id: ${resume.id}`);

        await query.archive_resume(pool, { id: resume.id });
    });

    await Promise.allSettled(tasks);
};

while (true) {
    await main();
    await Bun.sleep(5000);
}
