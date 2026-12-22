import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

function getDatabaseUrl(useEnvironmentCa: boolean) {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) return undefined

  const url = new URL(connectionString)
  if (useEnvironmentCa) {
    // node-postgres lets SSL query parameters in the URL replace the `ssl`
    // object passed in the pool config, which would discard PG_CA_CERT.
    for (const parameter of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) {
      url.searchParams.delete(parameter)
    }
    return url.toString()
  }

  const configuredCertificate = url.searchParams.get('sslrootcert')
  if (configuredCertificate && !existsSync(configuredCertificate)) {
    const mountedCertificate = resolve(process.cwd(), 'certs/postgres-server.crt')
    if (existsSync(mountedCertificate)) {
      url.searchParams.set('sslrootcert', mountedCertificate)
    }
  }

  return url.toString()
}

const ca = process.env.PG_CA_CERT?.replace(/\\n/g, '\n')
const adapter = new PrismaPg({
  connectionString: getDatabaseUrl(Boolean(ca)),
  ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
})

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
