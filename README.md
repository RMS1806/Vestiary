# Vestiary

A stylist for the wardrobe you already own. Photograph your clothes, describe where you're going, and see complete outfits on your own photo before you get dressed.

Built for HackTheFashion Global '26, **Styling & Wardrobe** track, on the Clothsy AI Virtual Try-On API.

**Live app:** https://vestiary-chi.vercel.app

**Testing access:** username `judge`, password `vestiary2026`. The first request can take around 15 seconds while the server wakes up.

## What it does

- **Add clothes** one at a time, or lay several out and import them from one photo. Each piece is found, cropped and tagged, and you review it before anything is saved.
- **Describe the occasion** in a chat. The stylist asks for whatever it still needs to know.
- **See up to three outfits** made from your own clothes, rendered on your own photo, each with the reason it works.
- **Swap one piece** without starting the whole look again.
- **Know your closet.** The wardrobe page counts the outfits you can make and names the category holding you back.
- **Keep the good ones** in a lookbook. Pieces you just wore are marked, and the stylist leans towards something different next time.

## How it uses the Clothsy API

Clothsy puts one garment on a person per call, so a full outfit is a chain: the result of the first render becomes the person image for the second, and so on.

Three outfits can mean nine renders, and each one costs time and a credit. Vestiary keeps that down in two ways:

1. **Every step is cached.** The key is the person photo plus the ordered list of garments applied so far, so outfits that begin the same way share those renders.
2. **Garment order is chosen to reuse the cache.** Before rendering, the server checks every possible order of an outfit's garments and picks the one with the longest run of finished steps.

In one real chat, three outfits needed nine garment renders. Eight were already cached and one was new.

It also polls when a render outlasts the synchronous call, copies results to permanent storage because Clothsy's links expire, and stops suggesting a garment after two failed renders.

The code is in [`tryOnService.ts`](backend/src/services/tryOnService.ts), [`stylingAgentService.ts`](backend/src/services/stylingAgentService.ts) and [`clothsyClient.ts`](backend/src/integrations/clothsyClient.ts).

## Tech stack

| Part | Built with |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, Motion |
| Backend | Node.js, Express, TypeScript, Prisma |
| Database | PostgreSQL on Neon |
| Try-on | Clothsy AI Virtual Try-On API |
| Tagging, chat and outfit selection | Google Gemini |
| Images | Vercel Blob, sharp |
| Hosting | Vercel (frontend), Render (backend) |

## Run it locally

You need Node.js 22 or newer, a PostgreSQL database (a free Neon one works), and keys for Clothsy, Gemini and Vercel Blob. The server starts without those three keys, but the features that use them return an error until they are set.

**1. Get the code**

```bash
git clone https://github.com/RMS1806/Vestiary.git
cd Vestiary
```

**2. Start the backend**

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

| Variable | What it is |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `CLOTHSY_API_KEY` | Clothsy API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token |

The other values already have working defaults. Then create the tables and start the server:

```bash
npx prisma migrate deploy
npm run dev
```

The API runs on `http://localhost:4000`.

**3. Start the frontend** in a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the testing access above.

**4. Try it:** add a full-body photo under Wardrobe > Photos, add a few tops, bottoms and shoes, then start a chat.

## Deploying

- **Backend:** root directory `backend`, build command `npm install && npm run build`, start command `npm start`, with the variables above.
- **Frontend:** root directory `frontend`, with `VITE_API_URL` set to the backend address including `/api`. It is read at build time, so redeploy after changing it.

API keys stay on the server and are never sent to the browser.

## Project layout

```
backend/    API, styling logic, render chain and cache
frontend/   the Vestiary web app
website/    a separate static page about the project
```

## Licence

[MIT](LICENSE). Third-party photos, icons and design assets under `website/assets` keep their own licences, listed in the credit files beside them.
