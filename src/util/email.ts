import imaps from 'imap-simple';
import nodemailer from 'nodemailer';
import { logger } from '../logger';
import { FetchOptions } from 'node-imap';
import { err, ok, ResultAsync } from 'neverthrow';
import SMTPTransport from 'nodemailer/lib/smtp-transport';
import {
    FetchMessageObject,
    FetchQueryObject,
    ImapFlow,
    SearchObject,
    SequenceString,
} from 'imapflow';

export const imap_connection = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: {
        user: process.env.EMAIL!,
        pass: process.env.PASSWORD!,
    },
});
await imap_connection.connect();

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
    criterias: SequenceString | number[] | SearchObject,
    options: FetchQueryObject,
) => {
    let error = await ResultAsync.fromPromise(
        imap_connection.getMailboxLock('INBOX'),
        (err) => {
            logger.error(err);
            return 'Failed to open email inbox';
        },
    );
    if (error.isErr()) {
        return err(error.error);
    }
    try {
        const messsages = [];
        for await (let message of imap_connection.fetch(criterias, options)) {
            messsages.push(message);
        }
        return ok(messsages);
    } catch (e) {
        logger.error(e);
        return err('Failed to open email inbox');
    }
};

export const reply = (
    to: string,
    id: string,
    original_subject: string,
    html: string,
): ResultAsync<SMTPTransport.SentMessageInfo, string> =>
    ResultAsync.fromPromise(
        smtp_connection.sendMail({
            from: process.env.MAIL,
            to,
            inReplyTo: id,
            references: id,
            subject: `Re: ${original_subject}`,
            html,
        }),
        (err) => {
            logger.error(err);
            return `Failed to send email to ${to}`;
        },
    );

export const send = (
    to: string,
    subject: string,
    text: string,
    html: string,
): ResultAsync<SMTPTransport.SentMessageInfo, string> =>
    ResultAsync.fromPromise(
        smtp_connection.sendMail({
            from: process.env.MAIL,
            to,
            subject,
            text,
            html,
        }),
        (err) => {
            logger.error(err);
            return `Failed to send email to ${to}`;
        },
    );
