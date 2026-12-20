import "dotenv/config";
import { app } from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`ai-wardrobe-stylist backend listening on port ${env.port}`);
});
