import type { TopicRow } from '@sleep-stories/contracts';
import { deriveTopicRow } from '../../topics/topic-list/topic-rows';
import { deriveStoryMenu } from './story-menu';

const base = {
  id: '7d1c7f0e-2f3b-4a59-9d57-0e4b6a8a1c11',
  title: 'Тема',
  style: 'facts',
  heard: true,
} as const;

const menuOf = (row: Record<string, unknown>) =>
  deriveStoryMenu(deriveTopicRow({ ...base, inQueue: false, ...row } as TopicRow));

describe('deriveStoryMenu', () => {
  it('offers to add a story that is not in the queue', () => {
    const menu = menuOf({ state: 'ready', durationSec: 151 });
    expect(menu.inQueue).toBe(false);
    expect(menu.toggle.label).toBe('Добавить в очередь');
  });

  it('offers to remove a queued story', () => {
    const menu = menuOf({ state: 'ready', durationSec: 151, inQueue: true });
    expect(menu.inQueue).toBe(true);
    expect(menu.toggle.label).toBe('Убрать из очереди');
  });

  it('always offers «Отметить как не прослушанную», whatever the state', () => {
    for (const row of [
      { state: 'ready', durationSec: 151 },
      { state: 'not_ready', durationSec: null },
      { state: 'creating', durationSec: null },
      { state: 'failed', durationSec: null },
    ]) {
      expect(menuOf(row).markUnheard?.label).toBe('Отметить как не прослушанную');
    }
  });

  it('writes the style and the duration of a ready story, and never «Прослушана»', () => {
    expect(menuOf({ state: 'ready', durationSec: 151 }).meta).toBe('Факты · 2:31');
  });

  it('writes the status word instead of the duration when the story is not ready', () => {
    expect(menuOf({ state: 'not_ready', durationSec: null }).meta).toBe('Факты · Не готова');
    expect(menuOf({ state: 'creating', durationSec: null }).meta).toBe('Факты · Создаётся · ~3 мин');
    expect(menuOf({ state: 'failed', durationSec: null }).meta).toBe('Факты · Не удалось');
  });
});
