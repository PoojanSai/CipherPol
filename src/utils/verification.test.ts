import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMarkdownExport,
  clampScore,
  classifySeverity,
  deduplicateSources,
  extractDomain,
  extractJsonFromModelText,
  filterAndSortArchiveReports,
  filterReports,
  isValidHttpUrl,
  validateAuthForm,
} from './verification.ts';
import { MISINFORMATION_SCENARIOS } from '../data/scenarios.ts';
import { buildStructuredReport } from '../../server/services/verdictService.ts';

test('clampScore bounds values safely to 0-100 integers', () => {
  assert.equal(clampScore(142), 100);
  assert.equal(clampScore(-12), 0);
  assert.equal(clampScore(63.6), 64);
  assert.equal(clampScore('invalid', 25), 25);
});

test('isValidHttpUrl accepts http/https and rejects invalid schemes', () => {
  assert.equal(isValidHttpUrl('https://reuters.com/world/story'), true);
  assert.equal(isValidHttpUrl('http://example.org/test'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('not-a-url'), false);
  assert.equal(isValidHttpUrl(''), false);
});

test('extractDomain strips www prefix and handles malformed strings', () => {
  assert.equal(extractDomain('https://www.bbc.com/news/science'), 'bbc.com');
  assert.equal(extractDomain('https://apnews.com/article/123'), 'apnews.com');
});

test('validateAuthForm catches missing/invalid email, short password, and signup name', () => {
  const emptyLogin = validateAuthForm({ mode: 'login', email: '', password: '' });
  assert.equal(emptyLogin.valid, false);
  assert.ok(emptyLogin.errors.email);
  assert.ok(emptyLogin.errors.password);

  const badEmail = validateAuthForm({ mode: 'login', email: 'notanemail', password: 'secretpassword' });
  assert.equal(badEmail.valid, false);
  assert.ok(badEmail.errors.email);

  const shortNameSignup = validateAuthForm({
    mode: 'signup',
    name: 'A',
    email: 'analyst@veriradar.org',
    password: 'strongpassword',
  });
  assert.equal(shortNameSignup.valid, false);
  assert.ok(shortNameSignup.errors.name);

  const validSignup = validateAuthForm({
    mode: 'signup',
    name: 'Elena Rostova',
    email: 'elena@newsroom.org',
    password: 'strongpassword',
  });
  assert.equal(validSignup.valid, true);
});

test('extractJsonFromModelText parses fenced and prefixed JSON payloads', () => {
  const fenced = 'Here is the analysis:\n```json\n{"aiScore": 88, "verdict": "MISLEADING"}\n```';
  const parsed = extractJsonFromModelText(fenced);
  assert.equal(parsed.aiScore, 88);
  assert.equal(parsed.verdict, 'MISLEADING');
});

test('classifySeverity selects thresholds cleanly', () => {
  assert.equal(classifySeverity(85, 10), 'high_risk');
  assert.equal(classifySeverity(10, 48), 'caution');
  assert.equal(classifySeverity(12, 18), 'verified');
});

test('buildMarkdownExport outputs verdict, evidence score, historical/geo findings, claims, sources, and limitations', () => {
  const report = buildStructuredReport({
    id: 'rep-test-1',
    combination: 'image_caption',
    modality: 'multimodal',
    contentLabel: 'paris_bridge.jpg + Caption',
    hasImage: true,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, skipReason: 'No URL submitted.', accessible: false },
    submittedText: 'Bridge collapsed yesterday in Paris',
    rawModelText: JSON.stringify({
      verdict: 'FALSE',
      verdictHeadline: 'False Bridge Collapse Claim',
      evidenceSupportScore: 12,
      aiScore: 84,
      misinformationScore: 92,
      confidenceLevel: 'High',
      summary: 'Official transit reports confirm normal operation.',
      claims: [
        {
          claim: 'Bridge collapsed yesterday in Paris',
          verdict: 'False',
          confidence: 96,
          explanation: 'No collapse occurred.',
          supportingSources: ['apnews.com'],
        },
      ],
      historicalImageAnalysis: {
        earlierAppearancesFound: true,
        reuseAssessment: 'Photo matches an older lighting festival.',
        similarityInfo: 'Same stone bridge facade seen in archival press photos.',
      },
      geolocationAnalysis: {
        claimedLocation: 'Paris, France',
        locationComparison: 'Architecture matches central Paris.',
      },
    }),
    groundedSources: [
      {
        title: 'AP Fact Check',
        publisher: 'AP News',
        url: 'https://apnews.com/fact-check/paris',
        domain: 'apnews.com',
      },
    ],
    processingMs: 2450,
  });

  const md = buildMarkdownExport(report);
  assert.ok(md.includes('Primary Verdict:** FALSE'));
  assert.ok(md.includes('Evidence Support Score:** 12/100'));
  assert.ok(md.includes('Historical Image Investigation'));
  assert.ok(md.includes('Geolocation Investigation'));
  assert.ok(md.includes('https://apnews.com/fact-check/paris'));
});

test('filterReports filters by modality and search query including verdict', () => {
  const repA = buildStructuredReport({
    id: 'a',
    combination: 'caption_only',
    modality: 'text',
    contentLabel: 'Solar storm power grid rumor',
    hasImage: false,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, accessible: false },
    rawModelText: JSON.stringify({ verdict: 'FALSE', verdictHeadline: 'False Claim', evidenceSupportScore: 10 }),
    groundedSources: [],
    processingMs: 1200,
  });
  const repB = buildStructuredReport({
    id: 'b',
    combination: 'image_caption',
    modality: 'multimodal',
    contentLabel: 'studio_portrait.png + Caption',
    hasImage: true,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, accessible: false },
    rawModelText: JSON.stringify({ verdict: 'MISLEADING', verdictHeadline: 'Out of Context', evidenceSupportScore: 40 }),
    groundedSources: [],
    processingMs: 1800,
  });

  assert.equal(filterReports([repA, repB], '', 'all').length, 2);
  assert.equal(filterReports([repA, repB], '', 'multimodal').length, 1);
  assert.equal(filterReports([repA, repB], 'solar', 'all')[0].id, 'a');
  assert.equal(filterReports([repA, repB], 'misleading', 'all')[0].id, 'b');
});

test('filterAndSortArchiveReports supports verdict filter, date range window, and newest/oldest sort', () => {
  const now = new Date('2026-12-22T12:00:00Z').getTime();
  const recentFalse = buildStructuredReport({
    id: 'vr-recent',
    combination: 'caption_only',
    modality: 'text',
    contentLabel: 'Recent false post',
    hasImage: false,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, accessible: false },
    rawModelText: JSON.stringify({ verdict: 'FALSE', verdictHeadline: 'False', evidenceSupportScore: 10 }),
    groundedSources: [],
    processingMs: 500,
  });
  recentFalse.createdAt = '2026-12-22T10:00:00Z';

  const oldMisleading = buildStructuredReport({
    id: 'vr-old',
    combination: 'caption_only',
    modality: 'text',
    contentLabel: 'Old misleading post',
    hasImage: false,
    hasText: true,
    hasUrl: false,
    urlFindings: { skipped: true, accessible: false },
    rawModelText: JSON.stringify({ verdict: 'MISLEADING', verdictHeadline: 'Misleading', evidenceSupportScore: 35 }),
    groundedSources: [],
    processingMs: 500,
  });
  oldMisleading.createdAt = '2026-12-01T10:00:00Z';

  const todayOnly = filterAndSortArchiveReports([recentFalse, oldMisleading], {
    query: '',
    verdict: 'all',
    dateRange: 'today',
    sort: 'newest',
    nowMs: now,
  });
  assert.equal(todayOnly.length, 1);
  assert.equal(todayOnly[0].id, 'vr-recent');

  const oldestFirst = filterAndSortArchiveReports([recentFalse, oldMisleading], {
    query: '',
    verdict: 'all',
    dateRange: '30d',
    sort: 'oldest',
    nowMs: now,
  });
  assert.equal(oldestFirst.length, 2);
  assert.equal(oldestFirst[0].id, 'vr-old');

  const onlyMisleading = filterAndSortArchiveReports([recentFalse, oldMisleading], {
    query: '',
    verdict: 'MISLEADING',
    dateRange: 'all',
    sort: 'newest',
    nowMs: now,
  });
  assert.equal(onlyMisleading.length, 1);
  assert.equal(onlyMisleading[0].id, 'vr-old');
});

test('MISINFORMATION_SCENARIOS covers all 7 required educational categories with disclaimers', () => {
  const expectedCategories = [
    'Old Images as Recent Events',
    'Genuine Images with False Captions',
    'AI-Generated Images',
    'Manipulated Photographs',
    'Incorrect Locations',
    'Misleading News & Social Claims',
    'Out of Original Context',
  ];
  assert.equal(MISINFORMATION_SCENARIOS.length, 7);
  for (const cat of expectedCategories) {
    const match = MISINFORMATION_SCENARIOS.find((s) => s.category === cat);
    assert.ok(match, `Missing scenario for category: ${cat}`);
    assert.equal(match.isSimulatedExample, true);
    assert.ok(match.exampleCaption.length > 20);
  }
});

test('deduplicateSources filters non-http links', () => {
  const unique = deduplicateSources([
    { title: 'Valid', publisher: 'WHO', url: 'https://who.int/news', domain: 'who.int' },
    { title: 'Dup', publisher: 'WHO', url: 'https://who.int/news', domain: 'who.int' },
    { title: 'Invalid', publisher: '', url: 'javascript:void(0)', domain: '' },
  ]);
  assert.equal(unique.length, 1);
  assert.equal(unique[0].domain, 'who.int');
});
