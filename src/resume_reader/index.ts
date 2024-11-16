import * as util from '../util';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';
import * as neverthrow from 'neverthrow';
import { imap_connection } from '../util/email';
import { err } from 'neverthrow';
import { FetchMessageObject } from 'imapflow';

let last_known_uid = ((await query.get_last_resume_id(pool))?.max ||
    0) as number;

const search_nested_part = (
    parts: object,
    key: string,
    predicate: (part: object) => boolean,
) => {
    let res = [];
    let stack = [parts];
    while (stack.length > 0) {
        const cur = stack.pop()!;
        if (Array.isArray(cur)) {
            for (const part of cur) {
                if (predicate(part)) res.push(part);
                stack.push(part);
            }
        } else if (Object.hasOwn(cur, key)) {
            stack.push(cur[key]);
        }
    }

    return res;
};

const get_part_data = async (uid: string, part: object): Promise<Buffer> => {
    try {
        const { content } = await imap_connection.download(uid, part.part, {
            uid: true,
        });
        const res = [];
        for await (const chunk of content) {
            res.push(Buffer.from(chunk));
        }
        return Buffer.concat(res);
    } catch (e) {
        logger.error(uid, part);
        logger.error(e);
    }
};

const process_message = async (
    message: FetchMessageObject,
): Promise<neverthrow.Result<void, string>> => {
    if (message.envelope === null) return err('No metadata provided');
    const uid = message.uid;
    const gmail_id = message.envelope.messageId;
    const email = message.envelope.from[0]['address'] || '';
    const date = message.envelope.date;
    const subject = message.envelope.subject;

    const candidate_id = (
        await query.get_candidate(pool, {
            email,
        })
    )?.id;

    if (candidate_id === undefined) {
        return err(`Received resume from unknown email ${email}`);
    }

    if (uid > last_known_uid) {
        last_known_uid = uid;
    }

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
        if (error.isErr()) return neverthrow.err(error.error);
        return neverthrow.err('Reached max submit time');
    }

    const content_parts = search_nested_part(
        message.bodyStructure,
        'childNodes',
        (part) => part.type && part.type == 'text/html',
    );
    const content = (
        await Promise.all(
            content_parts.map((part) => get_part_data(uid.toString(), part)),
        )
    ).join('\n');
    logger.info(content);

    const pdf_part = search_nested_part(
        message.bodyStructure,
        'childNodes',
        (part) => part.type && part.type == 'application/pdf',
    )[0];
    logger.info(pdf_part);
    const pdf = await get_part_data(uid.toString(), pdf_part);

    const file_id = `${uid}.pdf`;
    const error = await util.s3.upload(pdf, file_id);
    if (error.isErr()) {
        return err(error.error);
    }
    logger.info(file_id);

    query.create_resume(pool, {
        id: uid,
        gmailId: gmail_id,
        candidateId: candidate_id,
        pdfPath: file_id,
        createdAt: date,
        content,
        subject,
    });
    logger.info('Written resume data to database');

    return neverthrow.ok(undefined);
};

const main = async () => {
    const messages = await util.email.fetch(
        {
            uid: `${last_known_uid + 1}:1000000000`,
            subject: '[F-CODE]RESUME-',
        },
        {
            envelope: true,
            bodyStructure: true,
        },
    );
    if (messages.isErr()) {
        return err(messages.error);
    }

    const errors = [];
    let max_uid = last_known_uid;
    for (const message of messages.value) {
        if (message.uid > max_uid) {
            max_uid = message.uid;
        }
        const error = await process_message(message);
        if (error.isErr()) {
            errors.push(error.error);
        }
    }
    if (errors.length > 0) return err(errors.join('\n'));

    return neverthrow.ok(undefined);
};

while (true) {
    const error = await main();
    if (error.isErr()) {
        logger.error(error.error);
    }

    await Bun.sleep(5000);
}
