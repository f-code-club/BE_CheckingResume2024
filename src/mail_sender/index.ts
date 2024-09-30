import nodemailer from 'nodemailer';
import { pool } from '../database';
import * as query from '../database/query_sql';
import { logger } from '../logger';

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL,
        pass: process.env.PASSWORD,
    },
});

const send_email = async (
    to: string,
    subject: string,
    text: string,
    html: string,
): Promise<void> => {
    try {
        const info = await transporter.sendMail({
            from: process.env.MAIL,
            to,
            subject,
            text,
            html,
        });

        logger.info('Email sent: ', info);
    } catch (error) {
        logger.error(error);
    }
};

const main = async () => {
    const resumes = await query.get_resumes_to_sent(pool);
    if (resumes.length === 0) {
        logger.info('No resumes to send');
        return;
    }

    logger.info('Starting to send emails for resumes: ', resumes);

    // Send emails for each row
    for (const row of resumes) {
        const { id, author, feedback } = row;
        await send_email(
            author,
            'Feedback from Judge',
            'Your feedback is here',
            `<p>${feedback}</p>`,
        );
        logger.info('Sent email for id: ', id);

        await query.archive_resume(pool, { id: id });
    }
};

while (true) {
    await main();
    await Bun.sleep(5000);
}
