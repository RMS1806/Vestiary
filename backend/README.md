# ai-wardrobe-stylist backend

Service / Repository / Controller backend for the AI wardrobe stylist.

## Layout

```
src/
  controllers/   thin HTTP handlers, no business logic
  services/       business logic (tagging, styling agent, try-on chaining, caching, credits)
  repositories/   pure data access via Prisma, no business logic
  integrations/   external clients: Clothsy API, Gemini (LLM), Vercel Blob, Prisma
  routes/         Express route wiring
  middleware/     upload handling, async error forwarding, error responses
  config/         env var loading/validation
prisma/
  schema.prisma   data model (Postgres)
```

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in real values:
   - `DATABASE_URL` — a Neon (or any) Postgres connection string
   - `CLOTHSY_API_KEY` — from the hackathon credit-request form
   - `GEMINI_API_KEY` — for garment tagging + the styling agent
   - `BLOB_READ_WRITE_TOKEN` — from a Vercel Blob store
3. `npm run prisma:migrate` — creates the tables in your Postgres instance
4. `npm run dev` — starts the API on `http://localhost:4000`

## API surface

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/person-photos` | upload a person reference photo |
| GET | `/api/person-photos` | list person photos |
| POST | `/api/wardrobe-items` | upload + auto-tag a garment photo |
| GET | `/api/wardrobe-items?category=TOP\|BOTTOM\|SHOES` | list wardrobe items |
| DELETE | `/api/wardrobe-items/:id` | remove a wardrobe item |
| POST | `/api/chats` | start a new styling chat |
| GET | `/api/chats` | list past chats |
| GET | `/api/chats/:id` | get one chat with messages + candidates |
| POST | `/api/chats/:id/messages` | post a user message, get the agent's reply |
| POST | `/api/chats/:chatId/generate-options` | `{ personPhotoId }` → generates up to 3 outfit candidates, renders the top one |
| POST | `/api/outfits/candidates/:candidateId/render` | lazily render a candidate (on shuffle) |
| POST | `/api/chats/:chatId/candidates/:candidateId/apply` | mark a candidate as the chat's final outfit |
| GET | `/api/account/balance` | remaining Clothsy credits |

## Notes

- No auth — single-user demo app per the hackathon's own testing-access rules.
- Try-on renders are chained one garment at a time (Clothsy composites one garment per call) and
  cached per prefix step in `TryOnRenderStep`, so repeated or overlapping combos across candidates
  never re-spend credits.
- Clothsy's `resultUrl` expires after ~24h — every successful render is re-hosted in Vercel Blob
  immediately so saved outfits stay viewable.
