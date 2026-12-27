import { HeardListResponseSchema, HeardRowSchema } from './heard-list';

const base = {
  id: '7d1c7f0e-2f3b-4a59-9d57-0e4b6a8a1c11',
  title: 'Тема',
  style: 'facts',
  inQueue: false,
  heard: true,
  lastHeardAt: '2026-12-27T21:30:00.000Z',
};

describe('HeardRowSchema', () => {
  it('accepts a ready row with a duration and a not ready row without one', () => {
    expect(HeardRowSchema.safeParse({ ...base, state: 'ready', durationSec: 600 }).success).toBe(true);
    expect(HeardRowSchema.safeParse({ ...base, state: 'failed', durationSec: null }).success).toBe(true);
  });

  it('keeps the rules of a topic row: no duration unless ready, no unknown key', () => {
    expect(HeardRowSchema.safeParse({ ...base, state: 'creating', durationSec: 600 }).success).toBe(false);
    expect(HeardRowSchema.safeParse({ ...base, state: 'ready', durationSec: null }).success).toBe(false);
    expect(HeardRowSchema.safeParse({ ...base, state: 'ready', durationSec: 600, extra: 1 }).success).toBe(false);
  });

  it('requires lastHeardAt as an ISO time', () => {
    expect(HeardRowSchema.safeParse({ ...base, lastHeardAt: undefined, state: 'ready', durationSec: 600 }).success).toBe(false);
    expect(
      HeardRowSchema.safeParse({ ...base, lastHeardAt: 'yesterday', state: 'ready', durationSec: 600 }).success,
    ).toBe(false);
  });
});

describe('HeardListResponseSchema', () => {
  it('accepts an empty list', () => {
    expect(HeardListResponseSchema.safeParse({ topics: [] }).success).toBe(true);
  });
});
