import imaps from 'imap-simple';
import * as util from '../util';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';
import path from 'path';

let last_known_uid = ((await query.get_last_resume_id(pool))?.max ||
    0) as number;

const process_message = async (message: imaps.Message) => {
    const header = message.parts.filter(function (part) {
        return part.which === 'HEADER';
    })[0].body;

    const email = (header.from[0] as string).split('<')[1].split('>')[0];
    const subject = header.subject[0] as string;
    const date = message.attributes.date;

    let content = null;
    let pdf_content = null;

    const parts = imaps.getParts(message.attributes.struct!);
    for (const part of parts) {
        if (content !== null && pdf_content !== null) {
            break;
        }

        if (content === null && part.subtype == 'html') {
            content = await util.email.imap_connection.getPartData(
                message,
                part,
            );
        }
        if (
            pdf_content === null &&
            part.disposition &&
            part.disposition.type === 'ATTACHMENT' &&
            path.extname(part.disposition.params.filename) === '.pdf'
        ) {
            pdf_content = await util.email.imap_connection.getPartData(
                message,
                part,
            );
        }
    }

    if (content === null || pdf_content === null) {
        logger.info('Invalid mail format');
        return;
    }

    const pdf_file_path = `${email}_${date.toISOString()}.pdf`;
    await Bun.write(pdf_file_path, pdf_content);
    logger.info(`${pdf_file_path} is written!`);

    logger.info(content);

    logger.info(`Uploading ${pdf_file_path} to drive`);
    const file_id = await util.drive.upload_file(
        pdf_file_path,
        'application/pdf',
        process.env.RESUME_DIR_ID!,
    );

    if (!file_id) {
        logger.error('Cannot get file id from google drive');
        throw new Error('Generate file id is failed');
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
        logger.warn('Received resume from unknown email');
        return;
    }

    query.create_resume(pool, {
        id: message.attributes.uid,
        candidateId: candidate_id,
        pdfPath: file_id,
        createdAt: date,
        content,
        subject,
    });
    logger.info('Written resume data to database');
};

const main = async () => {
    var criterias = [
        ['UID', `${last_known_uid + 1}:*`],
        ['HEADER', 'SUBJECT', 'Resumé'],
    ];
    var options = {
        bodies: ['HEADER', 'HEADER.FIELDS (FROM SUBJECT)'],
        struct: true,
    };

    const messages = await util.email.fetch(criterias, options);

    if (messages.length === 0) {
        logger.info('No new message');
        return;
    }

    const tasks = messages.map(process_message);

    await Promise.allSettled(tasks);
};

while (true) {
    await main();
    await Bun.sleep(5000);
}
