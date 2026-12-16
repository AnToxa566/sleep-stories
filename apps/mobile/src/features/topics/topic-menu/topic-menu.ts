import { strings } from '../../../strings';
import type { MenuEntry } from '../../../ui/menu/MenuEntryRow';
import type { TopicRowView } from '../topic-list/topic-rows';

// What the menu of one topic on «Темы» shows. No React Native: unit-tested. No entry starts a
// story (AGENTS.md architecture rule 10): adding or removing only edits the queue.
export interface TopicMenuView {
  readonly title: string;
  // «Факты · 2:31 · Прослушана»
  readonly meta: string;
  // Adds the topic to the queue, or takes it out when `inQueue`.
  readonly toggle: MenuEntry;
  readonly inQueue: boolean;
  // «Отметить как не прослушанную». Only for heard topics, whatever their state (null otherwise).
  readonly markUnheard: MenuEntry | null;
}

export function deriveTopicMenu(row: TopicRowView): TopicMenuView {
  const copy = strings.topics;
  // The duration of a ready topic, the status word of a creating or failed one, else «Не готова».
  const status = row.durationText ?? row.statusLabel ?? copy.row.notReady;
  const parts = [row.styleLabel, status, ...(row.heard ? [copy.row.heard] : [])];
  return {
    title: row.title,
    meta: parts.join(' · '),
    toggle: {
      label: row.inQueue ? copy.menu.removeFromQueue : copy.menu.addToQueue,
      detail: null,
      enabled: true,
    },
    inQueue: row.inQueue,
    markUnheard: row.heard
      ? { label: strings.today.menu.markUnheard, detail: null, enabled: true }
      : null,
  };
}
