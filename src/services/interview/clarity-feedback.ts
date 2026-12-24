/**
 * Local, deterministic answer structure & clarity analyzer (V3).
 *
 * Strictly zero AI, zero cloud requests, zero audio recording.
 * Provides practical phrasing and pacing cues only — never scores
 * interview competence, confidence, or candidate suitability.
 */

export interface FillerHit {
  phrase: string;
  count: number;
}

export interface StarCheckItem {
  key: 'situation' | 'task' | 'action' | 'result';
  label: string;
  detected: boolean;
}

export interface ClarityFeedback {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  estimatedSpeakingSeconds: number;
  targetSeconds: number;
  paceLabel: 'Concise / under target' | 'Balanced pace' | 'Dense / consider trimming';
  fillerTotal: number;
  fillerHits: FillerHit[];
  starChecks: StarCheckItem[];
  starCount: number;
  suggestions: string[];
}

const SPEAKING_WORDS_PER_MINUTE = 135;

const FILLER_PHRASES = [
  'you know',
  'sort of',
  'kind of',
  'basically',
  'actually',
  'literally',
  'like',
  'um',
  'uh',
];

const STAR_KEYWORDS: Record<StarCheckItem['key'], string[]> = {
  situation: [
    'situation',
    'context',
    'when i',
    'at my',
    'on a project',
    'faced',
    'team was',
    'deadline',
    'we were',
  ],
  task: [
    'task',
    'goal',
    'objective',
    'needed to',
    'had to',
    'responsible for',
    'my role',
    'challenge',
    'problem',
  ],
  action: [
    'i built',
    'i created',
    'i led',
    'i fixed',
    'i decided',
    'i talked',
    'i worked',
    'i organized',
    'i analyzed',
    'i implemented',
    'i proposed',
    'i asked',
    'i wrote',
    'action',
    'step',
    'started by',
  ],
  result: [
    'result',
    'outcome',
    'impact',
    'reduced',
    'improved',
    'increased',
    'learned',
    'delivered',
    'finished',
    'saved',
    'helped',
    'percent',
    '%',
    'finally',
  ],
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function analyzeAnswerClarity(
  draftText: string,
  targetSeconds = 60,
  isStarExpected = true
): ClarityFeedback {
  const cleaned = draftText.trim();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const sentences = cleaned
    ? cleaned
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const sentenceCount = Math.max(cleaned ? 1 : 0, sentences.length);
  const avgWordsPerSentence =
    sentenceCount > 0 ? Math.round((wordCount / sentenceCount) * 10) / 10 : 0;

  const estimatedSpeakingSeconds = Math.round(
    (wordCount / SPEAKING_WORDS_PER_MINUTE) * 60
  );

  // Target pacing band: ~60% to ~118% of timer
  const lowBound = Math.round(targetSeconds * 0.6);
  const highBound = Math.round(targetSeconds * 1.18);
  let paceLabel: ClarityFeedback['paceLabel'] = 'Balanced pace';
  if (estimatedSpeakingSeconds < lowBound) {
    paceLabel = 'Concise / under target';
  } else if (estimatedSpeakingSeconds > highBound) {
    paceLabel = 'Dense / consider trimming';
  }

  // Filler word scan
  const lower = cleaned.toLowerCase();
  const fillerHits: FillerHit[] = [];
  for (const phrase of FILLER_PHRASES) {
    const regex = new RegExp(`\\b${escapeRegex(phrase)}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      fillerHits.push({ phrase, count: matches.length });
    }
  }
  const fillerTotal = fillerHits.reduce((sum, h) => sum + h.count, 0);

  // STAR structure cues
  const starChecks: StarCheckItem[] = [
    {
      key: 'situation',
      label: 'Situation / context',
      detected: STAR_KEYWORDS.situation.some((kw) => lower.includes(kw)),
    },
    {
      key: 'task',
      label: 'Task / goal',
      detected: STAR_KEYWORDS.task.some((kw) => lower.includes(kw)),
    },
    {
      key: 'action',
      label: 'Action you took',
      detected: STAR_KEYWORDS.action.some((kw) => lower.includes(kw)),
    },
    {
      key: 'result',
      label: 'Result / takeaway',
      detected: STAR_KEYWORDS.result.some((kw) => lower.includes(kw)),
    },
  ];
  const starCount = starChecks.filter((item) => item.detected).length;

  // Helpful, neutral phrasing suggestions
  const suggestions: string[] = [];
  if (wordCount === 0) {
    suggestions.push('Add a rough draft or bullet outline to inspect pacing and structure.');
  } else {
    if (paceLabel === 'Concise / under target') {
      suggestions.push(
        `Estimated speaking time (~${estimatedSpeakingSeconds}s) is short for a ${targetSeconds}s slot. Consider adding one concrete example or outcome.`
      );
    } else if (paceLabel === 'Dense / consider trimming') {
      suggestions.push(
        `Estimated speaking time (~${estimatedSpeakingSeconds}s) exceeds ${targetSeconds}s. Trimming background context helps keep your main point sharp.`
      );
    } else {
      suggestions.push(
        `Estimated speaking time (~${estimatedSpeakingSeconds}s) fits nicely inside your ${targetSeconds}s window.`
      );
    }

    if (avgWordsPerSentence > 24) {
      suggestions.push(
        'Some sentences look long. Breaking them into shorter sentences makes spoken answers easier to follow.'
      );
    }

    if (fillerTotal >= 3) {
      suggestions.push(
        `Spotted ${fillerTotal} filler phrase${fillerTotal === 1 ? '' : 's'}. Replacing them with a short calm pause often sounds clearer.`
      );
    }

    if (isStarExpected) {
      const missing = starChecks.filter((s) => !s.detected).map((s) => s.label);
      if (missing.length > 0 && missing.length < 4) {
        suggestions.push(`Consider briefly clarifying: ${missing.join(', ')}.`);
      } else if (missing.length === 4) {
        suggestions.push(
          'For behavioral questions, anchoring your notes around Situation → Task → Action → Result helps keep the story structured.'
        );
      }
    }
  }

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    estimatedSpeakingSeconds,
    targetSeconds,
    paceLabel,
    fillerTotal,
    fillerHits,
    starChecks,
    starCount,
    suggestions,
  };
}
