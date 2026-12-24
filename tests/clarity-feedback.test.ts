import { describe, expect, it } from 'vitest';
import { analyzeAnswerClarity } from '@/services/interview/clarity-feedback';
import { filterInterviewQuestions, INTERVIEW_QUESTIONS } from '@/utils/interview-library';

describe('V3 interview library & local clarity feedback', () => {
  it('filters interview questions by category and search query', () => {
    expect(INTERVIEW_QUESTIONS.length).toBeGreaterThanOrEqual(12);
    const behavioral = filterInterviewQuestions('BEHAVIORAL', '');
    expect(behavioral.length).toBeGreaterThanOrEqual(3);
    expect(behavioral.every((q) => q.category === 'BEHAVIORAL')).toBe(true);

    const search = filterInterviewQuestions('ALL', 'deadline');
    expect(search.length).toBeGreaterThanOrEqual(1);
  });

  it('detects STAR cues, filler words, and balanced pacing locally', () => {
    const draft =
      'When I joined a small project, our goal was to fix a slow checkout deadline. I analyzed the queries, I implemented caching, and I worked with QA to verify. As a result, we reduced load time by 45 percent and learned to profile early.';
    const result = analyzeAnswerClarity(draft, 30, true);

    expect(result.wordCount).toBeGreaterThan(35);
    expect(result.starCount).toBe(4);
    expect(result.fillerTotal).toBe(0);
    expect(result.estimatedSpeakingSeconds).toBeGreaterThan(10);
  });

  it('flags filler phrases and suggests calm pauses instead of claiming confidence', () => {
    const draft = 'Um, I basically like tried to, you know, um, fix it actually.';
    const result = analyzeAnswerClarity(draft, 60, false);

    expect(result.fillerTotal).toBeGreaterThanOrEqual(4);
    expect(result.paceLabel).toBe('Concise / under target');
    expect(result.suggestions.join(' ').toLowerCase()).not.toContain('confident');
  });
});
