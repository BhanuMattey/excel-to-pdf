import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const BUCKET = process.env.R2_BUCKET_NAME!
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID!
// Buckets created in a jurisdiction (e.g. "eu") have their own endpoint:
// https://<account>.eu.r2.cloudflarestorage.com
const JURISDICTION = (process.env.R2_JURISDICTION || '').trim().toLowerCase()

/**
 * Why R2 can't be used with the current settings, or null if they look right.
 * A wrong value otherwise shows up only as an obscure network error (a bad
 * account ID makes an invalid hostname: a TLS handshake failure).
 */
export function r2ConfigProblem(): string | null {
  if (!ACCOUNT_ID) return 'R2_ACCOUNT_ID is not set'
  if (!/^[0-9a-f]{32}$/i.test(ACCOUNT_ID.trim())) {
    return 'R2_ACCOUNT_ID must be the 32-character Cloudflare account ID (Cloudflare dashboard > R2 > Account ID), not an API token or URL'
  }
  if (!BUCKET) return 'R2_BUCKET_NAME is not set'
  if (/^https?:\/\//.test(BUCKET)) return 'R2_BUCKET_NAME must be the bucket name, not the endpoint URL'
  if (!process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) return 'R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY are not set'
  return null
}

const configProblem = r2ConfigProblem()
if (configProblem) console.error(`[r2] ${configProblem}`)

// Fail fast with the reason instead of sending a request to a broken endpoint
// (which would also put the misplaced value into a DNS lookup).
function assertConfigured() {
  if (configProblem) throw new Error(`File storage is not configured: ${configProblem}`)
}

export const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${configProblem ? 'invalid' : ACCOUNT_ID.trim()}${JURISDICTION ? `.${JURISDICTION}` : ''}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
})

export async function uploadToR2(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  assertConfigured()
  await r2.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: body,
    ContentType: contentType,
    Metadata: { 'expires-in': '86400' },
  }))
  return key
}

export async function getPresignedUrl(key: string): Promise<string> {
  assertConfigured()
  return getSignedUrl(
    r2,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn: 86400 }
  )
}

// Presigned PUT so the browser can upload large files straight to R2,
// bypassing Vercel's ~4.5 MB request body limit. The signature pins the
// content type, so the client must send the same Content-Type header.
export async function getPresignedPutUrl(key: string, contentType: string): Promise<string> {
  assertConfigured()
  return getSignedUrl(
    r2,
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
      Metadata: { 'expires-in': '86400' },
    }),
    { expiresIn: 600 }
  )
}

export async function deleteFromR2(key: string): Promise<void> {
  try {
    await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
  } catch {
    // Missing objects should not break cleanup.
  }
}
