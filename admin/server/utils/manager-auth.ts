import { createHash, randomBytes } from 'node:crypto'
import nodemailer from 'nodemailer'
import type { H3Event } from 'h3'
import { prisma } from './prisma'

export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE'

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createManagerToken(managerId: string, purpose: 'INVITATION' | 'PASSWORD_RESET') {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + (purpose === 'INVITATION' ? 48 : 1) * 60 * 60 * 1000)
  await prisma.$transaction([
    prisma.managerToken.updateMany({ where: { managerId, purpose, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.managerToken.create({ data: { managerId, purpose, tokenHash: hashToken(token), expiresAt } }),
  ])
  return token
}

export async function sendManagerLink(email: string, name: string, token: string, purpose: 'INVITATION' | 'PASSWORD_RESET') {
  const config = useRuntimeConfig()
  if (!config.zohoUser || !config.zohoPass || !config.appUrl) {
    throw createError({ statusCode: 503, statusMessage: 'La configuration d’envoi des e-mails est incomplète.' })
  }

  const path = purpose === 'INVITATION' ? '/activate' : '/reset-password'
  const link = `${String(config.appUrl).replace(/\/$/, '')}${path}?token=${encodeURIComponent(token)}`
  const transporter = nodemailer.createTransport({
    host: 'smtp.zoho.com',
    port: 465,
    secure: true,
    auth: { user: String(config.zohoUser), pass: String(config.zohoPass) },
  })
  const appName = String(config.public?.appName || 'Admin')
  await transporter.sendMail({
    from: String(config.zohoUser),
    to: email,
    subject: purpose === 'INVITATION' ? `Votre accès ${appName}` : `Réinitialisation de votre mot de passe ${appName}`,
    html: `<p>Bonjour ${escapeHtml(name)},</p><p>${purpose === 'INVITATION' ? `Votre compte ${escapeHtml(appName)} est prêt à être activé.` : 'Une demande de réinitialisation de mot de passe a été effectuée.'}</p><p><a href="${link}">${purpose === 'INVITATION' ? 'Activer mon compte' : 'Choisir un nouveau mot de passe'}</a></p><p>Ce lien expire ${purpose === 'INVITATION' ? 'dans 48 heures' : 'dans une heure'}.</p>`,
  })
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export async function managerFromSession(event: H3Event) {
  const session = await getUserSession(event)
  const id = session.user?.id
  if (typeof id !== 'string') return null
  const manager = await prisma.manager.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true } })
  if (!manager?.active || manager.sessionVersion !== session.user?.sessionVersion) return null
  return manager
}

export function requireRole(event: H3Event, roles: Role[]) {
  const manager = event.context.manager as { id: string; role: Role } | undefined
  if (!manager) throw createError({ statusCode: 401, statusMessage: 'Connexion requise.' })
  if (!roles.includes(manager.role)) throw createError({ statusCode: 403, statusMessage: 'Vous n’avez pas les droits nécessaires.' })
  return manager
}
