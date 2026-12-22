import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

let client: S3Client | undefined

function getConfig() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucket = process.env.R2_BUCKET_NAME?.trim()
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '')
  const objectPrefix = (process.env.R2_OBJECT_PREFIX ?? 'docs').trim().replace(/^\/+|\/+$/g, '')

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
    throw createError({ statusCode: 503, statusMessage: 'Le stockage Cloudflare R2 n’est pas configuré.' })
  }

  let publicUrl: URL
  try {
    publicUrl = new URL(publicBaseUrl)
  } catch {
    throw createError({ statusCode: 503, statusMessage: 'R2_PUBLIC_BASE_URL doit être une URL HTTPS valide.' })
  }
  if (publicUrl.protocol !== 'https:') {
    throw createError({ statusCode: 503, statusMessage: 'R2_PUBLIC_BASE_URL doit utiliser HTTPS.' })
  }
  if (!objectPrefix || objectPrefix.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw createError({ statusCode: 503, statusMessage: 'R2_OBJECT_PREFIX doit être un préfixe de clé valide.' })
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl, objectPrefix }
}

export function getR2() {
  const config = getConfig()
  client ??= new S3Client({
    region: 'auto',
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  })

  return {
    client,
    bucket: config.bucket,
    publicBaseUrl: config.publicBaseUrl,
    objectPrefix: config.objectPrefix,
  }
}

export async function putR2Object(input: {
  key: string
  body: Uint8Array
  contentType: string
}) {
  const { client: r2, bucket } = getR2()
  await r2.send(new PutObjectCommand({
    Bucket: bucket,
    Key: input.key,
    Body: input.body,
    ContentType: input.contentType,
    CacheControl: 'private, no-store',
    ContentDisposition: 'attachment',
  }))
}

export async function deleteR2Object(key: string) {
  const { client: r2, bucket } = getR2()
  await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}
