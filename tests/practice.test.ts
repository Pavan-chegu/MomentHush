import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '@/utils/constants';
import { blankContext, guides, libraryFor, personalize, sequenceFor, trackNames } from '@/services/practice';
import { gardenIncrement } from '@/features/breathing/Garden';

describe('personalized practice', () => {
  it.each(SCENARIOS.map(item => item.id))('offers three unique rounds for every %s option', scenario => {
    const library = libraryFor(scenario);
    expect(new Set(library.map(q => q.id)).size).toBe(library.length);
    for (const track of trackNames(scenario)) {
      const rounds = sequenceFor(scenario, { ...blankContext, track });
      expect(rounds.map(question => question.stage)).toEqual([0, 1, 2]);
      expect(new Set(rounds.map(question => question.prompt)).size).toBe(3);
      expect(rounds.every(question => question.category === track)).toBe(true);
      expect(guides[scenario].fields.length).toBeGreaterThan(0);
    }
  });

  it('keeps the typed topic out of the reusable question', () => {
    const [item] = sequenceFor('EXAM', { ...blankContext, track: 'Written exam' });
    expect(personalize(item.prompt, { ...blankContext, topic: 'PRIVATE TOPIC' })).toContain('PRIVATE TOPIC');
    expect(libraryFor('EXAM').find(question => question.id === item.id)?.prompt).not.toContain('PRIVATE TOPIC');
  });

  it('offers at least 120 questions and uses STAR for selected interviews only', () => {
    expect(SCENARIOS.flatMap(({ id }) => libraryFor(id)).length).toBeGreaterThanOrEqual(120);
    expect(SCENARIOS.filter(({ id }) => id !== 'INTERVIEW').flatMap(({ id }) => libraryFor(id))
      .some(question => question.isStarExpected)).toBe(false);
  });
});

it('pauses growth during signal loss and gives no credit for a long background gap', () => {
  expect(gardenIncrement(true, true, 200)).toBe(200);
  expect(gardenIncrement(true, false, 200)).toBe(0);
  expect(gardenIncrement(false, true, 200)).toBe(0);
  expect(gardenIncrement(true, true, 30000)).toBe(250);
});
