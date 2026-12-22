# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Client document storage

Client documents are uploaded by the server to Cloudflare R2. Set these values in `admin/.env`:

```dotenv
R2_ACCOUNT_ID="your-cloudflare-account-id"
R2_ACCESS_KEY_ID="your-r2-access-key-id"
R2_SECRET_ACCESS_KEY="your-r2-secret-access-key"
R2_BUCKET_NAME="your-r2-bucket-name"
R2_PUBLIC_BASE_URL="https://docs.vogcar.site"
R2_OBJECT_PREFIX="docs"
```

Create an R2 API token with object read and write access for this bucket. Keep the credentials in the server environment; do not add them to client-side Nuxt config or commit them. The upload endpoint accepts PDF, JPG, PNG and WEBP files up to 12 MB.

Objects use the `docs/clients/<client-id>/...` key prefix and appear at `https://docs.vogcar.site/docs/clients/<client-id>/...`.

Client identity documents can contain sensitive personal information. Configure a Cloudflare Access application for `docs.vogcar.site` before uploading real documents. Cloudflare says a custom R2 domain makes objects publicly accessible unless Access protects it: https://developers.cloudflare.com/r2/tutorials/cloudflare-access/.

## Manager accounts and roles

The back-office requires a manager account. Access is checked on the server for every API request:

- **Administrateur**: manage accounts and all client/document actions.
- **Responsable**: create, view, edit, and delete clients and documents.
- **Employé**: view, create, and edit clients, and upload documents. Cannot delete clients/documents or manage accounts.

Run migrations, then create the first administrator from `admin/.env`:

```bash
npx prisma migrate deploy
npm run manager:create-admin
```

Set `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD` locally before running the command. Use a password with at least 12 characters, then remove those three values from `.env`. The command refuses to create another account if an active administrator already exists.

Invitations and password resets are sent through Zoho SMTP. Generate `NUXT_APP_SECRET` with `openssl rand -base64 32`. Configure it, `NUXT_APP_URL`, `NUXT_ZOHO_USER`, and `NUXT_ZOHO_PASS` in the server environment. `NUXT_APP_URL` must be the public app URL so invitation links point to the right deployment. Never set the initial administrator credentials as deployment environment variables.

For Vercel, set the project root directory to `admin` and add the authentication variables above, along with `DATABASE_URL`, `PG_CA_CERT` (the PEM CA certificate contents when required by the database provider), and the R2 variables, to the Production environment. Add them separately to Preview/Development only if those deployments should connect to the database and send real mail. Store `DATABASE_URL`, session secrets, and R2 credentials as Secret values; `PG_CA_CERT` is a public certificate, though storing it as a Secret is also fine. When `PG_CA_CERT` is set, the PostgreSQL adapter uses it as the CA and keeps certificate verification enabled. Add the database provider's DNS hostname to `DATABASE_URL` when its certificate is issued for a hostname rather than an IP. Run `npx prisma migrate deploy` against the production database and create its first administrator once before opening the deployment to users.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
