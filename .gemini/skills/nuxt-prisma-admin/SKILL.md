---
name: nuxt-prisma-admin
description: Scaffold and build a French-language Nuxt 4 + Prisma 7 + PostgreSQL backoffice admin app with auth, client management, validation, and UX/UI conventions.
---

# Nuxt 4 + Prisma 7 Admin Backoffice Skill

Use this skill when creating a new backoffice/admin project following the architecture, validation, and UX/UI patterns established in this codebase.

## Tech Stack
- **Frontend:** Nuxt 4 (`nuxt`, `vue`, `vue-router`), `nuxt-auth-utils` for session management.
- **Database & ORM:** PostgreSQL + Prisma 7 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) with `prisma7.config.ts`.
- **Auth & Security:** `@adonisjs/hash` for password hashing, role-based access (`ADMIN`, `MANAGER`, `EMPLOYEE`).
- **Storage & Email:** `@aws-sdk/client-s3` (R2/S3) for document uploads, `nodemailer` / `resend` for transactional emails.

## Prisma 7 Conventions
- Always pass `--config prisma7.config.ts` when running Prisma CLI commands (`npx prisma migrate status --config prisma7.config.ts`, `npx prisma migrate deploy --config prisma7.config.ts`).
- Use `snake_case` `@map(...)` and `@@map(...)` in `prisma/schema.prisma` for PostgreSQL columns and tables.
- Generate Prisma client into `server/generated/prisma`.

## API & Server Validation Conventions
- Centralize input validation in `server/utils/*-validation.ts`.
- Return structured `400` errors via `createError({ statusCode: 400, statusMessage: '...', data: { fieldErrors } })` and `409` for duplicate checks (`find*DuplicateFields`).
- **Phone normalization:** Accept local Moroccan numbers (`05…`, `06…`, `07…`), `+212…`, `00212…`, and international numbers (7–15 digits). Normalize Moroccan numbers to `+212 X XX XX XX XX`.
- **Field limits:** Enforce explicit length limits (`name` 2–100, `iceNumber` 15 digits, `driversLicenseNumber` max 30 alphanumeric/dash, `idCardPassportNumber` max 30, `notes` max 1000) and enum allowlists (e.g. `source`).

## Frontend & UX/UI Conventions (`app/pages/*.vue`)
- **Metadata & Accessibility:** Set `useHead({ title: '<Page> · <Brand>', htmlAttrs: { lang: 'fr' } })`. Use descriptive `aria-label`s on icon buttons and logo links, and `>= 32px` hit targets (`.icon-btn { width: 32px; height: 32px; }`).
- **Layout & Scrolling:**
  - Add `:global(html) { scrollbar-gutter: stable; }` to prevent horizontal layout shift when vertical scrollbars appear/disappear.
  - Avoid nested vertical scrollbars on tables (`.table-scroll { overflow-x: auto; }`); let the page scroll naturally.
  - Keep default `pageSize` (e.g. `8`) matched to an `<option>` in the `Lignes par page` `<select>` so pagination fits above the fold on desktop.
- **SSR Loading State:** When using `useFetch(..., { server: false, default: () => [] })`, guard the loading state with `isHydrating` (set `false` in `onMounted`) and show `—` in stat cards while loading so `0` or empty states don't flash on SSR.
- **Forms & Validation:**
  - Define `isRequired(field)`, `clearFieldError(field)`, `clearAllFieldErrors()`, `validateField(field)` on `@blur`/`@change`, and `validateAllFields()` before submit.
  - Always clear `fieldErrors` in `openCreate()`, `openModifier()`, and `closeModal()`.
  - Display server `fieldErrors` (`requestError.data?.data?.fieldErrors ?? requestError.data?.fieldErrors`) under each field with `.field-invalid .form-control` and `.field-error`.
  - Add `maxlength` attributes and a live character counter on textareas (`{{ form.notes.length }} / 1000`).
- **Visual Polish:**
  - Style empty-state SVGs explicitly (`.empty-icon svg { width: 48px; height: 48px; fill: none; stroke: currentColor; stroke-width: 1.5; }`).
  - Highlight expiring dates within 90 days in dark amber (`#9a5b00`) with an `Expire bientôt` badge.
  - Visually distinguish type chips (e.g. outlined `.individual-tag` vs. blue `.company-tag`) from filled status pills (`.status-inactive`).
