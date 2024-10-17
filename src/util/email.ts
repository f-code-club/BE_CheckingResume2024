import imaps from 'imap-simple';
import nodemailer from 'nodemailer';
import { logger } from '../logger';
import { FetchOptions } from 'node-imap';

export const imap_connection = await imaps.connect({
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
});

export const smtp_connection = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL!,
        pass: process.env.PASSWORD!,
    },
});

export const fetch = async (
    criterias: any[],
    options: FetchOptions,
): Promise<imaps.Message[]> => {
    await imap_connection.openBox('INBOX');

    const messages = await imap_connection.search(criterias, options);

    if (messages.length === 0) {
        logger.info('No new message');
    }

    return messages;
};

export const send = async (
    to: string,
    subject: string,
    text: string,
    html: string,
): Promise<void> => {
    const info = await smtp_connection.sendMail({
        from: process.env.MAIL,
        to,
        subject,
        text,
        html,
    });

    logger.info(`Email sent: ${info}`);
};
