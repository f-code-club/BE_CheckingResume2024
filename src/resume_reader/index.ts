import imaps from 'imap-simple';
import * as util from '../util';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';
import path from 'path';
import { err, errAsync, ok, okAsync, Result, ResultAsync } from 'neverthrow';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

let last_known_uid = ((await query.get_last_resume_id(pool))?.max ||
    0) as number;

const reply_error_resume = (
    to: string,
    error_resume_date: Date,
    error: string,
): ResultAsync<SMTPTransport.SentMessageInfo, string> =>
    util.email.send(
        to,
        `Reply to mail sent at date ${error_resume_date}`,
        `Error: ${error}`,
        '',
    );

const process_message = async (
    message: imaps.Message,
): Promise<Result<void, string>> => {
    if (message.attributes === undefined) {
        logger.error(message);
        return err('No attribute provied');
    }
    const header_part = message.parts.find(function (part) {
        return part.which === 'HEADER';
    });
    if (header_part === undefined) {
        logger.error(message);
        return err('No header provied');
    }
    const header = header_part.body;
    const email = (header.from[0] as string).split('<')[1].split('>')[0];
    const subject = header.subject[0] as string;
    const date = message.attributes.date;
    const prev_submit_time =
        (await query.count_resumes(pool, { email }))?.count ?? 0;
    if (prev_submit_time >= process.env.MAX_SUBMIT_TIME!) {
        await reply_error_resume(
            email,
            date,
            'You have reached max submit time',
        );
        return err('Reached max submit time');
    }

    const parts = imaps.getParts(message.attributes.struct!);
    let content_part = parts.find((part) => part.subtype === 'html');
    let pdf_part = parts.find(
        (part) =>
            part.disposition &&
            part.disposition.type === 'ATTACHMENT' &&
            path.extname(part.disposition.params.filename) === '.pdf',
    );
    if (content_part === undefined || pdf_part === undefined) {
        await reply_error_resume(
            email,
            date,
            'Email must one contain content and pdf',
        );
        return err('Invalid mail format');
    }

    const contents = await ResultAsync.combineWithAllErrors(
        [content_part, pdf_part].map((part) =>
            ResultAsync.fromPromise(
                util.email.imap_connection.getPartData(message, part),
                (err) => {
                    logger.error(err);
                    return `Failed to get data for part ${part}`;
                },
            ),
        ),
    );
    if (contents.isErr()) {
        return err(contents.error.join('\n'));
    }

    const [content, pdf] = contents.value;

    const pdf_file_path = `${email}_${date.toISOString()}.pdf`;
    await Bun.write(pdf_file_path, pdf);
    logger.info(`${pdf_file_path} is written`);

    const file_id = await util.drive.upload_file(
        pdf_file_path,
        'application/pdf',
        [process.env.RESUME_DIR_ID!],
    );
    if (file_id.isErr()) {
        return err(file_id.error);
    }

    if (message.attributes.uid > last_known_uid) {
        last_known_uid = message.attributes.uid;
    }

    const candidate_id = (
        await query.get_candidate(pool, {
            email,
        })
    )?.id;
    if (candidate_id === undefined) {
        return err('Received resume from unknown email');
    }

    query.create_resume(pool, {
        id: message.attributes.uid,
        candidateId: candidate_id,
        pdfPath: file_id.value,
        createdAt: date,
        content,
        subject,
    });
    logger.info('Written resume data to database');

    return ok(undefined);
};

const main = () => {
    var criterias = [
        // HACK: use big number instead of *
        ['UID', `${last_known_uid + 1}:1000000000`],
        ['HEADER', 'SUBJECT', 'Resumé'],
    ];
    var options = {
        bodies: ['HEADER', 'HEADER.FIELDS (FROM SUBJECT)'],
        struct: true,
    };

    const messages = util.email.fetch(criterias, options);

    return messages.andThen((messages) => {
        if (messages.length === 0) {
            logger.info('No new message');
        }

        const tasks = messages.map((message) => {
            return ResultAsync.fromSafePromise(
                process_message(message),
            ).andThen((v) => {
                if (v.isOk()) return okAsync(v.value);
                else return errAsync(v.error);
            });
        });
        return ResultAsync.combineWithAllErrors(tasks).mapErr((errors) =>
            errors.join('\n'),
        );
    });
};

while (true) {
    const error = await main();
    if (error.isErr()) {
        logger.error(error.error);
    }

    await Bun.sleep(5000);
}
