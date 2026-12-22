import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import type { ReceiptStorage } from './storage.ts';

export const LINK_TTL_SECONDS = 300;

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** Only for tests against a fake S3 server. */
  endpoint?: string;
}

const isMissing = (error: unknown) => error instanceof Error && (error.name === 'NotFound' || error.name === 'NoSuchKey');

/** Cloudflare R2 through its S3 API. The bucket stays private: files are only reached by signed links. */
export function createR2Storage({ accountId, accessKeyId, secretAccessKey, bucket, endpoint }: R2Config): ReceiptStorage {
  const client = new S3Client({
    region: 'auto',
    endpoint: endpoint ?? `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: Boolean(endpoint),
    credentials: { accessKeyId, secretAccessKey }
  });

  return {
    async upload(key, body, contentType) {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    },
    async getInlineLink(key) {
      let contentType: string;
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        contentType = head.ContentType ?? 'application/octet-stream';
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
      const command = new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentDisposition: 'inline' });
      return { url: await getSignedUrl(client, command, { expiresIn: LINK_TTL_SECONDS }), contentType };
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }
  };
}
