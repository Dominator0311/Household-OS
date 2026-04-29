# Security Policy

Household OS is an active work-in-progress project and is not currently offered as a production service.

## Reporting Issues

If you notice a security issue in this public repository, please open a GitHub issue with a high-level description and avoid posting real secrets, credentials, tokens, private phone numbers, addresses, or exploit payloads.

## Secrets

Runtime secrets belong in local environment files or platform secret stores only. Do not commit:

- Supabase service-role keys
- Twilio credentials
- Sentry auth tokens
- Apple/Google signing credentials
- `.env.development`, `.env.staging`, or `.env.production`

The committed `.env.example` file is a template only.
