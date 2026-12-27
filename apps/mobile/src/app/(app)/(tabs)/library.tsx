import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useAddToQueue,
  useMarkUnheard,
  useQueue,
  useRemoveQueueItem,
} from '../../../features/today/queue-data/queue-queries';
import { groupByDate } from '../../../features/library/date-groups/date-groups';
import { useLibrary } from '../../../features/library/library-data/use-library';
import { LibraryEmpty } from '../../../features/library/library-list/LibraryEmpty';
import {
  LibraryList,
  type LibrarySection,
} from '../../../features/library/library-list/LibraryList';
import { deriveStoryMenu } from '../../../features/library/story-menu/story-menu';
import {
  deriveTopicRow,
  queueItemIdByTopic,
  type TopicRowView,
} from '../../../features/topics/topic-list/topic-rows';
import { TopicMenuSheet } from '../../../features/topics/topic-menu/TopicMenuSheet';
import { strings } from '../../../strings';
import { colors, spacing, typeSizes } from '../../../theme/tokens';
import { SecondaryButton } from '../../../ui/buttons/SecondaryButton';
import { NightBackground } from '../../../ui/layout/NightBackground';
import { SkeletonRows } from '../../../ui/status/SkeletonRows';
import { showToast } from '../../../ui/toast/toast-store';
import { ToastHost } from '../../../ui/toast/ToastHost';
import { Text } from '../../../ui/typography/typography';

// The screen «Библиотека» (design library.dc.html, frames 4a and 4a·2): the stories the person
// has heard, in groups by the calendar date of the listen on this phone («Сегодня», «Вчера»,
// «На этой неделе», «Ранее»). A tab of the tabs navigator, so it stays mounted and the list is
// read again each time the tab gains focus. It only reads: no story, no generation
// (AGENTS.md architecture rule 10). A tap on a row opens the story menu (design frame 4a·1):
// add the story to the queue or take it out, and «Отметить как не прослушанную», which removes it
// from the library. Both only edit the queue or the heard mark; neither plays or creates a story.
// The feedback is that of «Темы»: the toast «Убрали …» for a removal, the error toast for a
// failure, nothing for a success. «Слушать снова», the inline expansion, ratings and favourites
// of the design are not built.
//
// The route holds the screen logic (as `topics.tsx` does) because `features/library` may not
// import `features/today`.
const showErrorToast = (message: string) => showToast({ label: message });

// Distance from the bottom edge of the toast to the bottom bar in the design: 16 px (as on «Темы»).
const TOAST_GAP = 16;

export default function Library() {
  const router = useRouter();
  const focused = useIsFocused();
  const library = useLibrary();
  const { data, dataUpdatedAt } = library;
  const queue = useQueue();
  const itemByTopic = useMemo(() => queueItemIdByTopic(queue.data?.items ?? []), [queue.data]);

  // The story menu. `menuRow` is the row as it was when tapped and stays after closing, so the
  // label and the action always agree and the sheet does not change while it slides out.
  const [menuRow, setMenuRow] = useState<TopicRowView | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const add = useAddToQueue({ onError: showErrorToast });
  const remove = useRemoveQueueItem({
    onError: showErrorToast,
    onRemoved: (title) =>
      showToast({ label: strings.today.toasts.removed, title, kind: 'remove' }),
  });
  const markUnheard = useMarkUnheard({ onError: showErrorToast });
  const addMutate = add.mutate;
  const removeMutate = remove.mutate;
  const markUnheardMutate = markUnheard.mutate;

  const openMenu = useCallback((view: TopicRowView) => {
    setMenuRow(view);
    setMenuOpen(true);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const onMenuToggle = () => {
    setMenuOpen(false);
    if (menuRow === null) return;
    if (menuRow.inQueue) {
      // Takes the story's queue item out. Without a known item (the queue has not loaded yet)
      // the tap does nothing; the next read of the queue settles it.
      const itemId = itemByTopic.get(menuRow.id);
      if (itemId !== undefined) removeMutate(itemId);
    } else {
      // The row of «Библиотека» shows no ✓ for «in the queue», so the add is confirmed by a
      // toast (owner, 2026-12-27). It appears when the server has accepted the story.
      const { id, title } = menuRow;
      addMutate([id], {
        onSuccess: () =>
          showToast({ label: strings.library.toasts.added, title, kind: 'success' }),
      });
    }
  };
  const onMenuMarkUnheard = () => {
    setMenuOpen(false);
    if (menuRow !== null) markUnheardMutate(menuRow.id);
  };

  // `now` is read again with every fetch (`dataUpdatedAt`), so the groups follow the clock of the
  // phone after the tab is opened again; between two reads they are not recomputed.
  const sections = useMemo<LibrarySection[]>(
    () =>
      groupByDate(data?.topics ?? [], new Date()).map((group) => ({
        key: group.key,
        data: group.items.map(deriveTopicRow),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `dataUpdatedAt` is the trigger for `now`
    [data, dataUpdatedAt],
  );

  const header = (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>
        {strings.library.title}
      </Text>
      <Text style={styles.subtitle}>{strings.library.subtitle}</Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <NightBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        {data === undefined && library.isError ? (
          <View style={styles.plain}>
            {header}
            <View style={[styles.below, styles.failed]}>
              <Text style={styles.failedTitle}>{strings.library.errors.loadFailed}</Text>
              <Text style={styles.failedBody}>{strings.library.errors.loadFailedBody}</Text>
              <SecondaryButton
                label={strings.library.errors.retry}
                onPress={() => void library.refetch()}
              />
            </View>
          </View>
        ) : data === undefined ? (
          <View style={styles.plain}>
            {header}
            <View style={[styles.below, styles.skeletons]}>
              <SkeletonRows count={6} numbered={false} />
            </View>
          </View>
        ) : sections.length === 0 ? (
          <View style={styles.plain}>
            {header}
            <View style={styles.below}>
              <LibraryEmpty onOpenTopics={() => router.navigate('/topics')} />
            </View>
          </View>
        ) : (
          <LibraryList sections={sections} header={header} onOpenMenu={openMenu} />
        )}
      </SafeAreaView>
      <TopicMenuSheet
        visible={menuOpen}
        onClose={closeMenu}
        menu={menuRow === null ? null : deriveStoryMenu(menuRow)}
        onToggle={onMenuToggle}
        onMarkUnheard={onMenuMarkUnheard}
      />
      {focused ? <ToastHost bottomOffset={TOAST_GAP} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  plain: { flex: 1 },
  below: { marginHorizontal: spacing.xxl },
  heading: { marginTop: 24, paddingHorizontal: spacing.xxl },
  title: { color: colors.text, fontSize: typeSizes.title, fontWeight: '400' },
  subtitle: { color: colors.muted, fontSize: typeSizes.body, marginTop: 6 },
  skeletons: { marginTop: 28 },
  failed: { marginTop: 34, gap: 12 },
  failedTitle: { color: colors.text, fontSize: 21, fontWeight: '500' },
  failedBody: { color: colors.muted, fontSize: typeSizes.body, lineHeight: 22, marginBottom: 12 },
});
