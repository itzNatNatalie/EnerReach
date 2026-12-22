# EnerReach
Created for **ASEAN Launchpad Academy 2.0** in December 2026, where it won **2nd place**.
EnerReach is a decision-support platform for rural electrification in Sabah, Malaysia. It helps users explore community energy data, screen renewable energy options, and identify places that need further assessment.

## Features

- Interactive Sabah map with village search and filters
- Community profiles linked to published source records
- Categorical screening for solar PV, micro-hydro, hybrid systems, and solar-battery mini-grids
- Community need and implementation-evidence categories
- Community reporting with offline drafts
- Indicative cost and impact calculator using user-supplied assumptions
- English and Bahasa Malaysia interfaces

## Data and limitations

EnerReach queries public layers from the [Sabah RE2 Roadmap energy demand map](https://www.sabahre2roadmap.org/energy-demandmap). Its village classifications and preliminary energy-system categories come from **2022 research** and may not reflect current conditions.

Screening categories are **not engineering feasibility assessments**. Site surveys, community consultation, and qualified engineering review are required before planning a project. The app does not invent village electricity percentages, demand, installation costs, or verified impact figures.

Map tiles are provided by [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Run locally

Requires Node.js and pnpm.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

The map needs access to the Sabah RE2 ArcGIS service. Supabase is optional for browsing, but persistent community reports require Supabase configuration and the migrations in `supabase/migrations`.

## Check the project

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Deploy

Deploy as a **Next.js project** on Vercel. Add the environment variables from `.env.example` in Vercel if using Supabase. Never expose the Supabase service role key in client-side variables.

## Technology

Next.js, React, TypeScript, Tailwind CSS, Leaflet, OpenStreetMap, Recharts, Zod, and Supabase.
```
