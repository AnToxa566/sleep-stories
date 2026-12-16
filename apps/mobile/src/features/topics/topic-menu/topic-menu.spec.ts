import type { TopicRow } from '@sleep-stories/contracts';
import { deriveTopicRow } from '../topic-list/topic-rows';
import { deriveTopicMenu } from './topic-menu';

type Flags = { readonly inQueue?: boolean; readonly heard?: boolean };

function menuFor(state: TopicRow['state'], { inQueue = false, heard = false }: Flags = {}) {
  const base = {
    id: '00000000-0000-4000-8000-000000000001',
    title: 'Topic',
    style: 'facts' as const,
    inQueue,
    heard,
  };
  return deriveTopicMenu(
    deriveTopicRow(
      state === 'ready'
        ? { ...base, state, durationSec: 151 }
        : { ...base, state, durationSec: null },
    ),
  );
}

const STATES = ['ready', 'not_ready', 'creating', 'failed'] as const;

describe('deriveTopicMenu', () => {
  it('offers to add a topic that is not in the queue', () => {
    const menu = menuFor('ready');
    expect(menu.inQueue).toBe(false);
    expect(menu.toggle).toEqual({ label: 'Добавить в очередь', detail: null, enabled: true });
  });

  it('offers to remove a queued topic', () => {
    const menu = menuFor('ready', { inQueue: true });
    expect(menu.inQueue).toBe(true);
    expect(menu.toggle).toEqual({ label: 'Убрать из очереди', detail: null, enabled: true });
  });

  it.each(STATES)('offers no «не прослушанную» for a %s topic that was not heard', (state) => {
    expect(menuFor(state).markUnheard).toBeNull();
  });

  it.each(STATES)('offers «не прослушанную» for a heard %s topic', (state) => {
    expect(menuFor(state, { heard: true }).markUnheard).toEqual({
      label: 'Отметить как не прослушанную',
      detail: null,
      enabled: true,
    });
  });

  it.each([
    ['ready', false, 'Факты · 2:31'],
    ['ready', true, 'Факты · 2:31 · Прослушана'],
    ['not_ready', true, 'Факты · Не готова · Прослушана'],
    ['creating', false, 'Факты · Создаётся'],
    ['failed', false, 'Факты · Не удалось'],
  ] as const)('writes the data line of a %s topic (heard: %s)', (state, heard, line) => {
    expect(menuFor(state, { heard }).meta).toBe(line);
  });
});
