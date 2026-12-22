import { prisma } from './prisma'

export interface ValidatedClientInput {
  name: string
  phone: string
  email: string | null
  clientType: 'Individual' | 'Corporate'
  clientStatus: 'ACTIVE' | 'LEAD' | 'INACTIVE' | 'PENDING'
  nationalityLanguage: string | null
  driversLicenseNumber: string | null
  licenseExpiryDate: Date | null
  idCardPassportNumber: string | null
  iceNumber: string | null
  contactPerson: string | null
  source: string | null
  notes: string | null
}

type FieldErrors = Record<string, string>

function optionalText(value: unknown) {
  if (typeof value !== 'string') return null
  return value.trim() || null
}

function addError(errors: FieldErrors, field: string, message: string) {
  errors[field] = message
}

function todayInMorocco() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Casablanca',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

const VALID_SOURCES = ['BACKOFFICE', 'FACEBOOK', 'INSTAGRAM', 'LINKEDIN', 'WHATSAPP', 'WEBSITE', 'PERSON', 'OTHER'] as const

function cleanAndValidatePhone(raw: string): { valid: boolean; normalized: string } {
  const trimmed = raw.trim()
  if (!trimmed || !/^[+\d\s().-]+$/.test(trimmed)) {
    return { valid: false, normalized: trimmed }
  }
  let digits = trimmed.replace(/\D/g, '')
  if (trimmed.startsWith('00')) {
    digits = digits.slice(2)
  } else if (trimmed.startsWith('0') && digits.length === 10 && /^0[567]/.test(digits)) {
    digits = `212${digits.slice(1)}`
  }
  if (digits.length < 7 || digits.length > 15) {
    return { valid: false, normalized: trimmed }
  }
  if (digits.startsWith('212') && digits.length === 12) {
    const rest = digits.slice(3)
    return {
      valid: true,
      normalized: `+212 ${rest[0]}${rest.slice(1, 3)} ${rest.slice(3, 5)} ${rest.slice(5, 7)} ${rest.slice(7, 9)}`,
    }
  }
  return {
    valid: true,
    normalized: trimmed.startsWith('+') ? `+${digits}` : trimmed,
  }
}

export function validateClientInput(body: Record<string, unknown>): ValidatedClientInput {
  const errors: FieldErrors = {}
  const name = optionalText(body.name) ?? ''
  const rawPhone = optionalText(body.phone) ?? ''
  const phoneResult = cleanAndValidatePhone(rawPhone)
  const phone = phoneResult.normalized
  const email = optionalText(body.email)
  const rawType = optionalText(body.clientType)
  const rawStatus = optionalText(body.clientStatus)?.toUpperCase() ?? ''
  const clientType = rawType === 'Individual' || rawType === 'Corporate' ? rawType : null
  const validStatuses = ['ACTIVE', 'LEAD', 'INACTIVE', 'PENDING'] as const
  const clientStatus = validStatuses.includes(rawStatus as typeof validStatuses[number])
    ? rawStatus as ValidatedClientInput['clientStatus']
    : null
  const nationalityLanguage = optionalText(body.nationalityLanguage)
  const driversLicenseNumber = optionalText(body.driversLicenseNumber)
  const idCardPassportNumber = optionalText(body.idCardPassportNumber)
  const iceNumber = optionalText(body.iceNumber)
  const contactPerson = optionalText(body.contactPerson)
  const rawSource = optionalText(body.source)?.toUpperCase() ?? null
  const notes = optionalText(body.notes)
  const rawExpiryDate = optionalText(body.licenseExpiryDate)
  let licenseExpiryDate: Date | null = null

  if (!name) addError(errors, 'name', 'Le nom complet est requis.')
  else if (name.length < 2) addError(errors, 'name', 'Le nom doit contenir au moins 2 caractères.')
  else if (name.length > 100) addError(errors, 'name', 'Le nom ne doit pas dépasser 100 caractères.')
  else if (/^\d+$/.test(name)) addError(errors, 'name', 'Le nom ne peut pas contenir uniquement des chiffres.')

  if (!rawPhone) addError(errors, 'phone', 'Le téléphone est requis pour assurer le suivi.')
  else if (!phoneResult.valid) {
    addError(errors, 'phone', 'Saisissez un numéro de téléphone valide (ex. +212 612 34 56 78 ou +33...).')
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    addError(errors, 'email', 'Saisissez une adresse e-mail valide.')
  }
  if (!clientType) addError(errors, 'clientType', 'Choisissez un type de client.')
  if (!clientStatus) addError(errors, 'clientStatus', 'Choisissez un statut.')
  if (nationalityLanguage && nationalityLanguage.length > 100) {
    addError(errors, 'nationalityLanguage', 'La nationalité / langue ne doit pas dépasser 100 caractères.')
  }
  if (driversLicenseNumber) {
    if (driversLicenseNumber.length > 30) addError(errors, 'driversLicenseNumber', 'Le numéro de permis ne doit pas dépasser 30 caractères.')
    else if (!/^[A-Za-z0-9\-\s]+$/.test(driversLicenseNumber)) addError(errors, 'driversLicenseNumber', 'Utilisez uniquement des lettres, chiffres et tirets.')
  }
  if (idCardPassportNumber && idCardPassportNumber.length > 30) {
    addError(errors, 'idCardPassportNumber', 'Le numéro de CIN / passeport ne doit pas dépasser 30 caractères.')
  }
  if (iceNumber && !/^\d{15}$/.test(iceNumber)) {
    addError(errors, 'iceNumber', 'Le numéro ICE doit contenir exactement 15 chiffres.')
  }
  if (rawSource && !VALID_SOURCES.includes(rawSource as typeof VALID_SOURCES[number])) {
    addError(errors, 'source', 'Choisissez une origine valide.')
  }
  if (notes && notes.length > 1000) {
    addError(errors, 'notes', 'Les notes ne doivent pas dépasser 1000 caractères.')
  }

  if (rawExpiryDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawExpiryDate)) {
      addError(errors, 'licenseExpiryDate', 'Saisissez une date d’expiration valide.')
    } else {
      const parsed = new Date(`${rawExpiryDate}T00:00:00.000Z`)
      const maxYear = new Date().getUTCFullYear() + 15
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== rawExpiryDate) {
        addError(errors, 'licenseExpiryDate', 'Saisissez une date d’expiration valide.')
      } else if (parsed.getUTCFullYear() > maxYear) {
        addError(errors, 'licenseExpiryDate', `La date d’expiration ne peut pas dépasser ${maxYear}.`)
      } else {
        licenseExpiryDate = parsed
      }
    }
  }

  if (clientStatus === 'ACTIVE') {
    if (clientType === 'Corporate') {
      if (!iceNumber) addError(errors, 'iceNumber', 'Le numéro ICE est requis pour un client entreprise actif.')
      if (!contactPerson) addError(errors, 'contactPerson', 'Le nom du contact est requis pour un client entreprise actif.')
    } else if (clientType === 'Individual') {
      if (!driversLicenseNumber) addError(errors, 'driversLicenseNumber', 'Le numéro de permis est requis pour un client actif.')
      if (!licenseExpiryDate) addError(errors, 'licenseExpiryDate', 'La date d’expiration du permis est requise.')
      else if (rawExpiryDate! <= todayInMorocco()) {
        addError(errors, 'licenseExpiryDate', 'Un permis expiré ne peut pas être associé à un client actif.')
      }
      if (!idCardPassportNumber) addError(errors, 'idCardPassportNumber', 'Le numéro de CIN ou de passeport est requis pour un client actif.')
    }
  }

  if (Object.keys(errors).length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Vérifiez les champs signalés avant d’enregistrer.',
      data: { fieldErrors: errors },
    })
  }

  return {
    name,
    phone,
    email,
    clientType: clientType!,
    clientStatus: clientStatus!,
    nationalityLanguage,
    driversLicenseNumber,
    licenseExpiryDate,
    idCardPassportNumber,
    iceNumber,
    contactPerson,
    source: rawSource,
    notes,
  }
}

function normalizePhone(value: string | null) {
  return value?.replace(/\D/g, '') ?? ''
}

function normalizeEmail(value: string | null) {
  return value?.trim().toLowerCase() ?? ''
}

function normalizeIdentity(value: string | null) {
  return value?.replace(/[^a-z0-9]/gi, '').toUpperCase() ?? ''
}

export async function findClientDuplicateFields(input: ValidatedClientInput, ignoreId?: string): Promise<FieldErrors> {
  const rows = await prisma.client.findMany({
    where: ignoreId ? { id: { not: ignoreId } } : undefined,
    select: { phone: true, email: true, idCardPassportNumber: true },
  })
  const phone = normalizePhone(input.phone)
  const email = normalizeEmail(input.email)
  const identity = normalizeIdentity(input.idCardPassportNumber)
  const errors: FieldErrors = {}

  if (phone && rows.some((row) => normalizePhone(row.phone) === phone)) {
    errors.phone = 'Ce numéro de téléphone est déjà utilisé par un autre client.'
  }
  if (email && rows.some((row) => normalizeEmail(row.email) === email)) {
    errors.email = 'Cette adresse e-mail est déjà utilisée par un autre client.'
  }
  if (identity && rows.some((row) => normalizeIdentity(row.idCardPassportNumber) === identity)) {
    errors.idCardPassportNumber = 'Ce numéro de CIN ou de passeport est déjà utilisé par un autre client.'
  }

  return errors
}

export function throwDuplicateClientError(fieldErrors: FieldErrors) {
  if (!Object.keys(fieldErrors).length) return
  throw createError({
    statusCode: 409,
    statusMessage: 'Certaines informations sont déjà utilisées par un autre client.',
    data: { fieldErrors },
  })
}
