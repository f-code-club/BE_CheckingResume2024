import { google } from 'googleapis';
import path from 'path';
import fs from 'fs';

// TODO: 
const auth = new google.auth.GoogleAuth({
    keyFile: process.env.TOKEN_PATH!,
    scopes: ['https://www.googleapis.com/auth/drive']
});

const drive = google.drive({ version: 'v3', auth });
export async function upload_file(file_path: string): Promise<string | null | undefined> {
    console.log('Uploading...')
    const file_name = path.basename(file_path);
    const file_metadata = {
        name: file_name,
        parents: ['1f8_oiE5Wfnpx4g5fLYHRTzueqfezdy0t']
    };
    const media = {
        mimeType: 'application/pdf',
        body: fs.createReadStream(file_path),
    };
    console.log(`MEDIA: ${media.body}`);

    const file = await drive.files.create({
        requestBody: file_metadata,
        media: media,
        fields: 'id'
    });
    console.log(`File id in your gg drive: \r${file.data.id}`);
    if (!file.data.id) {
        console.log("Cannot get file id");
    }

    return file.data.id;
}
