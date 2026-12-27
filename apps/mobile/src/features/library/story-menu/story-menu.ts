import { deriveTopicMenu, type TopicMenuView } from '../../topics/topic-menu/topic-menu';
import type { TopicRowView } from '../../topics/topic-list/topic-rows';
import { libraryMeta } from '../library-list/library-meta';

// What the menu of one story in «Библиотека» shows (design frame 4a·1). It is the menu of a heard
// topic on «Темы» with two differences: the data line is the one of the library row (no
// «Прослушана»: every story here is heard), and «Отметить как не прослушанную» is always
// offered, because the server lists heard stories only. No entry plays or generates anything
// (AGENTS.md architecture rule 10): the first edits the queue, the second the heard mark.
export function deriveStoryMenu(row: TopicRowView): TopicMenuView {
  return { ...deriveTopicMenu({ ...row, heard: true }), meta: libraryMeta(row) };
}
