import { prisma } from '../../../utils/prisma'
import { createManagerToken, sendManagerLink } from '../../../utils/manager-auth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: unknown }>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const manager = email ? await prisma.manager.findUnique({ where: { email }, select: { id: true, email: true, name: true, active: true, verifiedAt: true } }) : null
  if (manager?.active && manager.verifiedAt) {
    const token = await createManagerToken(manager.id, 'PASSWORD_RESET')
    await sendManagerLink(manager.email, manager.name, token, 'PASSWORD_RESET').catch((error) => {
      console.error('Password reset email could not be sent:', error)
    })
  }
  return { success: true, message: 'Si ce compte existe, un e-mail de réinitialisation a été envoyé.' }
})
