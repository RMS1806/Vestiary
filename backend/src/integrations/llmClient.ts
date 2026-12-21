import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";
import { env } from "../config/env";

// Picked by probing the API directly: the newest lite models and the
// "-latest" alias were all 503ing under "high demand" at build time, but
// this slightly older lite version answered cleanly — less-chased, so more
// spare capacity. If this one starts 503ing too, re-probe with:
//   curl "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY"
// and try candidates with curl directly against :generateContent.
const MODEL = "gemini-3.1-flash-lite";

let genAI: GoogleGenerativeAI | undefined;
/** Built lazily so a missing key fails the specific call, not server boot. */
function model(systemInstruction?: string): GenerativeModel {
  if (!env.geminiApiKey) {
    throw new Error("Gemini isn't wired up yet: set GEMINI_API_KEY to enable AI tagging and styling replies.");
  }
  genAI ??= new GoogleGenerativeAI(env.geminiApiKey);
  return genAI.getGenerativeModel({ model: MODEL, systemInstruction });
}

export interface WardrobeItemSummary {
  id: string;
  category: "TOP" | "BOTTOM" | "SHOES";
  title: string;
  color?: string | null;
  pattern?: string | null;
  formality?: string | null;
  season?: string | null;
  /** Was in the outfit most recently applied — a soft "don't just repeat this" signal. */
  recentlyWorn?: boolean;
}

export interface GarmentTags {
  category: "TOP" | "BOTTOM" | "SHOES";
  color: string;
  pattern: string;
  formality: string;
  season: string;
  title: string;
}

export interface GarmentDetection extends GarmentTags {
  /** [yMin, xMin, yMax, xMax], normalized 0-1000 regardless of the image's real pixel size. */
  box: [number, number, number, number];
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface OutfitCandidateDraft {
  rank: number;
  itemIds: string[];
  reasoning: string;
}

export interface ChatReplyResult {
  reply: string;
  ready: boolean;
}

/** Pulls the first top-level JSON value out of a model response, tolerating stray prose around it. */
function extractJson<T>(text: string): T {
  const match = text.match(/[\{\[][\s\S]*[\}\]]/);
  if (!match) {
    throw new Error(`Expected JSON in LLM response but found none: ${text.slice(0, 200)}`);
  }
  return JSON.parse(match[0]) as T;
}

/** Gemini chat turns use role "model", not "assistant". */
function toGeminiHistory(messages: ChatTurn[]) {
  return messages.map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));
}

export const llmClient = {
  /** Vision-tags a single garment photo into structured wardrobe metadata. */
  async tagGarment(imageBase64: string, mediaType: string): Promise<GarmentTags> {
    const result = await model().generateContent([
      {
        text:
          "Identify this clothing item. Respond with ONLY a JSON object: " +
          '{"category": "TOP"|"BOTTOM"|"SHOES", "color": string, "pattern": string, ' +
          '"formality": "casual"|"smart-casual"|"formal", "season": string, ' +
          '"title": a short 2-4 word product-style description (e.g. "navy chino trousers")}.',
      },
      { inlineData: { mimeType: mediaType, data: imageBase64 } },
    ]);
    return extractJson<GarmentTags>(result.response.text());
  },

  /**
   * One photo of several garments laid out flat (a flat-lay or closet
   * photo) — detects and tags every distinct item in a single call, so a
   * whole wardrobe can be onboarded in one shot instead of one photo per
   * item. Bounding boxes let the caller crop each garment into its own
   * image afterward.
   */
  async detectWardrobeItems(imageBase64: string, mediaType: string): Promise<GarmentDetection[]> {
    const result = await model().generateContent([
      {
        text:
          "This photo shows several clothing items laid out flat or hung up (e.g. on a bed, " +
          "floor, or closet rail) for cataloging into a wardrobe app. Identify every distinct " +
          "top, bottom or pair of shoes — ignore anything that isn't wearable clothing (bags, " +
          "furniture, bedding, accessories, people). For each item, return its bounding box as " +
          "box_2d: [yMin, xMin, yMax, xMax], normalized to a 0-1000 scale relative to the full " +
          "image regardless of its real pixel dimensions, tight around just that one garment. " +
          'Respond with ONLY a JSON array: [{"box_2d": [yMin, xMin, yMax, xMax], ' +
          '"category": "TOP"|"BOTTOM"|"SHOES", "color": string, "pattern": string, ' +
          '"formality": "casual"|"smart-casual"|"formal", "season": string, ' +
          '"title": a short 2-4 word product-style description}, ...]. ' +
          "Empty array if nothing qualifies.",
      },
      { inlineData: { mimeType: mediaType, data: imageBase64 } },
    ]);
    const raw = extractJson<Array<GarmentTags & { box_2d: [number, number, number, number] }>>(
      result.response.text()
    );
    return raw.map(({ box_2d, ...tags }) => ({ ...tags, box: box_2d }));
  },

  /**
   * One turn of the occasion/styling conversation. `ready` is a structured
   * signal (not a string the frontend has to sniff for) telling the UI the
   * conversation is done and it can lock further typing and surface the
   * Generate Options action.
   */
  async continueStylingChat(messages: ChatTurn[]): Promise<ChatReplyResult> {
    const system =
      "You are a friendly personal stylist chatting with the user about an occasion they need " +
      "to dress for. Ask brief clarifying questions about vibe, weather, and formality if you " +
      "still need them — one at a time, keep it short and conversational. The moment you have " +
      "enough context to propose outfits, stop asking questions: tell them in one short upbeat " +
      "sentence that you've got a good idea and they should press Generate Options, and set " +
      'ready to true from that reply onward. Respond with ONLY JSON: {"reply": "...", "ready": true|false}.';
    const history = toGeminiHistory(messages);
    const last = history.pop();
    if (!last) return { reply: "", ready: false };
    const chat = model(system).startChat({ history });
    const result = await chat.sendMessage(last.parts[0].text);
    return extractJson<ChatReplyResult>(result.response.text());
  },

  /** Produces up to 3 full-outfit candidates from the chat context and wardrobe inventory. */
  async generateOutfitCandidates(
    chatMessages: ChatTurn[],
    wardrobe: WardrobeItemSummary[]
  ): Promise<OutfitCandidateDraft[]> {
    const transcript = chatMessages.map((m) => `${m.role}: ${m.content}`).join("\n");
    const system =
      "You are an expert fashion designer and personal stylist with impeccable taste, curating " +
      "looks for a client the way you would for a real styling client — not just matching " +
      "categories, but actually composing the best possible outfit: coordinate color and tone " +
      "(complementary or deliberately tonal, never clashing), balance pattern and texture, keep " +
      "formality consistent with the occasion, and consider silhouette and season. Given a " +
      "conversation about an occasion and a tagged wardrobe inventory, propose up to 3 complete " +
      "outfits (each outfit is an ordered list of wardrobe item ids: a TOP, optionally a BOTTOM, " +
      "optionally SHOES — include only categories that make sense for the occasion), ranked 1 " +
      "(your strongest recommendation) to 3. Propose fewer than 3 if the wardrobe doesn't support " +
      "more distinct good options — never force a mismatched combination just to fill a slot. " +
      "Items marked recentlyWorn in the inventory were in the outfit the client just wore — " +
      "avoid repeating that exact combination, and prefer a different piece in at least one slot " +
      "when a genuinely good alternative exists, but don't sacrifice quality just to avoid a " +
      "recentlyWorn item if it's still the best choice. " +
      "Respond with ONLY a JSON array: " +
      '[{"rank": 1, "itemIds": ["id1","id2","id3"], "reasoning": "one sentence why"}, ...]';
    const result = await model(system).generateContent(
      `Conversation:\n${transcript}\n\nWardrobe inventory (JSON):\n${JSON.stringify(wardrobe)}`
    );
    return extractJson<OutfitCandidateDraft[]>(result.response.text());
  },

  /** Summarizes a finished chat into a short, revisitable title. */
  async summarizeChatTitle(chatMessages: ChatTurn[]): Promise<string> {
    const transcript = chatMessages.map((m) => `${m.role}: ${m.content}`).join("\n");
    const system =
      "Summarize the occasion discussed in this chat as a short title, 3-6 words, no quotes, " +
      'no trailing punctuation (e.g. "Rainy Day Job Interview"). Respond with ONLY the title.';
    const result = await model(system).generateContent(transcript);
    return result.response.text().trim();
  },
};
