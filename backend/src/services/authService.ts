import { env } from "../config/env";

export const authService = {
  /** Single hardcoded demo account — no user accounts, no password hashing. */
  login(username: string, password: string): string | null {
    if (username === env.demo.username && password === env.demo.password) {
      return env.demo.authToken;
    }
    return null;
  },

  verifyToken(token: string | undefined): boolean {
    return Boolean(token) && token === env.demo.authToken;
  },
};
