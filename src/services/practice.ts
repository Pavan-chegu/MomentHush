import type { PreparationScenario } from '@/types/session';
import { INTERVIEW_QUESTIONS, type InterviewQuestion } from '@/utils/interview-library';

export const rounds = ['Opening', 'Follow-up', 'Challenge'] as const;
export type Context = { track: string; detail: string; goal: string; topic: string };
export const blankContext: Context = { track: '', detail: '', goal: '', topic: '' };

export const guides = {
  INTERVIEW: {
    cue: 'Let’s find a first sentence that feels like you.',
    ask: 'Which round is coming up?', topic: 'Role, company or skill',
    detail: 'Experience', choices: ['Student', 'Early career', 'Experienced', 'Career change'],
    goal: 'Practice focus', goals: ['Introduction', 'My contribution', 'Technical reasoning', 'Questions to ask'],
    structure: ['Current focus', 'Relevant example', 'Why this role'],
    fields: ['My opening', 'My example', 'My reminder', 'My next step'],
  },
  PRESENTATION: {
    cue: 'What do you want them to remember?',
    ask: 'What are you presenting?', topic: 'Subject or product',
    detail: 'Audience', choices: ['Classmates', 'Clients', 'Colleagues', 'Leadership', 'Judges'],
    goal: 'Speaking time', goals: ['One minute', 'Three minutes', 'Five minutes', 'Longer talk'],
    structure: ['Hook', 'Message', 'Evidence', 'Takeaway'],
    fields: ['My opening hook', 'Main message', 'Closing sentence'],
  },
  IMPORTANT_MEETING: {
    cue: 'Let’s make your ask clear.',
    ask: 'What kind of meeting is it?', topic: 'Project or expected objection',
    detail: 'Who will attend?', choices: ['My team', 'Leadership', 'A client', 'A partner'],
    goal: 'Desired outcome', goals: ['Approval', 'Alignment', 'Resources', 'A decision'],
    structure: ['Objective', 'Context', 'Recommendation', 'Decision'],
    fields: ['My objective', 'My recommendation', 'Likely objection', 'My response', 'My closing ask'],
  },
  DIFFICULT_CONVERSATION: {
    cue: 'Take your time finding the words.',
    ask: 'What would you like to communicate?', topic: 'What feels difficult to say?',
    detail: 'Who are you speaking with?', choices: ['A colleague', 'My manager', 'A friend', 'Family', 'Someone else'],
    goal: 'Desired outcome', goals: ['Be heard', 'Understand them', 'Agree on a change', 'Find a pause'],
    structure: ['Observation', 'Impact', 'Request', 'Invite their view'],
    fields: ['My first sentence', 'My request', 'My phrase for a pause'],
  },
  EXAM: {
    cue: 'Start with what you know.',
    ask: 'Which format would you like to try?', topic: 'Subject or project',
    detail: 'What feels hardest?', choices: ['Recall', 'Explaining concepts', 'Time management', 'Unexpected questions'],
    goal: 'Practice focus', goals: ['Core ideas', 'Examples', 'Limitations', 'Managing time'],
    structure: ['Definition', 'Explanation', 'Example', 'Limitation'],
    fields: ['My explanation', 'An example', 'A limitation'],
  },
  OTHER: {
    cue: 'What’s the first small step?',
    ask: 'What will help you get started?', topic: 'Name your moment',
    detail: 'Situation', choices: ['Networking', 'First day', 'Introduction', 'Audition', 'Asking for help', 'Phone call', 'Personal milestone', 'Custom'],
    goal: 'What would help?', goals: ['Speak', 'Plan', 'Settle in'],
    structure: ['Intention', 'Main point', 'Next action'],
    fields: ['My first step', 'What matters', 'My backup plan'],
  },
};

const tracks: Record<PreparationScenario, [string, string, string, string][]> = {
  INTERVIEW: [
    ["Technical",
      "Walk me through a project that shows your engineering skills.",
      "Which design decision did you personally make?",
      "What would change if ten times as many people used it?"],
    ["Recruiter",
      "Tell me about yourself and why this opportunity interests you.",
      "Which experience best prepares you for this role?",
      "What would you need to learn in your first month?"],
    ["Behavioral",
      "Describe a time something went wrong.",
      "How did you decide what to do next?",
      "What would a teammate say you could have done differently?"],
    ["Managerial",
      "Describe a team you helped move forward.",
      "How did you bring a skeptical colleague along?",
      "What did you give up to meet the goal?"],
    ["Internship",
      "What have you built or learned outside class?",
      "Where did you get stuck and how did you find help?",
      "How would you apply that learning on a real team?"],
    ["Final round",
      "Which problem here would you like to work on first?",
      "What makes your approach distinctive?",
      "What question would help you decide if this team is right for you?"],
  ],
  PRESENTATION: [
    ["Hackathon pitch",
      "Who has the problem your project solves?",
      "Can you demonstrate the most important interaction and explain what makes it different?",
      "What will you show if the live demo fails?"],
    ["Product demo",
      "What will your audience be able to do after this demonstration?",
      "Which user action makes the benefit visible?",
      "What would you build next and why?"],
    ["Academic",
      "What question motivated your research?",
      "Which result deserves the most attention?",
      "How would you respond to a competing explanation?"],
    ["Investor pitch",
      "Why does this problem need solving now?",
      "What evidence demonstrates demand?",
      "Why might a customer choose an existing alternative?"],
    ["Internal talk",
      "What has changed since the last update?",
      "Which example makes the change concrete?",
      "What should the team stop doing as a result?"],
    ["Opening hook",
      "How will you earn attention in the first 20 seconds?",
      "What is the one sentence your audience should remember?",
      "Can you deliver the same message without slides?"],
    ["Elevator pitch",
      "Describe the idea to someone outside your field.",
      "What familiar analogy makes it easy to understand?",
      "How would you explain it in half the time?"],
    ["Audience Q&A",
      "What question are you hoping someone will ask?",
      "Which fact supports your answer?",
      "How would you acknowledge something you cannot answer yet?"],
  ],
  IMPORTANT_MEETING: [
    ["Decision",
      "What decision do you need from the group today?",
      "Which option do you recommend and why?",
      "If the group defers, what owner and date will you request?"],
    ["Status update",
      "Give a 30-second update on progress.",
      "Which dependency needs attention?",
      "How will you explain a missed milestone?"],
    ["Negotiation",
      "What agreement are you proposing?",
      "Which terms are flexible for you?",
      "How would you respond to an offer below your minimum?"],
    ["Leadership",
      "What should a busy executive know first?",
      "Which risk deserves a decision today?",
      "How would you defend your recommendation with fewer resources?"],
    ["Client",
      "What outcome matters most to this client?",
      "How will you confirm you understood the request?",
      "How would you respond to a change in scope?"],
    ["Resources",
      "What support do you need and for how long?",
      "How will the team know the investment paid off?",
      "What smaller pilot would work if the budget is cut?"],
  ],
  DIFFICULT_CONVERSATION: [
    ["Boundary",
      "How would you state your boundary in one respectful sentence?",
      "What can you offer within that boundary?",
      "How would you repeat your request if pressed?"],
    ["Apology",
      "What do you want to take responsibility for?",
      "How can you acknowledge the impact on them?",
      "What could you say if they need more time?"],
    ["Misunderstanding",
      "What did you observe, in neutral terms?",
      "“I remember it differently.” What could you ask to understand their view?",
      "How would you close if you still disagree?"],
    ["Feedback",
      "What specific behavior do you want to discuss?",
      "“I didn’t realize that affected you.” How would you describe the impact?",
      "What small change could you agree to try together?"],
    ["Conflict",
      "What shared aim can you start with?",
      "What do you need them to understand about your perspective?",
      "What would you say to pause if the conversation became heated?"],
    ["Ask for support",
      "How would you explain what you need today?",
      "What concrete form of support would help?",
      "How might you respond if they cannot help this time?"],
  ],
  EXAM: [
    ["Written exam",
      "Recall three key ideas without checking your notes.",
      "How would you outline a written answer using those ideas?",
      "How much time will you give an unfamiliar question before moving on?"],
    ["Oral viva",
      "Explain your central concept in simple terms.",
      "Can you give a practical example?",
      "Which part of your answer would you need to verify?"],
    ["Project defense",
      "Which problem did your project address?",
      "Why did you choose this method and what did you personally contribute?",
      "Which limitation would you address in future work?"],
    ["Recall",
      "Which definition would you write down first?",
      "How does it connect to a second concept?",
      "What common misconception could you correct?"],
    ["Reasoning",
      "What assumptions does your approach depend on?",
      "Can you explain each step of the reasoning?",
      "Where would this approach break down?"],
    ["Results",
      "What is the main result of your investigation?",
      "How did you check that result?",
      "What else could explain the observation?"],
    ["Practical",
      "What is the first step in your demonstration?",
      "What observation tells you the step worked?",
      "How would you explain an unexpected result?"],
  ],
  OTHER: [
    ["Introduction",
      "What is the first sentence you want to say?",
      "Which detail could help you connect with someone?",
      "How would you continue if the other person goes quiet?"],
    ["First action",
      "What is the smallest useful action you can take?",
      "What will you need to have ready?",
      "What could you try if your first plan changes?"],
    ["Request",
      "What would you like to ask for?",
      "How would you explain why it matters?",
      "What alternative would also work for you?"],
    ["Personal goal",
      "What matters most about this moment?",
      "What is one reminder you want to carry with you?",
      "How could you give yourself time to regroup?"],
  ],
};

export type PracticeQuestion = Omit<InterviewQuestion, 'category'> & {
  category: string;
  stage: number;
};

export function trackNames(scenario: PreparationScenario) {
  return tracks[scenario].map(([name]) => name);
}

export function libraryFor(scenario: PreparationScenario): PracticeQuestion[] {
  const questions = tracks[scenario].flatMap(([category, ...prompts], index) =>
    prompts.map((prompt, stage): PracticeQuestion => {
      const isStarExpected = category === 'Behavioral';
      const structureHint = isStarExpected ? ['Situation', 'Task', 'Action', 'Result']
        : category === 'Written exam' ? ['Recall', 'Outline', 'Check time']
        : category === 'Technical' ? ['Problem', 'Decision', 'Trade-off', 'Outcome']
        : guides[scenario].structure;
      return {
        id: `${scenario}-${index}-${stage}`, stage, category, categoryLabel: category, prompt,
        difficulty: (['Foundational', 'Core', 'Deep dive'] as const)[stage],
        structureHint, rubricChecks: structureHint.map(item => 'Covered ' + item.toLowerCase()),
        isStarExpected, suggestedSeconds: category === 'Opening hook' && stage === 0 ? 20 : 60,
      };
    })
  );
  if (scenario === 'INTERVIEW') {
    for (const item of INTERVIEW_QUESTIONS) {
      questions.push({ ...item, category: item.categoryLabel, stage: 0 });
    }
  }
  return questions;
}

export function sequenceFor(scenario: PreparationScenario, context: Context) {
  const names = trackNames(scenario);
  const preferred = context.track || (scenario === 'OTHER'
    ? context.goal === 'Plan' ? 'First action' : context.goal === 'Settle in' ? 'Personal goal' : ''
    : scenario === 'INTERVIEW' ? 'Recruiter' : '');
  const track = names.includes(preferred) ? preferred : names[0];
  return libraryFor(scenario).filter(item => item.category === track && item.id.startsWith(scenario + '-'));
}

export function personalize(question: string, context: Context) {
  const topic = context.topic.trim();
  return topic ? `For “${topic}” — ${question}` : question;
}

export const plans = {
  '3 min': { capture: 30, exercise: 60 },
  '5 min': { capture: 60, exercise: 120 },
  '10 min': { capture: 60, exercise: 420 },
};
export type Plan = keyof typeof plans | 'Custom';
