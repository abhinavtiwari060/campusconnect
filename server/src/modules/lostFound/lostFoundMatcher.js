import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';

const MATCH_DISCLAIMER =
  'AI-suggested possible match only (unconfirmed). Verify ownership details in person before handoff.';

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
}

export function ruleBasedMatchItems({ targetItem, candidateItems = [] }) {
  const targetTokens = new Set([
    ...tokenize(targetItem.itemName),
    ...tokenize(targetItem.description),
  ]);

  const scored = candidateItems
    .map((candidate) => {
      const candidateTokens = new Set([
        ...tokenize(candidate.itemName),
        ...tokenize(candidate.description),
      ]);

      let sharedCount = 0;
      for (const token of targetTokens) {
        if (candidateTokens.has(token)) sharedCount += 1;
      }

      const sameCategory =
        targetItem.category &&
        candidate.category &&
        targetItem.category === candidate.category;
      const sameLocation =
        targetItem.location &&
        candidate.location &&
        targetItem.location.toLowerCase() === candidate.location.toLowerCase();

      let score = sharedCount * 0.22;
      if (sameCategory) score += 0.25;
      if (sameLocation) score += 0.2;

      const confidence = Math.round(Math.min(0.95, score) * 100) / 100;

      const reasons = [];
      if (sharedCount > 0) reasons.push(`${sharedCount} shared item keyword(s)`);
      if (sameCategory) reasons.push(`same category (${candidate.category})`);
      if (sameLocation) reasons.push(`same location (${candidate.location})`);

      return {
        candidateId: candidate._id,
        itemName: candidate.itemName,
        itemType: candidate.itemType,
        category: candidate.category,
        location: candidate.location,
        description: candidate.description,
        imageUrl: candidate.imageUrl || '',
        confidence,
        confirmed: false,
        statusLabel: 'Suggested Match (Unconfirmed)',
        reason:
          reasons.length > 0
            ? `Rule-based similarity: ${reasons.join(', ')}.`
            : 'Low similarity.',
        disclaimer: MATCH_DISCLAIMER,
      };
    })
    .filter((m) => m.confidence >= 0.25)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3);

  return {
    matches: scored,
    source: 'rule-based',
    disclaimer: MATCH_DISCLAIMER,
    notice: 'Rule-based smart matching used.',
  };
}

export async function findSmartLostFoundMatches(
  { targetItem, candidateItems = [] },
  options = {}
) {
  const { clientOverride = null } = options;

  if (!Array.isArray(candidateItems) || candidateItems.length === 0) {
    return {
      matches: [],
      source: 'rule-based',
      disclaimer: MATCH_DISCLAIMER,
      notice: 'No opposite-type open listings available to compare.',
    };
  }

  const client =
    clientOverride || (env.geminiApiKey ? new GoogleGenAI({ apiKey: env.geminiApiKey }) : null);

  if (!client) {
    return ruleBasedMatchItems({ targetItem, candidateItems });
  }

  const candidateList = candidateItems.slice(0, 15).map((item) => ({
    id: String(item._id),
    itemName: item.itemName,
    category: item.category,
    location: item.location,
    description: item.description,
  }));

  const prompt = [
    'You are a university Lost & Found matching helper.',
    'Compare the TARGET item against CANDIDATE items using itemName, description, category, and location.',
    'Return ONLY valid JSON: {"matches": [{"id": string, "confidence": number, "reason": string}]}',
    'Rules:',
    '- Return at most 3 plausible matches with confidence between 0.35 and 0.95.',
    '- NEVER state that a match is confirmed or verified.',
    '- Only cite details present in the listings.',
    `TARGET: ${JSON.stringify({
      itemType: targetItem.itemType,
      itemName: targetItem.itemName,
      category: targetItem.category,
      location: targetItem.location,
      description: targetItem.description,
    })}`,
    `CANDIDATES: ${JSON.stringify(candidateList)}`,
  ].join('\n');

  try {
    const response = await client.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const raw = (response?.text || '')
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed?.matches)) {
      throw new Error('Invalid AI matches payload.');
    }

    const byId = new Map(candidateItems.map((c) => [String(c._id), c]));
    const normalizedMatches = parsed.matches
      .map((m) => {
        const candidate = byId.get(String(m.id));
        if (!candidate) return null;
        const conf = Number(m.confidence);
        return {
          candidateId: candidate._id,
          itemName: candidate.itemName,
          itemType: candidate.itemType,
          category: candidate.category,
          location: candidate.location,
          description: candidate.description,
          imageUrl: candidate.imageUrl || '',
          confidence: Number.isFinite(conf)
            ? Math.round(Math.min(0.95, Math.max(0.1, conf)) * 100) / 100
            : 0.5,
          confirmed: false,
          statusLabel: 'Suggested Match (Unconfirmed)',
          reason:
            typeof m.reason === 'string' && m.reason.trim()
              ? m.reason.trim().slice(0, 260)
              : 'Similar item attributes detected.',
          disclaimer: MATCH_DISCLAIMER,
        };
      })
      .filter(Boolean)
      .slice(0, 3);

    return {
      matches: normalizedMatches,
      source: 'gemini',
      disclaimer: MATCH_DISCLAIMER,
      notice: `Matched using ${env.geminiModel} (suggestions require physical verification).`,
    };
  } catch (error) {
    console.warn(`[lost-found] Falling back to rule-based matching: ${error.message}`);
    return ruleBasedMatchItems({ targetItem, candidateItems });
  }
}
