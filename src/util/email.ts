import imaps from 'imap-simple';
import nodemailer from 'nodemailer';
import { logger } from '../logger';
import { FetchOptions } from 'node-imap';
import { ResultAsync } from 'neverthrow';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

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

export const fetch = (
    criterias: any[],
    options: FetchOptions,
): ResultAsync<imaps.Message[], string> =>
    ResultAsync.fromPromise(imap_connection.openBox('INBOX'), (err) => {
        logger.error(err);
        return 'Failed to open email inbox';
    }).andThen(() =>
        ResultAsync.fromPromise(
            imap_connection.search(criterias, options),
            (err) => {
                logger.error(err);
                return 'Failed to search inbox';
            },
        ),
    );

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
