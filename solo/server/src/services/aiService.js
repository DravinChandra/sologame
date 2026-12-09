
import { GoogleGenAI } from '@google/genai';

const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error(
      'GEMINI_API_KEY is missing in the server .env file.'
    );

    error.status = 503;
    throw error;
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });
}

export async function generateText({
  systemInstruction,
  contents,
  json = false
}) {
  const ai = getClient();

  const config = {
    systemInstruction,
    temperature: 0.7,
    maxOutputTokens: 1200
  };

  if (json) {
    config.responseMimeType = 'application/json';
  }

  const result = await ai.models.generateContent({
    model: model,
    contents,
    config
  });

  const text = result.text?.trim();

  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  return text;
}

export function safeContext(input = {}) {
  const source =
    input && typeof input === 'object' ? input : {};

  const quests = Array.isArray(source.quests)
    ? source.quests.slice(0, 12)
    : [];

  const attr = Array.isArray(source.attr)
    ? source.attr.slice(0, 6)
    : [];

  return {
    level: Number.isFinite(Number(source.level))
      ? Number(source.level)
      : 1,

    xp: Number.isFinite(Number(source.xp))
      ? Number(source.xp)
      : 0,

    streak: Number.isFinite(Number(source.streak))
      ? Number(source.streak)
      : 0,

    levelProgress:
      source.levelProgress &&
      typeof source.levelProgress === 'object'
        ? {
            into: Number(source.levelProgress.into) || 0,
            next: Number(source.levelProgress.next) || 0
          }
        : undefined,

    attr: attr.map((v) =>
      Math.max(0, Math.min(1000000, Number(v) || 0))
    ),

    quests: quests.map((q) => ({
      title: String(q?.title || '').slice(0, 100),
      difficulty: String(q?.difficulty || '').slice(0, 30),
      status: String(q?.status || '').slice(0, 30),
      xp: Math.max(0, Number(q?.xp) || 0),
      minutes: Math.max(
        0,
        Math.min(600, Number(q?.minutes) || 0)
      )
    }))
  };
}

export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);

    if (!match) {
      throw new Error(
        'AI response was not valid JSON. Please try again.'
      );
    }

    return JSON.parse(match[0]);
  }
}
