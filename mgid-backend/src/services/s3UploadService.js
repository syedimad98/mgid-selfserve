import crypto from 'node:crypto';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export async function uploadImageBufferToS3({ buffer, originalName, mimeType }) {
  if (!env.AWS_REGION || !env.AWS_S3_BUCKET || !env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) {
    throw new ApiError(
      503,
      'AWS S3 is not configured. Set AWS_REGION, AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in .env.',
      'S3_NOT_CONFIGURED'
    );
  }

  const ext = path.extname(originalName || '').toLowerCase() || '.jpg';
  const key = `mgid-teasers/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

  const client = new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY
    }
  });

  await client.send(
    new PutObjectCommand({
      Bucket: env.AWS_S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType
    })
  );

  const baseUrl =
    env.AWS_S3_PUBLIC_URL_BASE?.replace(/\/+$/, '') ||
    `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com`;

  return `${baseUrl}/${key}`;
}
