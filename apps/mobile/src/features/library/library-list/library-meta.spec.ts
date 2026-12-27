import type { TopicRow } from '@sleep-stories/contracts';
import { deriveTopicRow } from '../../topics/topic-list/topic-rows';
import { libraryMeta } from './library-meta';

const base = {
  id: '7d1c7f0e-2f3b-4a59-9d57-0e4b6a8a1c11',
  title: 'Тема',
  style: 'facts',
  inQueue: false,
  heard: true,
} as const;

const metaOf = (row: Record<string, unknown>) =>
  libraryMeta(deriveTopicRow({ ...base, ...row } as TopicRow));

describe('libraryMeta', () => {
  it('shows the style and the duration for a ready story', () => {
    expect(metaOf({ state: 'ready', durationSec: 151 })).toBe('Факты · 2:31');
  });

  it('shows the status word of the other lists instead of the duration', () => {
    expect(metaOf({ state: 'not_ready', durationSec: null })).toBe('Факты · Не готова');
    expect(metaOf({ state: 'creating', durationSec: null })).toBe('Факты · Создаётся · ~3 мин');
    expect(metaOf({ state: 'failed', durationSec: null })).toBe('Факты · Не удалось');
  });
});
