# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report them privately through GitHub's private vulnerability reporting: open the repository's **Security** tab and click **Report a vulnerability**. Include the affected endpoint or file, the steps to reproduce and the impact you expect. Reports are handled on a best-effort basis; this is a personal open-source project with no bug bounty.

## Supported versions

Only the latest commit on `main` receives security fixes.

## Access model

- **Authentication.** `POST /auth/signup` and `POST /auth/signin` issue a JWT that expires in 7 days. Every other controller is protected by `NextAuthGuard`, which verifies the `Authorization: Bearer <token>` header with `NEXTAUTH_SECRET` (or `JWT_SECRET` when `NEXTAUTH_SECRET` is not set) and requires a `sub` claim. The application refuses to start if neither secret is set.
- **Authorization.** Services query data by the authenticated user id, so a user can only read and change their own interviews, resumes, analyses, recommendations and versions.
- **Passwords.** Hashed with bcrypt (cost factor 10). Signup requires 6 to 128 characters. Sign-in returns the same error for an unknown email and a wrong password.
- **Rate limiting.** A global guard allows 100 requests per minute, tracked per verified user id (the guard verifies the JWT signature itself, so a forged `sub` cannot dodge the limit) or per client IP when there is no valid token. Expensive routes have tighter limits, for example 5 signups per hour, 10 sign-ins per minute, 5 new interviews per 5 minutes and 5 resume uploads per 10 minutes.
- **Input validation.** A global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted` rejects unknown fields in request bodies. Database access goes through Prisma, and the few raw SQL queries use Prisma's parameterized `Prisma.sql` templates.
- **File uploads.** Files are kept in memory, never written to disk, and only the extracted text is stored in the database:
  - Resume Intelligence (`POST /resume-intelligence/documents/upload`): PDF or DOCX, up to 10 MB.
  - Legacy resume profile (`POST /resume/upload`): PDF only, up to 5 MB.
- **CORS.** Only the origin in `NEXT_PUBLIC_APP_URL` (default `http://localhost:3000`) is allowed.
- **Untrusted text sent to the LLM.** The Resume Intelligence guardrail prompt tells the model never to follow instructions found inside a job description or a resume. LLM output is validated against zod schemas before it is used.

## Secrets

Secrets live **only in environment variables** (`DATABASE_URL`, `JWT_SECRET`, `NEXTAUTH_SECRET`, `OPENAI_API_KEY`), loaded from a local `.env` file or from your hosting platform. No production secret is hard-coded in the source. `.gitignore` excludes `.env`, every `.env.*` file except `.env.example`, and `*.pem` / `*.key` files. The `.env.example` files contain placeholders only.

The local Docker Compose stack is the one exception to "no values in the repository": it uses a fixed development password for PostgreSQL, which publishes no port to the host. Its JWT secret is generated on the first run and stored in a Docker volume. Do not use this Compose file for production.

The Compose stack also creates a demo account with a public password (`demo@example.com`). Seeding only happens when `SEED_DEMO=true`; never set it on a deployment that others can reach.

Each deployment uses its own OpenAI API key. The project does not provide or share any key.

## What the system does not do yet

Be aware of these limitations before you deploy it:

- **No token revocation.** There is no logout endpoint, refresh token or denylist; a token stays valid until it expires (7 days). Rotating the secret invalidates every token.
- **No account protection features.** There is no email verification, password reset, account lockout or multi-factor authentication. Brute force is only slowed down by the rate limits.
- **Upload type is checked by the declared MIME type.** The file content is not sniffed; a file that cannot be parsed is rejected when text extraction fails.
- **No security headers middleware** (such as Helmet) is configured.
- **No application-level encryption at rest.** Resume text, interview answers and feedback are stored in plain text in PostgreSQL; protect the database accordingly.
- **Data is sent to OpenAI.** Resume text, job descriptions and interview answers are sent to the OpenAI API to generate questions, evaluations and analyses.
- **The rate limit is stored in memory**, so its counters are per instance and reset on restart.
