import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} from '../../constants/campusConstants.js';
import {
  classifyQueryIntent,
  extractRecordEntities,
} from './intentClassifier.js';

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

function formatTimingReply(record, entities, timingFocus) {
  const { timingSegments, timings } = entities;
  if (!timings) {
    return `Operating hours for ${record.title} are not listed in the campus directory.`;
  }

  if (timingSegments.length > 0) {
    const relevantSegs = timingFocus.asksSunday
      ? timingSegments.filter((s) => /sun|weekend/i.test(s.label))
      : timingFocus.asksSaturday
        ? timingSegments.filter((s) => /sat/i.test(s.label))
        : timingSegments;

    const targetSegs = relevantSegs.length > 0 ? relevantSegs : timingSegments;

    if (timingFocus.asksClosing) {
      const closingParts = targetSegs
        .filter((s) => s.closes)
        .map((s) => (s.label ? `${s.closes} (${s.label})` : s.closes));
      if (closingParts.length > 0) {
        return `${record.title} closes at ${closingParts.join(' and ')}.\n\nFull hours: ${timings}.`;
      }
    }

    if (timingFocus.asksOpening) {
      const openingParts = targetSegs
        .filter((s) => s.opens)
        .map((s) => (s.label ? `${s.opens} (${s.label})` : s.opens));
      if (openingParts.length > 0) {
        return `${record.title} opens at ${openingParts.join(' and ')}.\n\nFull hours: ${timings}.`;
      }
    }
  }

  return `${record.title} hours: ${timings}.`;
}

function formatContactReply(record, entities) {
  const parts = [];
  if (entities.emails.length > 0) {
    parts.push(`Email: ${entities.emails.join(', ')}`);
  }
  if (entities.extensions.length > 0) {
    parts.push(`Extension: ${entities.extensions.join(', ')}`);
  }
  if (entities.phones.length > 0) {
    parts.push(`Phone: ${entities.phones.join(', ')}`);
  }

  if (parts.length > 0) {
    return `You can contact ${record.title} via:\n• ${parts.join('\n• ')}`;
  }
  return `Contact details for ${record.title}: ${record.contactInformation || 'Not listed'}.`;
}

function formatFacilitiesReply(record, entities) {
  if (entities.services.length > 0) {
    const list = entities.services.map((s) => `• ${s}`).join('\n');
    return `${record.title} provides:\n${list}\n\nLocation: ${record.location}.`;
  }
  return `${record.title}: ${record.description}`;
}

function formatRecordSummary(record) {
  const tag = record.isSample ? ' [Sample Info]' : '';
  return `• ${record.title} (${record.category})${tag}: ${record.description} Location: ${record.location}. Hours: ${record.timings}. Contact: ${record.contactInformation}.`;
}

function buildContextAwareReply({ classification, matches }) {
  const { primaryIntent, timingFocus, isBroadOverview } = classification;

  if (primaryIntent === 'complaint_reporting') {
    const maintRecord = matches.find((item) =>
      `${item.title} ${item.category}`.toLowerCase().includes('maintenance')
    );
    const contactSnippet = maintRecord
      ? `\n\nMaintenance Desk: ${maintRecord.location} | Hours: ${maintRecord.timings} | Contact: ${maintRecord.contactInformation}.`
      : '';
    return `You can report a maintenance or campus issue in CampusConnect AI by opening "Report Issue" in the Student Portal, entering the description and location (with an optional photo), reviewing the AI priority/department suggestion, and clicking "Submit Complaint".${contactSnippet}`;
  }

  if (matches.length === 0) {
    return 'I could not find specific information about that in the campus knowledge base. Please contact the Administrative Office (admin.office@campus.edu) for official confirmation.';
  }

  if (isBroadOverview || (primaryIntent === 'facilities' && matches.length > 2)) {
    const lines = matches.map(formatRecordSummary);
    return `Here are the campus facilities and services in the directory:\n\n${lines.join('\n')}`;
  }

  const primary = matches[0];
  const entities = extractRecordEntities(primary);

  switch (primaryIntent) {
    case 'location':
      return `${primary.title} is located at ${entities.location || 'location not specified in directory'}.`;

    case 'timings':
      return formatTimingReply(primary, entities, timingFocus);

    case 'contact':
      return formatContactReply(primary, entities);

    case 'facilities':
      return formatFacilitiesReply(primary, entities);

    default: {
      if (matches.length === 1) {
        return `${primary.title} (${primary.category}): ${primary.description}\n• Location: ${primary.location}\n• Hours: ${primary.timings}\n• Contact: ${primary.contactInformation}`;
      }
      const lines = matches.map(formatRecordSummary);
      return `Based on the campus directory, here is what I found:\n\n${lines.join('\n')}`;
    }
  }
}

export function chatAssistantFallback({
  message = '',
  campusInfoList = [],
  retrievedInfo = null,
  notice = 'Using rule-based campus knowledge fallback.',
  quotaExhausted = false,
}) {
  const classification = classifyQueryIntent(message);
  const matches = Array.isArray(retrievedInfo) ? retrievedInfo : campusInfoList.slice(0, 3);
  const reply = buildContextAwareReply({ classification, matches });

  const primaryEntities = matches.length > 0 ? extractRecordEntities(matches[0]) : null;

  console.info(
    `[ai] Rule-based assistant fallback served (intent=${classification.primaryIntent}, topics=${classification.matchedTopics.map((t) => t.topic).join(',') || 'none'}, matches=${matches.length})`
  );

  return {
    reply,
    source: 'rule-based',
    analysisLabel: 'Rule-Based Fallback',
    model: 'rule-based',
    fallbackUsed: true,
    quotaExhausted,
    notice,
    intent: classification.primaryIntent,
    entities: primaryEntities,
    retrievedSources: matches.map((item) => ({
      title: item.title,
      category: item.category,
      location: item.location,
      isSample: Boolean(item.isSample),
    })),
  };
}
