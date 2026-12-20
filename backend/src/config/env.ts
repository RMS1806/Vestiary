function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

// Clothsy, Gemini and Blob are optional at boot: without them the server
// still starts (wardrobe/chat CRUD and auth all work), and only the specific
// AI-tagging, styling-reply, try-on-render or photo-upload calls that need a
// given key fail at call time with a clear "not configured" error.
export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  demo: {
    username: process.env.DEMO_USERNAME ?? "judge",
    password: process.env.DEMO_PASSWORD ?? "vestiary2026",
    authToken: process.env.DEMO_AUTH_TOKEN ?? "vestiary-demo-session",
  },
  clothsy: {
    apiKey: process.env.CLOTHSY_API_KEY,
    baseUrl: process.env.CLOTHSY_BASE_URL ?? "https://api.clothsyai.fabricvton.com/api/v1",
  },
  geminiApiKey: process.env.GEMINI_API_KEY,
  blobReadWriteToken: process.env.BLOB_READ_WRITE_TOKEN,
};
