import { prisma } from '../../utils/prisma'
import { findClientDuplicateFields, throwDuplicateClientError, validateClientInput } from '../../utils/client-validation'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'L’identifiant du client est requis.' })

  const body = await readBody<Record<string, unknown>>(event)
  const client = validateClientInput(body ?? {})
  throwDuplicateClientError(await findClientDuplicateFields(client, id))

  try {
    return await prisma.client.update({
      where: { id },
      data: client,
    })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      throw createError({ statusCode: 404, statusMessage: 'Client introuvable.' })
    }
    throw error
  }
})
