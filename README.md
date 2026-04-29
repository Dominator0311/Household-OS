# Household OS

Household OS is a mobile command center for running a modern Indian household.

The idea is simple: most homes already depend on a small operating system of people, services, errands, reminders, payments, and repeat purchases, but that system usually lives across WhatsApp chats, memory, notes apps, and scattered spreadsheets. Household OS brings those everyday workflows into one place so a household can track what needs attention, who handles what, what was ordered, what was spent, and what is coming up next.

## Current Status

- Expo + React Native mobile app
- TypeScript codebase with Expo Router
- Supabase backend with migrations, RLS policies, RPCs, and Edge Functions
- Task, expense, order, staff, vehicle, household, and service-provider flows
- Jest coverage for core utility and store behavior
- Design and prototype notes in `docs/`

## Tech Stack

- Expo SDK 54
- React Native 0.81
- React 19
- TypeScript
- Supabase Auth, Postgres, Storage, RLS, RPCs, and Edge Functions
- TanStack Query
- Zustand
- Sentry React Native
- Jest

## Repository Structure

```text
app/                Expo Router screens and modal routes
src/components/     Shared UI and domain components
src/features/       Larger feature workspaces
src/hooks/          Query and feature hooks
src/services/       Supabase service layer
src/stores/         Client-side Zustand stores
src/theme/          Design tokens and shared styling
src/utils/          Small reusable utilities
supabase/           Database migrations and Edge Functions
docs/               Product/design notes and prototypes
assets/             App icons and static assets
```

## Getting Started

Install dependencies:

```sh
npm install
```

Create local environment files from the example:

```sh
cp .env.example .env.development
```

Then fill in:

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
SENTRY_DSN=
```

Start the app:

```sh
npm run start
```

Run checks:

```sh
npm run type-check
npm test
```

## Supabase

Database migrations live in `supabase/migrations/` and Edge Functions live in `supabase/functions/`.

This project uses Row Level Security and database RPCs for sensitive writes. Client code should not use service-role credentials.

## Public Repo Notes

- No real `.env.*` files are committed.
- Local planning files are intentionally excluded.
- This repository is shared as an active project snapshot. Some implementation details, dependency versions, and release workflows may change.
- This is not presented as a fully production-hardened release.

## License

No open-source license has been selected yet. The code is visible for review and portfolio purposes, but reuse rights are not granted until a license is added.
