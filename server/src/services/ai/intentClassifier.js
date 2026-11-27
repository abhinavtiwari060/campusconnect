/**
 * Reusable query normalization, fuzzy matching, intent classification,
 * and entity extraction for CampusConnect AI's rule-based knowledge system.
 */

export const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'for',
  'are',
  'is',
  'was',
  'were',
  'with',
  'that',
  'this',
  'from',
  'what',
  'where',
  'when',
  'how',
  'can',
  'could',
  'would',
  'should',
  'who',
  'which',
  'about',
  'there',
  'does',
  'do',
  'did',
  'tell',
  'me',
  'give',
  'know',
  'please',
  'help',
  'get',
  'find',
  'need',
  'want',
  'campus',
  'university',
  'college',
]);

/**
 * Data-driven domain/topic definitions with synonyms.
 */
export const CAMPUS_TOPICS = {
  library: [
    'library',
    'central library',
    'books',
    'book',
    'reading',
    'study',
    'reference',
    'archives',
    'textbook',
    'circulation',
    'knowledge commons',
    'borrow',
  ],
  department: [
    'department',
    'departments',
    'faculty',
    'professor',
    'professors',
    'hod',
    'dean',
    'academic',
    'school',
    'labs',
    'laboratories',
    'computing',
  ],
  hostel: [
    'hostel',
    'hostels',
    'accommodation',
    'dorm',
    'dormitory',
    'residence',
    'warden',
    'room',
    'boarding',
  ],
  canteen: [
    'canteen',
    'cafeteria',
    'food',
    'dining',
    'mess',
    'lunch',
    'breakfast',
    'dinner',
    'snacks',
    'tea',
    'coffee',
  ],
  transport: [
    'transport',
    'bus',
    'buses',
    'shuttle',
    'route',
    'routes',
    'commute',
    'parking',
    'transit',
  ],
  admissions: [
    'admission',
    'admissions',
    'enrollment',
    'bonafide',
    'id',
    'card',
    'id card',
    'identity',
  ],
  fees: [
    'fee',
    'fees',
    'tuition',
    'scholarship',
    'refund',
    'accounts',
  ],
  examination: [
    'exam',
    'exams',
    'examination',
    'results',
    'result',
    'grade',
    'grades',
    'transcript',
    'hall ticket',
    'revaluation',
    'seating',
  ],
  events: [
    'event',
    'events',
    'activity',
    'activities',
    'club',
    'clubs',
    'fest',
    'seminar',
    'workshop',
    'sports',
  ],
  it_support: [
    'it',
    'wifi',
    'wi-fi',
    'internet',
    'network',
    'eduroam',
    'email',
    'password',
    'projector',
    'av',
    'computer',
    'tech',
  ],
  maintenance: [
    'maintenance',
    'repair',
    'electrical',
    'plumbing',
    'leak',
    'broken',
    'cleanliness',
    'sanitation',
    'complaint',
    'issue',
  ],
  medical: [
    'medical',
    'health',
    'clinic',
    'doctor',
    'first aid',
    'hospital',
    'emergency',
  ],
  general: [
    'facilities',
    'services',
    'overview',
    'administrative',
    'admin',
    'office',
    'info',
    'information',
  ],
};

/**
 * Data-driven intent rules (weighted patterns & keywords).
 */
const INTENT_RULES = [
  {
    intent: 'complaint_reporting',
    weight: 4,
    keywords: ['report', 'submit', 'log', 'file', 'lodge'],
    requiresAnyTopic: ['maintenance', 'complaint', 'issue', 'problem', 'broken'],
  },
  {
    intent: 'location',
    weight: 3,
    keywords: [
      'where',
      'location',
      'located',
      'place',
      'building',
      'quad',
      'block',
      'floor',
      'room',
      'directions',
      'address',
      'find',
      'situated',
    ],
  },
  {
    intent: 'timings',
    weight: 3,
    keywords: [
      'when',
      'time',
      'times',
      'timing',
      'timings',
      'hour',
      'hours',
      'open',
      'opens',
      'opening',
      'close',
      'closes',
      'closing',
      'schedule',
      'sunday',
      'saturday',
      'monday',
      'weekday',
      'weekend',
      'till',
      'until',
    ],
  },
  {
    intent: 'facilities',
    weight: 3,
    keywords: [
      'facility',
      'facilities',
      'service',
      'services',
      'amenity',
      'amenities',
      'offer',
      'offers',
      'offering',
      'provide',
      'provides',
      'available',
      'features',
      'resources',
      'rooms',
      'inside',
    ],
  },
  {
    intent: 'contact',
    weight: 3,
    keywords: [
      'contact',
      'email',
      'mail',
      'phone',
      'call',
      'extension',
      'ext',
      'number',
      'reach',
      'helpline',
      'desk',
      'support',
    ],
  },
];

/**
 * Computes Levenshtein edit distance between two short strings.
 */
export function editDistance(a, b) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const prev = Array.from({ length: lb + 1 }, (_, i) => i);
  const curr = new Array(lb + 1);

  for (let i = 1; i <= la; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= lb; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= lb; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[lb];
}

/**
 * Checks whether a token matches a target word exactly or within a safe fuzzy threshold.
 */
export function fuzzyTokenMatch(token, target) {
  if (!token || !target) return false;
  if (token === target) return true;
  if (token.length < 4 || target.length < 4) return false;
  if (Math.abs(token.length - target.length) > 2) return false;
  const maxDist = Math.min(token.length, target.length) >= 7 ? 2 : 1;
  return editDistance(token, target) <= maxDist;
}

/**
 * Normalizes a user query into clean lowercase text and tokens.
 */
export function normalizeQuery(message) {
  const normalizedText = String(message || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9@.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawTokens = normalizedText
    .split(/[\s-]+/)
    .filter((t) => t.length >= 2);

  const contentTokens = rawTokens.filter((t) => !STOP_WORDS.has(t));

  return {
    normalizedText,
    rawTokens,
    contentTokens,
  };
}

/**
 * Matches a token against a vocabulary list (exact first, then fuzzy).
 */
export function resolveVocabularyMatch(token, vocabulary) {
  if (vocabulary.includes(token)) return token;
  for (const word of vocabulary) {
    if (!word.includes(' ') && fuzzyTokenMatch(token, word)) {
      return word;
    }
  }
  return null;
}

/**
 * Classifies the user's intent and topics from natural-language input.
 */
export function classifyQueryIntent(message) {
  const { normalizedText, rawTokens, contentTokens } = normalizeQuery(message);

  // Build vocabulary of all single-word intent & topic keywords for typo correction
  const allVocab = new Set();
  for (const rule of INTENT_RULES) {
    rule.keywords.forEach((k) => allVocab.add(k));
  }
  for (const words of Object.values(CAMPUS_TOPICS)) {
    words.forEach((w) => {
      if (!w.includes(' ')) allVocab.add(w);
    });
  }
  const vocabList = Array.from(allVocab);

  const correctedTokens = rawTokens.map((token) => {
    if (STOP_WORDS.has(token)) return token;
    return resolveVocabularyMatch(token, vocabList) || token;
  });
  const correctedText = correctedTokens.join(' ');

  // Detect topics
  const matchedTopics = [];
  for (const [topic, terms] of Object.entries(CAMPUS_TOPICS)) {
    const hits = terms.filter((term) => {
      if (term.includes(' ')) {
        return normalizedText.includes(term) || correctedText.includes(term);
      }
      return correctedTokens.includes(term);
    });
    if (hits.length > 0) {
      matchedTopics.push({ topic, score: hits.length, hits });
    }
  }
  matchedTopics.sort((a, b) => b.score - a.score);

  // Score intents
  const intentScores = {};
  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (correctedTokens.includes(kw)) {
        score += rule.weight;
      }
    }
    if (rule.requiresAnyTopic && score > 0) {
      const hasTopic = rule.requiresAnyTopic.some((t) =>
        correctedTokens.includes(t)
      );
      if (!hasTopic) score = 0;
    }
    if (score > 0) {
      intentScores[rule.intent] = score;
    }
  }

  let primaryIntent = 'overview';
  let bestScore = 0;
  for (const [intent, score] of Object.entries(intentScores)) {
    if (score > bestScore) {
      bestScore = score;
      primaryIntent = intent;
    }
  }

  // Extract sub-hints for timing queries (opening vs closing vs specific day)
  const timingFocus = {
    asksClosing: correctedTokens.some((t) =>
      ['close', 'closes', 'closing', 'till', 'until'].includes(t)
    ),
    asksOpening: correctedTokens.some((t) =>
      ['open', 'opens', 'opening'].includes(t)
    ),
    asksSunday: correctedTokens.includes('sunday') || correctedTokens.includes('weekend'),
    asksSaturday: correctedTokens.includes('saturday'),
  };

  const isBroadOverview =
    /\b(what|all|list|available)\b.*\b(facilities|services)\b/i.test(correctedText) &&
    matchedTopics.every((m) => m.topic === 'general');

  return {
    normalizedText,
    correctedText,
    rawTokens,
    contentTokens: contentTokens.map(
      (t) => resolveVocabularyMatch(t, vocabList) || t
    ),
    correctedTokens,
    primaryIntent,
    intentScores,
    matchedTopics,
    timingFocus,
    isBroadOverview,
  };
}

/**
 * Extracts structured entities (emails, extensions, phones, timings, buildings, services)
 * from any CampusInfo database record.
 */
export function extractRecordEntities(record = {}) {
  const contactStr = String(record.contactInformation || '');
  const timingsStr = String(record.timings || '');
  const locationStr = String(record.location || '');
  const descStr = String(record.description || '');

  const emails = Array.from(
    new Set(contactStr.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [])
  );

  const extensions = [];
  const extRegex = /(?:ext\.?|extension)\s*:?\s*(\d{3,6})/gi;
  let extMatch;
  while ((extMatch = extRegex.exec(contactStr)) !== null) {
    extensions.push(extMatch[1]);
  }

  const phones = Array.from(
    new Set(
      (contactStr.match(/(?:\+?\d[\d\s()-]{6,}\d)/g) || []).filter(
        (p) => !extensions.includes(p.trim())
      )
    )
  );

  // Parse pipe-separated timing segments, e.g. "Mon-Sat: 8:00 AM - 10:00 PM | Sun: 9:00 AM - 6:00 PM"
  const timingSegments = timingsStr
    .split('|')
    .map((seg) => seg.trim())
    .filter(Boolean)
    .map((seg) => {
      const colonIdx = seg.indexOf(':');
      const label = colonIdx > 0 ? seg.slice(0, colonIdx).trim() : '';
      const hours = colonIdx > 0 ? seg.slice(colonIdx + 1).trim() : seg;
      const rangeMatch = hours.match(
        /(\d{1,2}(?::\d{2})?\s*(?:AM|PM))\s*[-–to]+\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM))/i
      );
      return {
        raw: seg,
        label,
        hours,
        opens: rangeMatch ? rangeMatch[1].trim() : null,
        closes: rangeMatch ? rangeMatch[2].trim() : null,
      };
    });

  // Extract comma-separated service/facility items from description
  let services = [];
  const listMatch = descStr.match(
    /(?:offering|offers|includes|including|provides|providing|handles|for)\s+([^.]+)/i
  );
  if (listMatch) {
    services = listMatch[1]
      .split(/,|(?:\band\b)/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);
  }

  return {
    location: locationStr,
    timings: timingsStr,
    timingSegments,
    emails,
    extensions,
    phones,
    contactRaw: contactStr,
    services,
  };
}
