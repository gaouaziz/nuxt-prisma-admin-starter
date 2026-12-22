import { prisma } from '../../utils/prisma'
import { requireRole } from '../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  requireRole(event, ['ADMIN'])
  return prisma.manager.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, verifiedAt: true, createdAt: true },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
  })
})
