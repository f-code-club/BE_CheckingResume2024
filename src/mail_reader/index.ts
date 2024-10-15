import imaps from 'imap-simple';
import { simpleParser, type ParsedMail } from 'mailparser';
import { upload_file } from './gg_drive';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';
import path from 'path';

let last_known_uid = ((await query.get_last_resume_id(pool))?.max ||
    0) as number;

const config = {
    imap: {
        user: process.env.EMAIL!,
        password: process.env.PASSWORD!,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: {
            rejectUnauthorized: false,
        },
        authTimeout: 3000,
    },
};

const connection = await imaps.connect(config);

const process_message = async (message: imaps.Message) => {
    const header = message.parts.filter(function (part) {
        return part.which === 'HEADER';
    })[0].body;

    const address = (header.from[0] as string).split('<')[1].split('>')[0];
    const date = message.attributes.date;
    const parts = imaps.getParts(message.attributes.struct!);

    for (const part of parts) {
        if (
            !(
                part.disposition &&
                part.disposition.type.toUpperCase() === 'ATTACHMENT' &&
                path.extname(part.disposition.params.filename) === '.pdf'
            )
        ) {
            continue;
        }

        const part_data = await connection.getPartData(message, part);
        logger.info(part_data);

        const file_name = `${address}_${date.toISOString()}.pdf`;

        logger.info('Writing file incoming...!');
        await Bun.write(file_name, part_data);
        logger.info(`${file_name} is written!`);

        logger.info(`Upload to gg drive incoming...`);
        const file_id = await upload_file(file_name);

        if (!file_id) {
            logger.error('Cannot get file id from google drive');
            throw new Error('Generate file id is failed');
        }

        if(message.attributes.uid > last_known_uid) {
            last_known_uid = message.attributes.uid
        }

        query.create_resume(pool, {
            id: message.attributes.uid,
            author: address,
            path: file_id,
            createdAt: date,
        });
        logger.info('Written resume data to database');

        break;
    }
};

const main = async () => {
    await connection.openBox('INBOX');

    var searchCriteria = [
        ['UID', `${last_known_uid + 1}:*`],
        ['HEADER', 'SUBJECT', 'Resumé'],
    ];
    var fetchOptions = {
        bodies: ['HEADER', 'HEADER.FIELDS (FROM TO SUBJECT DATE)'],
        struct: true,
    };

    const messages = await connection.search(searchCriteria, fetchOptions);

    if (messages.length === 0) {
        logger.info('No new message');
        return;
    }

    for (const message of messages) {
        await process_message(message);
    }
};

while (true) {
    await main();
    await Bun.sleep(5000);
}
