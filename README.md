# 5pctclub

An AI engineering learning platform — system design, backend engineering,
AI engineering, distributed systems, databases, and interview prep,
taught through relatable real-world scenarios instead of definitions.

See `docs/PRODUCT_SPEC.md` for the full product vision, `docs/ARCHITECTURE.md`
for tech decisions, `docs/ROADMAP.md` for what's built vs. pending, and
`docs/CONTENT_GUIDELINES.md` for the content pedagogy rule (every lesson
opens with a scenario, not a definition — read this before writing content).

## Setup

Requires Node 20+, PostgreSQL running locally.

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL at minimum
createdb pctclub_dev         # or whatever DB name you put in .env
npm run db:migrate           # applies prisma/migrations
npm run db:seed              # loads demo content
npm run dev
```

Visit `http://localhost:3000`. Sign up at `/signup`, then `/learn` for the
seeded lessons or `/dashboard`.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` / `npm run start` — production build/run
- `npm run lint` — ESLint
- `npm run db:migrate` — run Prisma migrations
- `npm run db:seed` — load demo content (`prisma/seed.ts`)
- `npm run db:studio` — Prisma Studio (browse the database)
