import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
} from '@aws-sdk/client-s3';
import { ResultAsync } from 'neverthrow';
import { logger } from '../logger';

const s3_client = new S3Client({ region: process.env.AWS_REGION! });

export const upload = (file: Buffer, key: string) =>
    ResultAsync.fromPromise(
        s3_client.send(
            new PutObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME!,
                Key: key,
                Body: file,
            }),
        ),
        (err) => {
            logger.error(err);
            return 'Failed to upload file';
        },
    );

export const get = (key: string) =>
    ResultAsync.fromPromise(
        s3_client.send(
            new GetObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME!,
                Key: key,
            }),
        ),
        (err) => {
            logger.error(err);
            return 'Failed to download file';
        },
    ).map((output) => output.Body!.transformToString('base64'));
