import { describe, expect, it } from 'vitest';
import { getPromptsForScenario } from '@/utils/warmup-prompts';
import { formatSessionSummaryMarkdown } from '@/utils/export';
import { computeHistoryStats } from '@/services/session/trends';
import type { PreparationSession } from '@/types/session';

describe('optional warm-up prompts & history persistence', () => {
  it('provides curated scenario-specific prompts without AI or network', () => {
    const interview = getPromptsForScenario('INTERVIEW');
    const presentation = getPromptsForScenario('PRESENTATION');
    expect(interview.length).toBeGreaterThanOrEqual(3);
    expect(presentation.length).toBeGreaterThanOrEqual(2);
    expect(interview[0].structureHint.length).toBeGreaterThanOrEqual(2);
  });

  it('tracks standalone WARMUP_ONLY sessions separately in history stats', () => {
    const sessions: PreparationSession[] = [
      {
        id: 'w1',
        scenario: 'INTERVIEW',
        mode: 'WARMUP_ONLY',
        startedAt: '2026-12-19T12:15:00Z',
        completedAt: '2026-12-19T12:16:00Z',
        consentAccepted: false,
        warmUp: {
          promptId: 'int-intro',
          promptText: 'Tell me about yourself and what led you to this opportunity.',
          durationSeconds: 60,
          clarityRating: 4,
          completedAt: '2026-12-19T12:16:00Z',
        },
        status: 'COMPLETED',
      },
    ];

    const stats = computeHistoryStats(sessions);
    expect(stats.totalSessions).toBe(1);
    expect(stats.warmupOnlySessions).toBe(1);
    expect(stats.timerOnlySessions).toBe(0);
    expect(stats.warmUpsCompleted).toBe(1);
  });

  it('includes warm-up metadata in exported Markdown without claiming biometric scoring', () => {
    const session: PreparationSession = {
      id: 'w2',
      scenario: 'INTERVIEW',
      mode: 'WARMUP_ONLY',
      startedAt: '2026-12-19T12:15:00Z',
      completedAt: '2026-12-19T12:16:00Z',
      consentAccepted: false,
      warmUp: {
        promptId: 'int-intro',
        promptText: 'Tell me about yourself.',
        durationSeconds: 60,
        clarityRating: 4,
        completedAt: '2026-12-19T12:16:00Z',
      },
      status: 'COMPLETED',
    };

    const md = formatSessionSummaryMarkdown(session);
    expect(md).toContain('Optional Warm-Up Practice (No Recording)');
    expect(md).toContain('Tell me about yourself.');
    expect(md).toContain('4 / 5 (Clear & steady)');
    expect(md).not.toContain('Physiological Snapshot');
  });
});
