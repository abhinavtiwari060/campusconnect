import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} from '../../constants/campusConstants.js';

const CATEGORY_TO_DEPARTMENT = {
  Electrical: 'Electrical Maintenance',
  'Classroom Equipment': 'IT Support',
  'Internet and Wi-Fi': 'IT Support',
  Plumbing: 'Plumbing & Utilities',
  Cleanliness: 'Housekeeping & Sanitation',
  Infrastructure: 'Campus Infrastructure',
  Other: 'General Administration',
};

const CATEGORY_ACTIONS = {
  Electrical: 'Inspect electrical panel, wiring, and fixtures with safety lockout.',
  'Classroom Equipment': 'Inspect classroom projector, display cables, and AV hardware.',
  'Internet and Wi-Fi': 'Check access point status, switch uplink, and campus network logs.',
  Plumbing: 'Inspect water lines, valves, and drainage for leaks or blockages.',
  Cleanliness: 'Dispatch housekeeping crew for cleaning and sanitization.',
  Infrastructure: 'Schedule structural or facility inspection and repair.',
  Other: 'Review complaint details and route to the appropriate campus team.',
};

const KEYWORD_CATEGORY_RULES = [
  {
    category: 'Classroom Equipment',
    keywords: ['projector', 'hdmi', 'podium', 'smartboard', 'microphone', 'speaker', 'screen', 'whiteboard', 'chair', 'desk'],
  },
  {
    category: 'Internet and Wi-Fi',
    keywords: ['wifi', 'wi-fi', 'internet', 'network', 'router', 'lan', 'eduroam', 'ethernet', 'bandwidth'],
  },
  {
    category: 'Electrical',
    keywords: ['light', 'lamp', 'bulb', 'led', 'power', 'outage', 'socket', 'switch', 'spark', 'short circuit', 'wiring', 'fan', 'ac', 'air conditioning'],
  },
  {
    category: 'Plumbing',
    keywords: ['water', 'leak', 'pipe', 'tap', 'sink', 'toilet', 'drain', 'cooler', 'faucet', 'water overflow'],
  },
  {
    category: 'Cleanliness',
    keywords: ['clean', 'trash', 'garbage', 'smell', 'odor', 'washroom', 'dust', 'spill', 'pest', 'dirty', 'sanitation', 'overflowing'],
  },
  {
    category: 'Infrastructure',
    keywords: ['wall', 'ceiling', 'roof', 'door', 'window', 'stair', 'floor', 'crack', 'railing', 'ramp', 'building', 'elevator'],
  },
];

const CRITICAL_KEYWORDS = [
  'fire',
  'smoke',
  'sparking',
  'electric shock',
  'short circuit',
  'gas leak',
  'collapse',
  'live wire',
  'flooding',
];

const HIGH_KEYWORDS = [
  'offline',
  'outage',
  'not working',
  'no power',
  'no water',
  'leaking',
  'dripping',
  'broken',
  'unsafe',
];

function deriveFallbackTitle(title, description, category) {
  if (title && title.trim().length >= 3) {
    return title.trim().slice(0, 120);
  }
  const firstSentence = String(description || '')
    .split(/[.!?\n]/)[0]
    .trim();
  if (firstSentence.length >= 5) {
    return firstSentence.length > 72
      ? `${firstSentence.slice(0, 69).trim()}...`
      : firstSentence;
  }
  return `${category} issue reported`;
}

function matchesKeyword(text, keyword) {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

export function analyzeComplaintFallback({
  title = '',
  description = '',
  category = '',
  location = '',
  hasImage = false,
  errorType = 'not_configured',
  notice = 'Rule-based analysis used because Gemini AI is unavailable.',
  quotaExhausted = false,
}) {
  const combined = `${title} ${description} ${location}`.toLowerCase();

  let resolvedCategory = COMPLAINT_CATEGORIES.includes(category) ? category : '';
  const matchedKeywords = [];

  if (!resolvedCategory) {
    let bestScore = 0;
    let bestHits = [];

    for (const rule of KEYWORD_CATEGORY_RULES) {
      const hits = rule.keywords.filter((kw) => matchesKeyword(combined, kw));
      if (hits.length > bestScore) {
        bestScore = hits.length;
        resolvedCategory = rule.category;
        bestHits = hits.slice(0, 3);
      }
    }

    matchedKeywords.push(...bestHits);
  }

  if (!resolvedCategory) {
    resolvedCategory = 'Other';
  }

  // Conservative rule-based priority assignment
  let priority = 'Medium';
  if (CRITICAL_KEYWORDS.some((kw) => matchesKeyword(combined, kw))) {
    priority = 'Critical';
  } else if (HIGH_KEYWORDS.some((kw) => matchesKeyword(combined, kw))) {
    priority = 'High';
  } else if (matchesKeyword(combined, 'minor') || matchesKeyword(combined, 'request')) {
    priority = 'Low';
  }

  if (!COMPLAINT_PRIORITIES.includes(priority)) {
    priority = 'Medium';
  }

  const department = CATEGORY_TO_DEPARTMENT[resolvedCategory] || 'General Administration';
  const generatedTitle = deriveFallbackTitle(title, description, resolvedCategory);
  const summaryText =
    description.trim().length > 140
      ? `${description.trim().slice(0, 137)}...`
      : description.trim() || `${resolvedCategory} complaint at ${location || 'campus'}.`;

  const imageNote = hasImage
    ? ' An image was attached, but visual inspection requires Gemini AI vision.'
    : '';
  const reasonDetail =
    matchedKeywords.length > 0
      ? `Rule-based analysis matched keywords (${matchedKeywords.join(', ')}) indicating a ${resolvedCategory} issue with ${priority} priority.${imageNote}`
      : `Rule-based analysis assigned a conservative ${priority} priority under ${resolvedCategory}.${imageNote}`;

  return {
    title: generatedTitle,
    summary: summaryText,
    category: resolvedCategory,
    priority,
    department,
    recommendedAction:
      CATEGORY_ACTIONS[resolvedCategory] || CATEGORY_ACTIONS.Other,
    confidence: matchedKeywords.length > 0 ? 0.68 : 0.52,
    reason: reasonDetail,
    source: 'rule-based',
    analysisLabel: 'Rule-Based Analysis',
    model: 'rule-based',
    fallbackUsed: true,
    errorType,
    quotaExhausted,
    notice,
  };
}

export function chatAssistantFallback({
  message = '',
  campusInfoList = [],
  retrievedInfo = null,
  notice = 'Using rule-based campus knowledge fallback.',
  quotaExhausted = false,
}) {
  const query = message.toLowerCase();
  const matches = Array.isArray(retrievedInfo) ? retrievedInfo : campusInfoList.slice(0, 3);

  let reply = '';
  const isMaintenanceReportQuery =
    (query.includes('report') || query.includes('submit') || query.includes('log')) &&
    (query.includes('maintenance') || query.includes('issue') || query.includes('complaint'));

  if (isMaintenanceReportQuery) {
    const maintRecord = matches.find((item) =>
      `${item.title} ${item.category}`.toLowerCase().includes('maintenance')
    );
    const contactSnippet = maintRecord
      ? `\n\nMaintenance Desk (${maintRecord.isSample ? 'Sample Record' : 'Directory'}): ${maintRecord.location} | Hours: ${maintRecord.timings} | Contact: ${maintRecord.contactInformation}.`
      : '';
    reply = `You can report a maintenance issue directly in CampusConnect AI by opening "Report Issue" in the Student Portal, entering the description and location (with an optional photo), reviewing the AI priority/department suggestion, and clicking "Confirm & Submit".${contactSnippet}`;
  } else if (matches.length > 0) {
    const lines = matches.map((item) => {
      const tag = item.isSample ? ' [Sample Info]' : '';
      return `• ${item.title} (${item.category})${tag}: ${item.description} Location: ${item.location}. Hours: ${item.timings}. Contact: ${item.contactInformation}.`;
    });
    reply = `Based on the campus directory, here is what I found:\n\n${lines.join('\n')}`;
  } else {
    reply =
      'I could not find specific information about that in the campus knowledge base. Please avoid relying on unverified details and contact the Administrative Office (admin.office@campus.edu) for official confirmation.';
  }

  return {
    reply,
    source: 'rule-based',
    analysisLabel: 'Rule-Based Fallback',
    model: 'rule-based',
    fallbackUsed: true,
    quotaExhausted,
    notice,
    retrievedSources: matches.map((item) => ({
      title: item.title,
      category: item.category,
      location: item.location,
      isSample: Boolean(item.isSample),
    })),
  };
}
