import 'dotenv/config'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { prisma } from '../server/utils/prisma'

const name = process.env.INITIAL_ADMIN_NAME?.trim()
const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.INITIAL_ADMIN_PASSWORD

if (!name || !email || !password || password.length < 12) {
  throw new Error('Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD (at least 12 characters).')
}

try {
  if (await prisma.manager.count({ where: { role: 'ADMIN', active: true } })) {
    throw new Error('An active administrator already exists. Use the manager page to add more accounts.')
  }
  const passwordHash = await new Hash(new Scrypt()).make(password)
  await prisma.manager.create({
    data: { name, email, passwordHash, role: 'ADMIN', active: true, verifiedAt: new Date() },
  })
  console.info(`Administrator account created for ${email}.`)
} finally {
  await prisma.$disconnect()
}
