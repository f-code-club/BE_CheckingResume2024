import { google } from 'googleapis';

const SCOPES = ['https://www.googleapis.com/auth/drive'];

const auth = new google.auth.GoogleAuth({
    keyFile: process.env.TOKEN_PATH,
    scopes: SCOPES,
});

const drive = google.drive({
    version: 'v3',
    auth: auth,
});

export const get_by_path = async (path: string): Promise<string> => {
    const response = await drive.files.get(
        { fileId: path, alt: 'media' },
        {
            responseType: 'stream',
        },
    );

    return Buffer.concat(await response.data.toArray()).toString('base64');
};
