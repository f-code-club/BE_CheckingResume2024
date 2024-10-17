import { google } from 'googleapis';
import path from 'path';
import fs from 'fs';
import { logger } from '../logger';

const auth = new google.auth.GoogleAuth({
    keyFile: process.env.TOKEN_PATH!,
    scopes: ['https://www.googleapis.com/auth/drive'],
});

const drive = google.drive({ version: 'v3', auth });

export const upload_file = async (
    file_path: string,
    file_type: string,
    parent_dir_id: string | null,
): Promise<string> => {
    logger.info(`Uploading ${file_path}`);
    const file_name = path.basename(file_path);
    const file_metadata = {
        name: file_name,
        parents: parent_dir_id === null?,
    };
    const media = {
        mimeType: file_type,
        body: fs.createReadStream(file_path),
    };
    logger.info(`MEDIA: ${media.body}`);

    const file = await drive.files.create({
        requestBody: file_metadata,
        media: media,
        fields: 'id',
    });

    if (!file.data.id) {
        logger.error(`Failed to upload file ${file_path}`);
        return Err('Failed to upload file');
    }

    return Ok(file.data.id);
};
