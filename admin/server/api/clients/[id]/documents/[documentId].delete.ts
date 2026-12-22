import { Prisma } from '../../../../generated/prisma/client'
import { prisma } from '../../../../utils/prisma'
import { deleteR2Object } from '../../../../utils/r2'

interface StoredDocument {
  id: string
  key: string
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

export default defineEventHandler(async (event) => {
  const clientId = getRouterParam(event, 'id')
  const documentId = getRouterParam(event, 'documentId')
  if (!clientId || !documentId) {
    throw createError({ statusCode: 400, statusMessage: 'Les identifiants du client et du document sont requis.' })
  }

  const record = await prisma.client.findUnique({ where: { id: clientId }, select: { id: true, documents: true } })
  if (!record) throw createError({ statusCode: 404, statusMessage: 'Client introuvable.' })

  const files = existingFiles(record.documents)
  const document = files.find((item) => item.id === documentId)
  const { objectPrefix } = getR2()
  if (!document || !document.key.startsWith(`${objectPrefix}/clients/${clientId}/`)) {
    throw createError({ statusCode: 404, statusMessage: 'Document introuvable.' })
  }

  await deleteR2Object(document.key)
  await prisma.client.update({
    where: { id: clientId },
    data: { documents: withFiles(record.documents, files.filter((item) => item.id !== documentId)) },
  })

  return { success: true }
})
