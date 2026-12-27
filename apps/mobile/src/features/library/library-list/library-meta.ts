import { strings } from '../../../strings';
import type { TopicRowView } from '../../topics/topic-list/topic-rows';

// The data line of a library row: the style, then the duration of a ready story or the status
// word the other lists use («Не готова», «Создаётся · ~3 мин», «Не удалось»). The row derivation
// of «Темы» does the work (`deriveTopicRow`); this only joins its parts. «Не готова» is plain
// text here: the library row has no buttons, so no hint sheet.
export function libraryMeta(view: TopicRowView): string {
  const parts: string[] = [view.styleLabel];
  switch (view.state) {
    case 'ready':
      if (view.durationText !== null) parts.push(view.durationText);
      break;
    case 'not_ready':
      parts.push(strings.topics.row.notReady);
      break;
    case 'creating':
      if (view.statusLabel !== null) parts.push(view.statusLabel);
      if (view.statusDetail !== null) parts.push(view.statusDetail);
      break;
    case 'failed':
      if (view.statusLabel !== null) parts.push(view.statusLabel);
      break;
  }
  return parts.join(' · ');
}
