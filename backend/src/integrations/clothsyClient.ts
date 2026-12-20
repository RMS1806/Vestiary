import { randomUUID } from "node:crypto";
import { env } from "../config/env";

export class ClothsyApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
    this.name = "ClothsyApiError";
  }
}

export interface CreateTryOnParams {
  personImageUrl?: string;
  personImageId?: string;
  garmentImageUrl?: string;
  garmentImageId?: string;
  title?: string;
  consent: true;
}

export interface TryOnResult {
  id: string;
  status: "pending" | "success" | "failed";
  resultUrl?: string;
  /** Present only when status is "failed" — the real reason, otherwise swallowed. */
  message?: string;
}

export interface UploadedImage {
  id: string;
}

// NOTE: the exact shape of GET /account wasn't published in the hackathon
// resources at build time. `credits` is our best-effort read of the balance
// field; confirm the real field name against the live response the first
// time this is called and adjust if it differs.
export interface AccountInfo {
  credits: number;
  [key: string]: unknown;
}

const BASE_URL = env.clothsy.baseUrl;

async function clothsyFetch<T>(path: string, init: RequestInit): Promise<T> {
  if (!env.clothsy.apiKey) {
    throw new ClothsyApiError(
      "not_configured",
      "Clothsy isn't wired up yet: set CLOTHSY_API_KEY to enable try-on renders.",
      503
    );
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.clothsy.apiKey}`,
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
    throw new ClothsyApiError(
      body.code ?? "unknown_error",
      body.error ?? `Clothsy API request failed with status ${res.status}`,
      res.status
    );
  }

  return res.json() as Promise<T>;
}

export const clothsyClient = {
  /** POST /images — upload a photo, get back a 24h-valid image id. */
  async uploadImage(fileBuffer: Buffer, contentType: string): Promise<UploadedImage> {
    const form = new FormData();
    form.append("file", new Blob([fileBuffer], { type: contentType }));
    return clothsyFetch<UploadedImage>("/images", {
      method: "POST",
      body: form,
    });
  },

  /** POST /tryons (sync) — composite one garment onto a person, wait for the result. */
  async createTryOnSync(params: CreateTryOnParams): Promise<TryOnResult> {
    return clothsyFetch<TryOnResult>("/tryons/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
      body: JSON.stringify(params),
    });
  },

  /** POST /tryons (async) — start a render, returns immediately with status "pending". */
  async createTryOnAsync(params: CreateTryOnParams): Promise<TryOnResult> {
    return clothsyFetch<TryOnResult>("/tryons", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
      body: JSON.stringify(params),
    });
  },

  /** GET /tryons/{id} — poll an async try-on until status is success or failed. */
  async getTryOn(id: string): Promise<TryOnResult> {
    return clothsyFetch<TryOnResult>(`/tryons/${id}`, { method: "GET" });
  },

  /** GET /account — check remaining credit balance before starting a render chain. */
  async getAccount(): Promise<AccountInfo> {
    return clothsyFetch<AccountInfo>("/account", { method: "GET" });
  },
};
