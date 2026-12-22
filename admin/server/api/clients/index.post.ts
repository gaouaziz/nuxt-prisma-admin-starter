import { prisma } from '../../utils/prisma'
import { findClientDuplicateFields, throwDuplicateClientError, validateClientInput } from '../../utils/client-validation'

export default defineEventHandler(async (event) => {
  const body = await readBody<Record<string, unknown>>(event)
  const client = validateClientInput(body ?? {})
  throwDuplicateClientError(await findClientDuplicateFields(client))

  return prisma.client.create({
    data: {
      ...client,
      source: client.source ?? 'BACKOFFICE',
      syncState: 'PENDING',
    },
  })
})
