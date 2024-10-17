import { google } from 'googleapis';
import path from 'path';
import fs from 'fs';
import { logger } from '../logger';
import { errAsync, okAsync, ResultAsync } from 'neverthrow';

const auth = new google.auth.GoogleAuth({
    keyFile: process.env.TOKEN_PATH!,
    scopes: ['https://www.googleapis.com/auth/drive'],
});

const drive = google.drive({ version: 'v3', auth });

export const upload_file = (
    file_path: string,
    file_type: string,
    parents: string[] | null,
): ResultAsync<string, string> => {
    logger.info(`Uploading ${file_path}`);
    const file_name = path.basename(file_path);
    const file_metadata = {
        name: file_name,
        parents,
    };
    const media = {
        mimeType: file_type,
        body: fs.createReadStream(file_path),
    };
    logger.info(`MEDIA: ${media.body}`);

    return ResultAsync.fromPromise(
        drive.files.create({
            requestBody: file_metadata,
            media: media,
            fields: 'id',
        }),
        (err) => {
            logger.error(err);
            return `Failed to upload file ${file_path}`;
        },
    ).andThen((file) =>
        typeof file.data.id == 'string'
            ? okAsync(file.data.id)
            : errAsync(`Failed to upload file ${file_path}`),
    );
};

export const get = (path: string): ResultAsync<string, string> =>
    ResultAsync.fromPromise(
        drive.files.get(
            { fileId: path, alt: 'media' },
            {
                responseType: 'stream',
            },
        ),
        (err) => {
            logger.error(err);
            return `Failed to get file with path ${path}`;
        },
    ).andThen((response) =>
        ResultAsync.fromPromise(response.data.toArray(), (err) => {
            logger.error(err);
            return `Failed to get file with path ${path}`;
        }).map((binary) => Buffer.concat(binary).toString('base64')),
    );
