import type { MisinformationScenario } from '../types/verification';
import { ASSETS } from './samples';

export const SCENARIO_ASSETS = {
  oldFlood: '/src/assets/images/scenario_old_flood_1797956490268.jpg',
  wrongLocation: '/src/assets/images/scenario_wrong_location_1797956490401.jpg',
  outOfContext: '/src/assets/images/scenario_out_of_context_1797956490662.jpg',
  manipulatedSky: '/src/assets/images/scenario_manipulated_sky_1797956491514.jpg',
} as const;

/**
 * Educational misinformation scenarios covering all 7 major real-world failure modes.
 * Each scenario is explicitly marked as a simulated educational example distinct from live news evidence.
 */
export const MISINFORMATION_SCENARIOS: MisinformationScenario[] = [
  {
    id: 'scenario-old-image-recent',
    title: 'Coastal Storm Flooding Recycled as Breaking Disaster',
    category: 'Old Images as Recent Events',
    imageUrl: SCENARIO_ASSETS.oldFlood,
    imageFileName: 'coastal_highstreet_flood.jpg',
    exampleCaption:
      'BREAKING: Catastrophic flash flooding just submerged downtown Miami Beach storefronts this morning after a record tidal surge.',
    explanation:
      'Illustrates how archival storm photography is routinely reposted during new weather emergencies. Notice the storefront signage, vehicle registration plates, and European street architecture.',
    whatToWatchFor: [
      'Storefront signage ("THE OLD PIER CAFE", "NEWSAGENTS") and UK-style vehicle plates contradict Miami Beach',
      'Missing EXIF capture timestamp prevents relying on file dates alone',
      'Live web research checks whether official meteorological bulletins confirm the breaking claim',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-genuine-false-caption',
    title: 'Peaceful Cultural Lantern Gathering Labeled as Emergency Protest',
    category: 'Genuine Images with False Captions',
    imageUrl: SCENARIO_ASSETS.outOfContext,
    imageFileName: 'civic_square_lanterns.jpg',
    exampleCaption:
      'Urgent: Tens of thousands of angry demonstrators just occupied the central plaza in Lisbon tonight demanding an immediate nationwide curfew repeal.',
    explanation:
      'Demonstrates a classic "cheapfake" where a real, unedited scene from a peaceful cultural concert is paired with an urgent political caption that contradicts visible crowd behavior.',
    whatToWatchFor: [
      'Live concert stage, warm paper lanterns, and relaxed summer attire contradict an urgent protest narrative',
      'Visual Intelligence and Cross-Verification agents compare crowd context against the caption',
      'No wire service reports corroborate a Lisbon curfew occupation',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-ai-generated',
    title: 'Synthetic Researcher Portrait Paired with Unverified Tech Breakthrough',
    category: 'AI-Generated Images',
    imageUrl: ASSETS.reportPortrait,
    imageFileName: 'researcher_glass_whiteboard.jpg',
    exampleCaption:
      'Viral LinkedIn announcement: Newly appointed chief physicist in Zurich reveals a verified 99%-efficient room-temperature battery ready for mass production next month.',
    explanation:
      'Shows how photorealistic AI-generated portraits are used to manufacture institutional authority around extraordinary, unverified scientific claims.',
    whatToWatchFor: [
      'Foreground glass whiteboard text dissolves into non-linguistic glyph shapes',
      'No named laboratory, peer-reviewed journal, or ETH Zurich release corroborates a 99% battery claim',
      'Non-auto-fake guardrail requires combining visual cues with external web verification',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-manipulated-photo',
    title: 'Composite Neon Aurora Added to Temperate Coastline Lighthouse',
    category: 'Manipulated Photographs',
    imageUrl: SCENARIO_ASSETS.manipulatedSky,
    imageFileName: 'coastal_lighthouse_aurora.jpg',
    exampleCaption:
      'Unbelievable sky over Cornwall tonight! A historic G5 geomagnetic superstorm lit up the entire southern English coast in blinding neon green at 8 PM.',
    explanation:
      'Examines sky-replacement and color-composite photography where an artificially vivid aurora ribbon is blended onto a dusk coastal photograph with mismatched ambient illumination.',
    whatToWatchFor: [
      'Harbor water reflections mirror warm orange village lamps rather than the vivid green aurora overhead',
      'Focal Region Forensics inspects sky-to-horizon lighting transitions',
      'Web Research checks NOAA/Met Office geomagnetic storm records for corroboration',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-wrong-location',
    title: 'Swiss Alpine Viaduct Claimed to Be a New Colorado Mountain Rail Line',
    category: 'Incorrect Locations',
    imageUrl: SCENARIO_ASSETS.wrongLocation,
    imageFileName: 'alpine_stone_viaduct_train.jpg',
    exampleCaption:
      'Just opened today: Colorado’s brand-new high-speed alpine stone viaduct train route crossing the Rocky Mountains between Denver and Aspen!',
    explanation:
      'Highlights geographical misattribution, where iconic European railway architecture is presented as newly built infrastructure in another continent.',
    whatToWatchFor: [
      'Curved stone arch masonry and red narrow-gauge carriages match Swiss Alpine railways (Landwasser-style viaduct)',
      'Geolocation Investigation compares visual architectural clues against the claimed Colorado route',
      'Web Research confirms no Denver-to-Aspen stone viaduct rail line opened',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-misleading-social-claim',
    title: 'Viral Solar Flare Warning Claiming a 14-Day Global Internet Blackout',
    category: 'Misleading News & Social Claims',
    imageUrl: ASSETS.guideViral,
    imageFileName: 'viral_social_warning_card.jpg',
    exampleCaption:
      'URGENT SHARE BEFORE DELETED: NASA officially confirmed a mega solar flare will shut down the entire global internet for 14 days starting Friday unless phones are switched to airplane mode.',
    explanation:
      'Tests sensationalized social media misinformation combining urgency language ("share before deleted"), false agency attribution ("NASA officially confirmed"), and implausible technical advice.',
    whatToWatchFor: [
      'NLP & Claim Extraction flags urgency bait and extracts testable NASA attribution claims',
      'Web Research checks official NASA and NOAA Space Weather Prediction Center advisories',
      'Explains why sensational framing is separated from verifiable space weather science',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
  {
    id: 'scenario-out-of-context',
    title: 'Evening Bridge Lighting Framed as a Live Substation Explosion',
    category: 'Out of Original Context',
    imageUrl: ASSETS.heroScanner,
    imageFileName: 'paris_bridge_evening.jpg',
    exampleCaption:
      'Happening now in Paris: Massive electrical substation failure sends emerald plasma arcs across Pont Alexandre III, plunging central districts into total blackout.',
    explanation:
      'Demonstrates out-of-context disaster framing where ambient dusk streetscapes with localized lighting anomalies are repackaged as an ongoing urban emergency.',
    whatToWatchFor: [
      'Surrounding Parisian streetlamps remain brightly lit, contradicting a "total blackout"',
      'Pedestrians stroll calmly with umbrellas and no emergency response vehicles are visible',
      'Cross-Verification contrasts visual calm against urgent crisis language',
    ],
    inputCombinationLabel: 'Image + Caption',
    isSimulatedExample: true,
  },
];
