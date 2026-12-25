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

interface PracticeFollowUp {
  label: string;
  question: string;
}

export const SCENARIO_PRACTICE: Record<PreparationScenario, {
  action: string;
  followUps: [PracticeFollowUp, PracticeFollowUp];
}> = {
  INTERVIEW: {
    action: 'Rehearse my opening',
    followUps: [
      { label: 'Clarify my role', question: 'In the experience you mentioned, what did you personally contribute?' },
      { label: 'Add an example', question: 'What concrete example shows why your experience fits this role?' },
    ],
  },
  PRESENTATION: {
    action: 'Rehearse my presentation opening',
    followUps: [
      { label: 'Sharpen my takeaway', question: 'If your audience remembers one sentence tomorrow, what should it be?' },
      { label: 'Handle an objection', question: 'What might a skeptical listener ask, and how would you answer it?' },
    ],
  },
  IMPORTANT_MEETING: {
    action: 'Rehearse my meeting ask',
    followUps: [
      { label: 'Clarify the decision', question: 'What specifically do you want the group to decide today?' },
      { label: 'Agree on a next step', question: 'If the decision is deferred, what next step and owner will you propose?' },
    ],
  },
  DIFFICULT_CONVERSATION: {
    action: 'Rehearse my first sentence',
    followUps: [
      { label: 'Explain the impact', question: 'How would you describe what happened and how it affected you?' },
      { label: 'Invite their perspective', question: 'If they remember it differently, what could you ask to understand their view?' },
    ],
  },
  EXAM: {
    action: 'Practise explaining a concept',
    followUps: [
      { label: 'Give an example', question: 'What example would help someone understand your explanation?' },
      { label: 'Explain a limitation', question: 'When would your explanation or approach stop applying, and why?' },
    ],
  },
  OTHER: {
    action: 'Rehearse my next step',
    followUps: [
      { label: 'Practise my first sentence', question: 'What is the first sentence you want to say in this moment?' },
      { label: 'Choose my first action', question: 'What is the first action you can take, and what will it help you do?' },
    ],
  },
};
