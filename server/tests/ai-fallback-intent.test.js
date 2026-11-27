import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = '';

const { SAMPLE_CAMPUS_INFO } = await import('../src/scripts/seedCampusInfo.js');
const {
  classifyQueryIntent,
  extractRecordEntities,
} = await import('../src/services/ai/intentClassifier.js');
const {
  chatWithCampusAssistant,
  resetGeminiCircuitBreaker,
  getGeminiCircuitState,
} = await import('../src/services/ai/geminiService.js');

const EXTENDED_CAMPUS_INFO = [
  ...SAMPLE_CAMPUS_INFO,
  {
    title: 'Student Hostels & Residential Office',
    category: 'Hostel',
    description:
      'Manages hostel room allocations, mess passes, and residential warden support.',
    location: 'Hostel Block A, Ground Floor Warden Office',
    timings: 'Mon-Sat: 9:00 AM - 6:00 PM',
    contactInformation: 'hostels@campus.edu | Ext. 4100',
    isSample: true,
  },
  {
    title: 'Campus Bus & Transport Office',
    category: 'Transport',
    description:
      'Coordinates university shuttle routes, bus passes, and morning/evening schedules.',
    location: 'Main Gate Transport Booth',
    timings: 'Mon-Sat: 7:00 AM - 8:00 PM',
    contactInformation: 'transport@campus.edu | Ext. 4205',
    isSample: true,
  },
];

describe('Context-Aware Rule-Based Fallback, Intent Classification & Timeout Handling', () => {
  it('answers 10+ natural-language University Central Library questions accurately in fallback mode', async () => {
    const libraryCases = [
      {
        q: 'Where is the library?',
        intent: 'location',
        mustMatch: [/North Academic Quad/i, /Knowledge Commons Building/i],
      },
      {
        q: 'How do I find the University Central Library building?',
        intent: 'location',
        mustMatch: [/Knowledge Commons Building/i],
      },
      {
        q: 'When does the library open?',
        intent: 'timings',
        mustMatch: [/8:00 AM/i, /Mon-Sat/i],
      },
      {
        q: 'When does the library close?',
        intent: 'timings',
        mustMatch: [/10:00 PM/i, /6:00 PM/i],
      },
      {
        q: 'What are the library timings on Sunday?',
        intent: 'timings',
        mustMatch: [/9:00 AM - 6:00 PM/i],
      },
      {
        q: 'What facilities are available in the library?',
        intent: 'facilities',
        mustMatch: [
          /quiet reading halls/i,
          /textbook circulation/i,
          /reference archives/i,
          /group study rooms/i,
        ],
      },
      {
        q: 'What services does the central library offer?',
        intent: 'facilities',
        mustMatch: [/quiet reading halls/i, /group study rooms/i],
      },
      {
        q: 'How can I contact the library?',
        intent: 'contact',
        mustMatch: [/library@campus\.edu/i, /2104/],
      },
      {
        q: 'What is the library email and extension number?',
        intent: 'contact',
        mustMatch: [/library@campus\.edu/i, /2104/],
      },
      {
        q: 'Tell me about the University Central Library',
        intent: 'overview',
        mustMatch: [
          /North Academic Quad/i,
          /Mon-Sat: 8:00 AM - 10:00 PM/i,
          /library@campus\.edu/i,
        ],
      },
    ];

    for (const tc of libraryCases) {
      const res = await chatWithCampusAssistant({
        message: tc.q,
        campusInfoList: SAMPLE_CAMPUS_INFO,
      });

      assert.equal(res.source, 'rule-based');
      assert.equal(res.fallbackUsed, true);
      assert.equal(res.intent, tc.intent, `Intent mismatch for: "${tc.q}"`);
      for (const pattern of tc.mustMatch) {
        assert.match(
          res.reply,
          pattern,
          `Reply for "${tc.q}" missing ${pattern}. Got: ${res.reply}`
        );
      }
    }
  });

  it('handles spelling variations and differently phrased queries via fuzzy matching', async () => {
    const typoCases = [
      {
        q: 'wher is the libary located?',
        expectedPattern: /North Academic Quad/i,
      },
      {
        q: 'what facilties are in the librry?',
        expectedPattern: /quiet reading halls/i,
      },
      {
        q: 'libary timmings and closing hour?',
        expectedPattern: /10:00 PM/i,
      },
      {
        q: 'how to contct examinaton office?',
        expectedPattern: /exams@campus\.edu/i,
      },
      {
        q: 'where is accomodation hostel office?',
        expectedPattern: /Hostel Block A/i,
      },
      {
        q: 'bus transprot schdule and contact?',
        expectedPattern: /transport@campus\.edu|7:00 AM/i,
      },
    ];

    for (const tc of typoCases) {
      const res = await chatWithCampusAssistant({
        message: tc.q,
        campusInfoList: EXTENDED_CAMPUS_INFO,
      });
      assert.equal(res.source, 'rule-based');
      assert.match(
        res.reply,
        tc.expectedPattern,
        `Typo query "${tc.q}" failed. Got: ${res.reply}`
      );
    }
  });

  it('extracts structured entities dynamically from any CampusInfo record', () => {
    const library = SAMPLE_CAMPUS_INFO[0];
    const entities = extractRecordEntities(library);

    assert.deepEqual(entities.emails, ['library@campus.edu']);
    assert.deepEqual(entities.extensions, ['2104']);
    assert.equal(entities.timingSegments.length, 2);
    assert.equal(entities.timingSegments[0].opens, '8:00 AM');
    assert.equal(entities.timingSegments[0].closes, '10:00 PM');
    assert.equal(entities.timingSegments[1].opens, '9:00 AM');
    assert.equal(entities.timingSegments[1].closes, '6:00 PM');
    assert.ok(entities.services.length >= 4);

    const intent = classifyQueryIntent('When does the canteen close?');
    assert.equal(intent.primaryIntent, 'timings');
    assert.equal(intent.timingFocus.asksClosing, true);
    assert.ok(intent.matchedTopics.some((t) => t.topic === 'canteen'));
  });

  it('handles Gemini timeouts gracefully and opens circuit breaker after consecutive timeouts', async () => {
    resetGeminiCircuitBreaker();
    let callCount = 0;

    const slowClient = {
      models: {
        generateContent: () => {
          callCount += 1;
          return new Promise((resolve) =>
            setTimeout(() => resolve({ text: 'late reply' }), 200)
          );
        },
      },
    };

    // 1st timeout
    const res1 = await chatWithCampusAssistant(
      {
        message: 'Where is the library?',
        campusInfoList: SAMPLE_CAMPUS_INFO,
      },
      { clientOverride: slowClient, timeoutMs: 20, useCircuitBreaker: true }
    );
    assert.equal(res1.source, 'rule-based');
    assert.match(res1.reply, /North Academic Quad/i);
    assert.equal(callCount, 1);

    // 2nd consecutive timeout -> opens circuit breaker
    const res2 = await chatWithCampusAssistant(
      {
        message: 'How can I contact the library?',
        campusInfoList: SAMPLE_CAMPUS_INFO,
      },
      { clientOverride: slowClient, timeoutMs: 20, useCircuitBreaker: true }
    );
    assert.equal(res2.source, 'rule-based');
    assert.match(res2.reply, /library@campus\.edu/i);
    assert.equal(callCount, 2);
    assert.equal(getGeminiCircuitState().isOpen, true);

    // 3rd call -> circuit breaker skips Gemini immediately without incrementing callCount
    const res3 = await chatWithCampusAssistant(
      {
        message: 'When does the library close?',
        campusInfoList: SAMPLE_CAMPUS_INFO,
      },
      { clientOverride: slowClient, timeoutMs: 20, useCircuitBreaker: true }
    );
    assert.equal(res3.source, 'rule-based');
    assert.match(res3.reply, /10:00 PM/i);
    assert.equal(callCount, 2, 'Circuit breaker should prevent redundant Gemini call');

    resetGeminiCircuitBreaker();
    assert.equal(getGeminiCircuitState().isOpen, false);
  });
});
