export type InterviewCategory =
  | 'INTRODUCTION'
  | 'BEHAVIORAL'
  | 'TECHNICAL'
  | 'COLLABORATION'
  | 'MOTIVATION';

export type QuestionDifficulty = 'Foundational' | 'Core' | 'Deep dive';

export interface InterviewQuestion {
  id: string;
  category: InterviewCategory;
  categoryLabel: string;
  difficulty: QuestionDifficulty;
  prompt: string;
  structureHint: string[];
  suggestedSeconds: number;
  rubricChecks: string[];
  isStarExpected: boolean;
}

export const INTERVIEW_CATEGORIES: Array<{ id: 'ALL' | InterviewCategory; label: string }> = [
  { id: 'ALL', label: 'All questions' },
  { id: 'INTRODUCTION', label: 'Introduction' },
  { id: 'BEHAVIORAL', label: 'Behavioral (STAR)' },
  { id: 'TECHNICAL', label: 'Problem solving' },
  { id: 'COLLABORATION', label: 'Collaboration' },
  { id: 'MOTIVATION', label: 'Role & motivation' },
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // Introduction
  {
    id: 'lib-int-1',
    category: 'INTRODUCTION',
    categoryLabel: 'Introduction',
    difficulty: 'Foundational',
    prompt: 'Tell me about yourself and what led you to this opportunity.',
    structureHint: ['Current focus', '1–2 relevant highlights', 'Why this role next'],
    suggestedSeconds: 60,
    rubricChecks: [
      'Kept the timeline concise and focused',
      'Highlighted relevant skills or outcomes',
      'Connected cleanly to why this role fits now',
    ],
    isStarExpected: false,
  },
  {
    id: 'lib-int-2',
    category: 'INTRODUCTION',
    categoryLabel: 'Introduction',
    difficulty: 'Core',
    prompt: 'Walk me through a project you are most proud of on your resume.',
    structureHint: ['Goal & scope', 'Your specific role', 'Outcome & takeaway'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Clarified my own contribution vs. team work',
      'Named at least one concrete outcome',
      'Explained what I would keep or improve',
    ],
    isStarExpected: true,
  },

  // Behavioral (STAR)
  {
    id: 'lib-beh-1',
    category: 'BEHAVIORAL',
    categoryLabel: 'Behavioral (STAR)',
    difficulty: 'Core',
    prompt: 'Tell me about a time you faced an unexpected setback and how you adapted.',
    structureHint: ['Situation & constraint', 'Your concrete action', 'Measurable result'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Set context briefly without rambling',
      'Focused most time on actions I personally took',
      'Shared the outcome and what I learned',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-beh-2',
    category: 'BEHAVIORAL',
    categoryLabel: 'Behavioral (STAR)',
    difficulty: 'Core',
    prompt: 'Describe a situation where you had to make a decision with incomplete information.',
    structureHint: ['Decision & risk', 'How you evaluated options', 'Result & follow-up'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Named the ambiguity or missing data clearly',
      'Explained the trade-off behind my choice',
      'Shared how I verified or followed up afterward',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-beh-3',
    category: 'BEHAVIORAL',
    categoryLabel: 'Behavioral (STAR)',
    difficulty: 'Deep dive',
    prompt: 'Tell me about a time you missed a deadline or made a mistake that affected others.',
    structureHint: ['Honest context', 'Immediate ownership', 'Systemic fix & result'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Took direct ownership without blaming others',
      'Described how I communicated the issue early',
      'Explained what changed afterward to prevent repeats',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-beh-4',
    category: 'BEHAVIORAL',
    categoryLabel: 'Behavioral (STAR)',
    difficulty: 'Deep dive',
    prompt: 'Give an example of when you prioritized competing tasks under tight pressure.',
    structureHint: ['Competing priorities', 'Criteria you used', 'Outcome delivered'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Described why the priorities conflicted',
      'Stated clear decision criteria (impact, urgency)',
      'Confirmed how stakeholders were aligned',
    ],
    isStarExpected: true,
  },

  // Technical & Problem Solving
  {
    id: 'lib-tech-1',
    category: 'TECHNICAL',
    categoryLabel: 'Problem solving',
    difficulty: 'Core',
    prompt: 'Walk me through a tricky technical or analytical problem you debugged from scratch.',
    structureHint: ['Symptom & hypothesis', 'Investigation steps', 'Fix & verification'],
    suggestedSeconds: 120,
    rubricChecks: [
      'Structured the investigation logically',
      'Mentioned how I ruled out wrong hypotheses',
      'Verified the fix and prevented regressions',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-tech-2',
    category: 'TECHNICAL',
    categoryLabel: 'Problem solving',
    difficulty: 'Core',
    prompt: 'Explain a complex concept from your field to someone with no background in it.',
    structureHint: ['Simple analogy', 'How it works in 2 steps', 'Why it matters'],
    suggestedSeconds: 60,
    rubricChecks: [
      'Avoided unnecessary jargon',
      'Used one clear real-world analogy',
      'Checked that the main takeaway is unmistakable',
    ],
    isStarExpected: false,
  },
  {
    id: 'lib-tech-3',
    category: 'TECHNICAL',
    categoryLabel: 'Problem solving',
    difficulty: 'Deep dive',
    prompt: 'Describe a trade-off you chose between speed of delivery and long-term quality.',
    structureHint: ['Context & deadline', 'Trade-off evaluated', 'Follow-up outcome'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Named the real engineering or business constraint',
      'Described the risk accepted and mitigation used',
      'Explained what happened over time',
    ],
    isStarExpected: true,
  },

  // Collaboration & Leadership
  {
    id: 'lib-col-1',
    category: 'COLLABORATION',
    categoryLabel: 'Collaboration',
    difficulty: 'Core',
    prompt: 'Tell me about a time you disagreed with a teammate and how you resolved it.',
    structureHint: ['Shared goal', 'How you heard their view', 'Resolution & outcome'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Framed the disagreement respectfully and neutrally',
      'Showed genuine listening to the other perspective',
      'Focused on data or shared goals to resolve it',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-col-2',
    category: 'COLLABORATION',
    categoryLabel: 'Collaboration',
    difficulty: 'Foundational',
    prompt: 'Describe a time you received constructive feedback and acted on it.',
    structureHint: ['What was shared', 'Concrete change made', 'Impact afterward'],
    suggestedSeconds: 60,
    rubricChecks: [
      'Stayed open and non-defensive',
      'Gave a specific behavioral or work change',
      'Showed the positive result of applying feedback',
    ],
    isStarExpected: true,
  },
  {
    id: 'lib-col-3',
    category: 'COLLABORATION',
    categoryLabel: 'Collaboration',
    difficulty: 'Deep dive',
    prompt: 'Tell me about a time you influenced a decision without formal authority.',
    structureHint: ['Goal & stakeholders', 'Evidence & alignment', 'Outcome reached'],
    suggestedSeconds: 90,
    rubricChecks: [
      'Identified what stakeholders cared about',
      'Used clear evidence or prototyping to persuade',
      'Described the adopted decision and impact',
    ],
    isStarExpected: true,
  },

  // Motivation & Role
  {
    id: 'lib-mot-1',
    category: 'MOTIVATION',
    categoryLabel: 'Role & motivation',
    difficulty: 'Foundational',
    prompt: 'Why are you interested in this role and this organization specifically?',
    structureHint: ['What draws you in', 'Your relevant strength', 'Contribution goal'],
    suggestedSeconds: 60,
    rubricChecks: [
      'Referenced something specific about the team or work',
      'Connected it to my genuine strengths',
      'Avoided vague generic praise',
    ],
    isStarExpected: false,
  },
  {
    id: 'lib-mot-2',
    category: 'MOTIVATION',
    categoryLabel: 'Role & motivation',
    difficulty: 'Core',
    prompt: 'What would you focus on learning and delivering in your first 60 days?',
    structureHint: ['Listen & understand', 'Small early win', 'Longer-term impact'],
    suggestedSeconds: 60,
    rubricChecks: [
      'Balanced learning with practical contribution',
      'Mentioned collaborating with teammates and users',
      'Kept goals realistic and specific',
    ],
    isStarExpected: false,
  },
];

export function filterInterviewQuestions(
  category: 'ALL' | InterviewCategory,
  query: string
): InterviewQuestion[] {
  const q = query.trim().toLowerCase();
  return INTERVIEW_QUESTIONS.filter((item) => {
    const matchCategory = category === 'ALL' || item.category === category;
    const matchQuery =
      !q ||
      item.prompt.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.difficulty.toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });
}
