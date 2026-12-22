import { randomUUID } from 'node:crypto'
import { Prisma } from '../../../generated/prisma/client'
import { prisma } from '../../../utils/prisma'
import { deleteR2Object, getR2, putR2Object } from '../../../utils/r2'

const MAX_FILE_BYTES = 12 * 1024 * 1024
const allowedTypes: Record<string, { extension: string; signature: (data: Buffer) => boolean }> = {
  'application/pdf': { extension: 'pdf', signature: (data) => data.subarray(0, 5).toString() === '%PDF-' },
  'image/jpeg': { extension: 'jpg', signature: (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff },
  'image/png': { extension: 'png', signature: (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  'image/webp': { extension: 'webp', signature: (data) => data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP' },
}

interface StoredDocument {
  id: string
  key: string
  url: string
  fileName: string
  contentType: string
  size: number
  uploadedAt: string
}

function existingFiles(documents: Prisma.JsonValue | null): StoredDocument[] {
  if (Array.isArray(documents)) return documents as unknown as StoredDocument[]
  if (documents && typeof documents === 'object' && 'files' in documents && Array.isArray(documents.files)) {
    return documents.files as unknown as StoredDocument[]
  }
  return []
}

function withFiles(documents: Prisma.JsonValue | null, files: StoredDocument[]) {
  if (documents && typeof documents === 'object' && !Array.isArray(documents)) {
    return { ...documents, files } as Prisma.InputJsonValue
  }
  return { files } as Prisma.InputJsonValue
}

function safeFileName(value: string) {
  return value.replace(/[\\/\u0000-\u001f\u007f]/g, '_').trim().slice(0, 180) || 'client-document'
}

export default defineEventHandler(async (event) => {
  const clientId = getRouterParam(event, 'id')
  if (!clientId) throw createError({ statusCode: 400, statusMessage: 'L’identifiant du client est requis.' })

  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file' && part.filename)
  if (!file?.filename || !file.data.length) {
    throw createError({ statusCode: 400, statusMessage: 'Choisissez un document à envoyer.' })
  }
  if (file.data.length > MAX_FILE_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'Les documents doivent faire 12 Mo maximum.' })
  }

  const contentType = (file.type ?? '').split(';')[0].trim().toLowerCase()
  const fileType = allowedTypes[contentType]
  if (!fileType || !fileType.signature(Buffer.from(file.data))) {
    throw createError({ statusCode: 415, statusMessage: 'Envoyez un document PDF, JPG, PNG ou WEBP valide.' })
  }

  const record = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true, documents: true } })
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Client introuvable.' })

  const { publicBaseUrl, objectPrefix } = getR2()
  const id = randomUUID()
  const key = `${objectPrefix}/clients/${clientId}/${id}.${fileType.extension}`
  const document: StoredDocument = {
    id,
    key,
    url: `${publicBaseUrl}/${key}`,
    fileName: safeFileName(file.filename),
    contentType,
    size: file.data.length,
    uploadedAt: new Date().toISOString(),
  }

  await putR2Object({ key, body: file.data, contentType })
  try {
    const files = [...existingFiles(record.documents), document]
    await prisma.client.update({
      where: { id: clientId },
      data: { documents: withFiles(record.documents, files) },
    })
  } catch (error) {
    await deleteR2Object(key).catch(() => undefined)
    throw createError({ statusCode: 500, statusMessage: 'Le fichier a été envoyé, mais la fiche client n’a pas pu être mise à jour.' })
  }

  return document
})
