import { describe, expect, it } from 'vitest';
import type { Cue } from '../api/schemas';
import { isJourneyStep, nextJourneyStep } from './journey';
import { cueAt, formatClock, parseStartTime } from './playback';

const cue = (id: string, startSeconds: number, endSeconds: number): Cue => ({
  id,
  startSeconds,
  endSeconds,
  speaker: 'Alba',
  tokens: [{ text: id }],
  translation: '',
});

describe('playback model', () => {
  it('formats clock times', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(324.9)).toBe('05:24');
    expect(formatClock(2640)).toBe('44:00');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(-4)).toBe('00:00');
  });

  it('finds the cue on screen', () => {
    const cues = [cue('a', 2, 6), cue('b', 6.5, 11)];
    expect(cueAt(cues, 1)).toBeUndefined();
    expect(cueAt(cues, 2)?.id).toBe('a');
    expect(cueAt(cues, 6.2)).toBeUndefined();
    expect(cueAt(cues, 10.9)?.id).toBe('b');
  });

  it('parses ?t= start times', () => {
    expect(parseStartTime('324', 2640)).toBe(324);
    expect(parseStartTime('9999', 2640)).toBe(2640);
    expect(parseStartTime('-3', 2640)).toBeNull();
    expect(parseStartTime('abc', 2640)).toBeNull();
    expect(parseStartTime(null, 2640)).toBeNull();
  });
});

describe('journey model', () => {
  it('walks the episode stages in order', () => {
    expect(nextJourneyStep('watch')).toBe('practice');
    expect(nextJourneyStep('decide')).toBe('recap');
    expect(nextJourneyStep('recap')).toBeNull();
    expect(isJourneyStep('practice')).toBe(true);
    expect(isJourneyStep('briefing')).toBe(false);
  });
});
