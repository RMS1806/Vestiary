# Vestiary frontend

The Vestiary web app, built with React, TypeScript, Vite and Tailwind CSS. Full setup is in the [main README](../README.md).

| Command | What it does |
|---|---|
| `npm run dev` | Start the app on `http://localhost:5173` |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run the linter |

`VITE_API_URL` sets the backend address and must include `/api`. Without it, the app uses `http://localhost:4000/api`.

`vercel.json` sends every page address to `index.html`, so refreshing or opening a direct link works.
