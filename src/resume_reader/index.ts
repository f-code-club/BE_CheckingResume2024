import imaps from 'imap-simple';
import * as util from '../util';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';
import path from 'path';
import { err, ok, Result, ResultAsync } from 'neverthrow';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

let last_known_uid = ((await query.get_last_resume_id(pool))?.max ||
    0) as number;

const process_message = async (
    message: imaps.Message,
): Promise<Result<void, string>> => {
    if (message.attributes === undefined) {
        logger.error(message);
        return err('No attribute provied');
    }
    if (message.attributes.uid > last_known_uid) {
        last_known_uid = message.attributes.uid;
    }

    const header_part = message.parts.find(function (part) {
        return part.which === 'HEADER';
    });
    if (header_part === undefined) {
        logger.error(message);
        return err('No header provied');
    }
    const header = header_part.body;
    const gmail_id = header['message-id'];
    const email = (header.from[0] as string).split('<')[1].split('>')[0];
    const subject = header.subject[0] as string;
    const date = new Date(header.date[0]);
    const prev_submit_time = Number(
        (await query.count_resumes(pool, { email }))?.count,
    );
    if (prev_submit_time >= Number(process.env.MAX_SUBMIT_TIME!)) {
        const error = await util.email.reply(
            email,
            gmail_id,
            subject,
            'You have reached max submit time',
        );
        if (error.isErr()) return err(error.error);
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
        const error = await util.email.reply(
            email,
            gmail_id,
            subject,
            'Email must contain content and pdf',
        );
        if (error.isErr()) return err(error.error);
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
        gmailId: gmail_id,
        candidateId: candidate_id,
        pdfPath: file_id.value,
        createdAt: date,
        content,
        subject,
    });
    logger.info('Written resume data to database');

    const error = await util.email.reply(
        email,
        gmail_id,
        subject,
        'Resume acknowledged',
    );
    if (error.isErr()) return err(error.error);

    return ok(undefined);
};

const main = async () => {
    const criterias = [
        // HACK: use big number instead of *
        ['UID', `${last_known_uid + 1}:1000000000`],
        ['HEADER', 'SUBJECT', 'Résumé'],
    ];
    const options = {
        bodies: ['HEADER', 'HEADER.FIELDS (FROM SUBJECT)'],
        struct: true,
    };

    const messages = await util.email.fetch(criterias, options);
    if (messages.isErr()) return err(messages.error);
    if (messages.value.length == 0) {
        logger.info('No new resume');
        return ok(undefined);
    }

    const errors = [];
    for (const message of messages.value.reverse()) {
        const error = await process_message(message);
        if (error.isErr()) {
            errors.push(error.error);
        }
    }
    if (errors.length > 0) return err(errors.join('\n'));

    return ok(undefined);
};

while (true) {
    try {
        const error = await main();
        if (error.isErr()) {
            logger.error(error.error);
        }
    } catch (error) {
        logger.fatal(error);
    }

    await Bun.sleep(5000);
}
