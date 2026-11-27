const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'are',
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
  'about',
  'there',
  'available',
  'campus',
  'university',
  'please',
  'help',
  'get',
  'find',
  'need',
]);

const QUERY_EXPANSIONS = {
  library: ['library', 'books', 'reading', 'study'],
  exam: ['examination', 'exam', 'hall', 'ticket', 'grade', 'transcript'],
  examination: ['examination', 'exam', 'results'],
  id: ['id', 'card', 'administrative', 'identity', 'records'],
  card: ['id', 'card', 'administrative'],
  wifi: ['it', 'support', 'network', 'eduroam'],
  internet: ['it', 'support', 'network'],
  it: ['it', 'support', 'network', 'computer'],
  computer: ['computer', 'laboratories', 'labs'],
  lab: ['computer', 'laboratories', 'labs'],
  labs: ['computer', 'laboratories', 'labs'],
  maintenance: ['maintenance', 'facilities', 'repair', 'electrical', 'plumbing'],
  report: ['maintenance', 'complaint', 'report'],
  issue: ['maintenance', 'complaint', 'repair'],
  fee: ['accounts', 'fee', 'tuition', 'refund'],
  fees: ['accounts', 'fee', 'tuition'],
  accounts: ['accounts', 'fee'],
  health: ['medical', 'health', 'facilities'],
  medical: ['medical', 'health', 'facilities'],
  cafeteria: ['cafeteria', 'facilities'],
  sports: ['sports', 'facilities'],
};

function tokenizeQuery(message) {
  const rawTokens = String(message || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  const expanded = new Set(rawTokens);
  for (const token of rawTokens) {
    const aliases = QUERY_EXPANSIONS[token];
    if (aliases) {
      aliases.forEach((alias) => expanded.add(alias));
    }
  }
  return Array.from(expanded);
}

/**
 * Retrieves the most relevant CampusInfo records for a student question.
 */
export function retrieveRelevantCampusInfo({ message = '', campusInfoList = [] }) {
  if (!Array.isArray(campusInfoList) || campusInfoList.length === 0) {
    return [];
  }

  const lowerMsg = String(message).toLowerCase();
  const isBroadOverviewQuery =
    lowerMsg.includes('what facilities') ||
    lowerMsg.includes('all facilities') ||
    lowerMsg.includes('services available') ||
    lowerMsg.includes('campus services');

  if (isBroadOverviewQuery) {
    return campusInfoList.slice(0, 8);
  }

  const tokens = tokenizeQuery(message);
  if (tokens.length === 0) {
    return [];
  }

  const scored = campusInfoList
    .map((item) => {
      const titleAndCat = `${item.title || ''} ${item.category || ''}`;
      const bodyFields = `${item.description || ''} ${item.location || ''} ${item.timings || ''} ${item.contactInformation || ''}`;

      let score = 0;
      for (const token of tokens) {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (regex.test(titleAndCat)) score += 3;
        else if (regex.test(bodyFields)) score += 1;
      }

      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((entry) => entry.item);

  return scored;
}
