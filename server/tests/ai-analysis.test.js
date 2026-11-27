import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = '';

const { analyzeComplaintWithAi } = await import('../src/services/ai/geminiService.js');

function createMockGenAiClient(handler) {
  return {
    models: {
      generateContent: handler,
    },
  };
}

describe('Phase 5 Gemini AI & Rule-Based Complaint Analysis', () => {
  it('handles Gemini structured JSON output for text + vision input', async () => {
    const fakePng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    let capturedParams = null;

    const mockClient = createMockGenAiClient(async (params) => {
      capturedParams = params;
      return {
        text: JSON.stringify({
          title: 'Projector not working',
          summary: 'The classroom projector is not displaying output despite power LED.',
          category: 'Classroom Equipment',
          priority: 'High',
          department: 'IT Support',
          recommendedAction: 'Inspect projector and HDMI connection.',
          confidence: 0.92,
          reason:
            'The attached photo shows a powered projector with no signal and the description indicates equipment malfunction.',
        }),
      };
    });

    const result = await analyzeComplaintWithAi(
      {
        description: 'Classroom projector is powered on but not displaying anything.',
        location: 'Academic Block A',
        imageFile: { buffer: fakePng, mimetype: 'image/png' },
      },
      { clientOverride: mockClient }
    );

    assert.equal(capturedParams.contents.length, 2);
    assert.ok(capturedParams.contents[1].inlineData.data);
    assert.equal(result.title, 'Projector not working');
    assert.equal(result.category, 'Classroom Equipment');
    assert.equal(result.priority, 'High');
    assert.equal(result.department, 'IT Support');
    assert.equal(result.confidence, 0.92);
    assert.equal(result.source, 'gemini');
    assert.equal(result.analysisLabel, 'Gemini AI');
    assert.equal(result.fallbackUsed, false);
    assert.equal(result.errorType, null);
  });

  it('classifies multiple complaint examples accurately via rule-based fallback', async () => {
    const examples = [
      {
        description: 'Sparking wall socket and burning smell in Chemistry Lab.',
        expectedCategory: 'Electrical',
        expectedPriority: 'Critical',
        expectedDepartment: 'Electrical Maintenance',
      },
      {
        description: 'Hostel Block C 3rd floor Wi-Fi router offline since morning.',
        expectedCategory: 'Internet and Wi-Fi',
        expectedPriority: 'High',
        expectedDepartment: 'IT Support',
      },
      {
        description: 'Water pipe leaking continuously near main cafeteria sink.',
        expectedCategory: 'Plumbing',
        expectedPriority: 'High',
        expectedDepartment: 'Plumbing & Utilities',
      },
      {
        description: 'Trash bins overflowing and unpleasant odor in Block B corridor.',
        expectedCategory: 'Cleanliness',
        expectedPriority: 'Medium',
        expectedDepartment: 'Housekeeping & Sanitation',
      },
      {
        description: 'Ceiling plaster crack near staircase landing on 2nd floor.',
        expectedCategory: 'Infrastructure',
        expectedPriority: 'Medium',
        expectedDepartment: 'Campus Infrastructure',
      },
      {
        description: 'Minor request for extra bicycle rack near sports gate.',
        expectedCategory: 'Other',
        expectedPriority: 'Low',
        expectedDepartment: 'General Administration',
      },
    ];

    for (const example of examples) {
      const result = await analyzeComplaintWithAi({
        description: example.description,
      });

      assert.equal(result.category, example.expectedCategory);
      assert.equal(result.priority, example.expectedPriority);
      assert.equal(result.department, example.expectedDepartment);
      assert.equal(result.source, 'rule-based');
      assert.equal(result.analysisLabel, 'Rule-Based Analysis');
      assert.equal(result.fallbackUsed, true);
      assert.ok(result.title.length >= 5);
      assert.ok(result.recommendedAction.length >= 5);
      assert.ok(result.reason.toLowerCase().includes('rule-based'));
    }
  });

  it('falls back gracefully on quota exceeded, invalid API key, model unavailable, timeout, invalid JSON, and unsupported image', async () => {
    const cases = [
      {
        name: 'quota_exceeded',
        client: createMockGenAiClient(async () => {
          const err = new Error('429 RESOURCE_EXHAUSTED: Free tier quota exceeded');
          err.status = 429;
          throw err;
        }),
        expectedErrorType: 'quota_exceeded',
        expectedQuotaExhausted: true,
      },
      {
        name: 'invalid_api_key',
        client: createMockGenAiClient(async () => {
          const err = new Error('API_KEY_INVALID: API key not valid');
          err.status = 401;
          throw err;
        }),
        expectedErrorType: 'invalid_api_key',
        expectedQuotaExhausted: false,
      },
      {
        name: 'model_unavailable',
        client: createMockGenAiClient(async () => {
          const err = new Error('404 NOT_FOUND: Requested model is unavailable');
          err.status = 404;
          throw err;
        }),
        expectedErrorType: 'model_unavailable',
        expectedQuotaExhausted: false,
      },
      {
        name: 'network_timeout',
        client: createMockGenAiClient(
          () =>
            new Promise((resolve) =>
              setTimeout(() => resolve({ text: '{}' }), 200)
            )
        ),
        timeoutMs: 25,
        expectedErrorType: 'network_timeout',
        expectedQuotaExhausted: false,
      },
      {
        name: 'invalid_json',
        client: createMockGenAiClient(async () => ({
          text: 'not valid json response',
        })),
        expectedErrorType: 'invalid_json',
        expectedQuotaExhausted: false,
      },
    ];

    for (const testCase of cases) {
      const result = await analyzeComplaintWithAi(
        {
          description: 'Projector HDMI port not working in seminar room.',
        },
        {
          clientOverride: testCase.client,
          timeoutMs: testCase.timeoutMs,
        }
      );

      assert.equal(result.source, 'rule-based', `${testCase.name} should use fallback`);
      assert.equal(result.analysisLabel, 'Rule-Based Analysis');
      assert.equal(result.fallbackUsed, true);
      assert.equal(result.errorType, testCase.expectedErrorType);
      assert.equal(result.quotaExhausted, testCase.expectedQuotaExhausted);
      assert.ok(result.notice.length > 0);
    }

    const unsupportedImageResult = await analyzeComplaintWithAi({
      description: 'Broken desk latch in room 102.',
      imageFile: { buffer: Buffer.from('GIF89a'), mimetype: 'image/gif' },
    });
    assert.equal(unsupportedImageResult.source, 'rule-based');
    assert.equal(unsupportedImageResult.errorType, 'unsupported_image');
  });
});
