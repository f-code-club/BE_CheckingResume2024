import Imap, { type ImapMessage, type ImapMessageBodyInfo } from 'node-imap';
import { simpleParser, type ParsedMail } from 'mailparser';
import { upload_file } from './gg_drive';
import * as query from '../database/query_sql';
import { pool } from '../database';
import { logger } from '../logger';

let last_known_uid = 0;

const process_content = async (
    stream: NodeJS.ReadableStream,
    info: ImapMessageBodyInfo,
) => {
    logger.info('Parsing Email...');
    const mail = await (simpleParser(stream) as Promise<ParsedMail>);

    if (mail.attachments == null) {
        return;
    }

    const attachment = mail.attachments[0];
    const address = mail.from!.value[0].address!;
    const date = mail.date!;
    const extension = attachment.filename?.split('.').pop();

    if (extension !== 'pdf') {
        return;
    }

    const file_name = `${address}_${date.toISOString()}.pdf`;

    logger.info('Writing file incoming...!');
    await Bun.write(file_name, attachment.content);
    logger.info(`${file_name} is written!`);

    logger.info(`Upload to gg drive incoming...`);
    const file_id = await upload_file(file_name);

    if (!file_id) {
        logger.error('Cannot get file id from google drive');
        throw new Error('Generate file id is failed');
    }

    query.create_resume(pool, {
        author: address,
        path: file_id,
        createdAt: date,
    });
    logger.info('Written resume data to database');
};

const process_message = async (message: ImapMessage, mail_id: number) => {
    console.log('Message #%d', mail_id);
    var prefix = '(#' + mail_id + ') ';

    message.on('body', process_content);
    message.once('end', function () {
        logger.info(prefix + 'Finished');
    });
};

const main = async () => {
    const imap_config = {
        user: process.env.EMAIL!,
        password: process.env.PASSWORD!,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: {
            rejectUnauthorized: false,
        },
        authTimeout: 3000,
    };

    const imap_server = new Imap(imap_config);

    imap_server.once('error', function (err) {
        logger.error(err);
    });

    imap_server.on('ready', async () => {
        imap_server.openBox('INBOX', true, function (err, box) {
            if (box.uidnext === last_known_uid) {
                logger.info('There are no new emails found!');
                imap_server.end();
            }

            if (err) {
                logger.error(err);
                throw err;
            }

            imap_server.search(
                [
                    ['HEADER', 'SUBJECT', 'Hehe'],
                    ['UID', `${last_known_uid + 1}:*`],
                ],
                function (err, results) {
                    last_known_uid = box.uidnext;
                    if (err) throw err;
                    if (results.length <= 0) {
                        logger.info('No emails with conditions found!');
                        return;
                    }
                    var f = imap_server.fetch(results, { bodies: '' });
                    f.on('message', process_message);
                    f.once('error', function (err) {
                        logger.error('Fetch error: ', err);
                    });
                    f.once('end', function () {
                        logger.info('Done fetching all messages!');
                        imap_server.end();
                    });
                },
            );
        });
    });

    imap_server.connect();
};

while (true) {
    await main();
    await Bun.sleep(5000);
}
