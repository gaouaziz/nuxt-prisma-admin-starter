import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'L’identifiant du client est requis.' })

  try {
    await prisma.client.delete({ where: { id } })
    return { success: true }
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      throw createError({ statusCode: 404, statusMessage: 'Client introuvable.' })
    }
    throw error
  }
})
