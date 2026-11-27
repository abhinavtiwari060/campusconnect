import {
  CAMPUS_TOPICS,
  STOP_WORDS,
  classifyQueryIntent,
  fuzzyTokenMatch,
} from './intentClassifier.js';

const TOPIC_TO_RECORD_TERMS = {
  library: ['library', 'books', 'reading', 'study', 'knowledge commons'],
  department: ['department', 'computer', 'laboratories', 'labs', 'administration'],
  hostel: ['hostel', 'accommodation', 'dormitory', 'residence'],
  canteen: ['cafeteria', 'canteen', 'food', 'dining'],
  transport: ['transport', 'bus', 'shuttle', 'parking'],
  admissions: ['administrative', 'student id', 'enrollment', 'bonafide'],
  fees: ['accounts', 'fee', 'tuition', 'scholarship', 'refund'],
  examination: ['examination', 'exam', 'grade', 'transcript', 'hall ticket'],
  events: ['events', 'activity', 'sports', 'student activity'],
  it_support: ['it support', 'network', 'wi-fi', 'eduroam', 'projector', 'email'],
  maintenance: ['maintenance', 'facilities', 'electrical', 'plumbing', 'sanitation'],
  medical: ['medical', 'health', 'first-aid', 'emergency'],
  general: ['facilities', 'campus'],
};

function expandQueryTokens(classification) {
  const tokens = new Set(
    classification.correctedTokens.filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
  );

  for (const { topic } of classification.matchedTopics) {
    const topicTerms = CAMPUS_TOPICS[topic] || [];
    const recordTerms = TOPIC_TO_RECORD_TERMS[topic] || [];
    for (const term of [...topicTerms, ...recordTerms]) {
      term
        .toLowerCase()
        .split(/\s+/)
        .forEach((w) => {
          if (w.length >= 2 && !STOP_WORDS.has(w)) tokens.add(w);
        });
    }
  }

  return Array.from(tokens);
}

/**
 * Retrieves the most relevant CampusInfo records for a student question
 * using normalized tokens, synonyms, and fuzzy matching.
 */
export function retrieveRelevantCampusInfo({ message = '', campusInfoList = [] }) {
  if (!Array.isArray(campusInfoList) || campusInfoList.length === 0) {
    return [];
  }

  const classification = classifyQueryIntent(message);
  if (classification.isBroadOverview) {
    return campusInfoList.slice(0, 8);
  }

  const directTokens = new Set(
    classification.contentTokens.filter((t) => t.length >= 2)
  );
  const tokens = expandQueryTokens(classification);
  if (tokens.length === 0) {
    return [];
  }

  const scored = campusInfoList
    .map((item) => {
      const titleAndCat = `${item.title || ''} ${item.category || ''}`.toLowerCase();
      const bodyFields = `${item.description || ''} ${item.location || ''} ${item.timings || ''} ${item.contactInformation || ''}`.toLowerCase();

      const titleWords = titleAndCat.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
      const bodyWords = bodyFields.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

      let score = 0;
      for (const token of tokens) {
        const isDirect = directTokens.has(token);
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const exactRegex = new RegExp(`\\b${escaped}\\b`, 'i');

        if (exactRegex.test(titleAndCat)) {
          score += isDirect ? 5 : 2.5;
        } else if (titleWords.some((w) => fuzzyTokenMatch(token, w))) {
          score += isDirect ? 3.5 : 2;
        } else if (exactRegex.test(bodyFields)) {
          score += isDirect ? 2 : 1;
        } else if (bodyWords.some((w) => fuzzyTokenMatch(token, w))) {
          score += isDirect ? 1.5 : 0.75;
        }
      }

      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return [];
  }

  const topScore = scored[0].score;
  // Filter out weak incidental matches when there is a strong primary match
  const filtered =
    topScore >= 6
      ? scored.filter((entry) => entry.score >= topScore * 0.45)
      : scored;

  return filtered.slice(0, 4).map((entry) => entry.item);
}
