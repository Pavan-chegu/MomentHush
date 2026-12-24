import type { PreparationScenario } from '@/types/session';

export interface WarmUpPrompt {
  id: string;
  scenario: PreparationScenario;
  category: string;
  prompt: string;
  structureHint: string[];
  suggestedSeconds: number;
}

export const WARMUP_PROMPTS: WarmUpPrompt[] = [
  // Job interview
  {
    id: 'int-intro',
    scenario: 'INTERVIEW',
    category: 'Introduction',
    prompt: 'Tell me about yourself and what led you to this opportunity.',
    structureHint: ['Current focus', 'Relevant experience', 'Why this role next'],
    suggestedSeconds: 60,
  },
  {
    id: 'int-challenge',
    scenario: 'INTERVIEW',
    category: 'Problem solving',
    prompt: 'Walk me through a challenging technical or team problem you solved recently.',
    structureHint: ['Situation & goal', 'Action you took', 'Concrete outcome'],
    suggestedSeconds: 90,
  },
  {
    id: 'int-feedback',
    scenario: 'INTERVIEW',
    category: 'Collaboration',
    prompt: 'Describe a time you received difficult feedback and how you responded.',
    structureHint: ['Context', 'What you adjusted', 'What you learned'],
    suggestedSeconds: 90,
  },
  {
    id: 'int-why',
    scenario: 'INTERVIEW',
    category: 'Motivation',
    prompt: 'Why are you excited about this role and what would you focus on first?',
    structureHint: ['What draws you in', 'Your key strength', 'First 30-day focus'],
    suggestedSeconds: 60,
  },

  // Presentation
  {
    id: 'pres-hook',
    scenario: 'PRESENTATION',
    category: 'Opening',
    prompt: 'Deliver your opening hook and introduce why this topic matters today.',
    structureHint: ['Hook / context', 'Core message', 'What the audience gains'],
    suggestedSeconds: 60,
  },
  {
    id: 'pres-takeaway',
    scenario: 'PRESENTATION',
    category: 'Closing',
    prompt: 'Summarize the single most important takeaway you want people to remember.',
    structureHint: ['Key takeaway', 'One supporting proof', 'Clear next step'],
    suggestedSeconds: 45,
  },
  {
    id: 'pres-qa',
    scenario: 'PRESENTATION',
    category: 'Q&A',
    prompt: 'Practice answering a tough follow-up question calmly without rushing.',
    structureHint: ['Acknowledge the question', 'Direct answer first', 'Brief detail'],
    suggestedSeconds: 60,
  },

  // Important meeting
  {
    id: 'mtg-goal',
    scenario: 'IMPORTANT_MEETING',
    category: 'Alignment',
    prompt: 'State your main objective for this meeting and the decision you need.',
    structureHint: ['Goal in one sentence', 'Key context', 'Decision requested'],
    suggestedSeconds: 60,
  },
  {
    id: 'mtg-tradeoff',
    scenario: 'IMPORTANT_MEETING',
    category: 'Decision making',
    prompt: 'Explain the key trade-off or risk the group should consider.',
    structureHint: ['Options on the table', 'Main trade-off', 'Your recommendation'],
    suggestedSeconds: 90,
  },

  // Difficult conversation
  {
    id: 'conv-open',
    scenario: 'DIFFICULT_CONVERSATION',
    category: 'Opening',
    prompt: 'Practice a calm, respectful opening sentence that states your intention.',
    structureHint: ['Shared goal', 'Clear observation', 'Invite their view'],
    suggestedSeconds: 45,
  },
  {
    id: 'conv-boundary',
    scenario: 'DIFFICULT_CONVERSATION',
    category: 'Clarity',
    prompt: 'Say clearly what matters most to you and what path forward you prefer.',
    structureHint: ['Your core need', 'Impact so far', 'Constructive proposal'],
    suggestedSeconds: 60,
  },

  // Examination / viva
  {
    id: 'exam-summary',
    scenario: 'EXAM',
    category: 'Oral defense',
    prompt: 'Summarize the core idea of your project or topic in 60 clear seconds.',
    structureHint: ['Problem addressed', 'Your approach', 'Key result'],
    suggestedSeconds: 60,
  },
  {
    id: 'exam-question',
    scenario: 'EXAM',
    category: 'Recall & pacing',
    prompt: 'Practice walking calmly through a concept you want to explain cleanly.',
    structureHint: ['State definition', 'Give one example', 'Summarize why it matters'],
    suggestedSeconds: 60,
  },

  // Other
  {
    id: 'oth-open',
    scenario: 'OTHER',
    category: 'Opening',
    prompt: 'Speak your opening minute out loud at a steady, comfortable pace.',
    structureHint: ['Pause before starting', 'One main point', 'Clear finish'],
    suggestedSeconds: 60,
  },
  {
    id: 'oth-anchor',
    scenario: 'OTHER',
    category: 'Focus',
    prompt: 'Summarize the one thing you most want to communicate or remember.',
    structureHint: ['Main message', 'Why it matters', 'One concrete detail'],
    suggestedSeconds: 45,
  },
];

export const CLARITY_LABELS: Record<number, string> = {
  1: 'Scattered',
  2: 'Still warming up',
  3: 'Fairly clear',
  4: 'Clear & steady',
  5: 'Sharp & ready',
};

export function getPromptsForScenario(scenario: PreparationScenario): WarmUpPrompt[] {
  const matches = WARMUP_PROMPTS.filter((p) => p.scenario === scenario);
  return matches.length > 0 ? matches : WARMUP_PROMPTS.slice(0, 3);
}
