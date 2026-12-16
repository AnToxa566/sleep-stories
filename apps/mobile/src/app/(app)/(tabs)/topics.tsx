import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../../ui/typography/typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInterests } from '../../../api/catalogue/use-interests';
import { useMe } from '../../../api/me/use-me';
import { HintSheet } from '../../../features/today/sheets/HintSheet';
import {
  useAddToQueue,
  useMarkUnheard,
  useQueue,
  useRemoveQueueItem,
} from '../../../features/today/queue-data/queue-queries';
import { deriveHintText } from '../../../features/today/queue-list/rows';
import { QUEUE_PLATE_HEIGHT, QueuePlate } from '../../../features/topics/topic-list/QueuePlate';
import { SuggestEmpty, SuggestFooter } from '../../../features/topics/suggest/SuggestEntry';
import { SuggestSheet } from '../../../features/topics/suggest/SuggestSheet';
import { formatClock } from '../../../format/clock/clock';
import { useTopicSuggestion } from '../../../features/topics/suggest/suggest-queries';
import {
  hasChoice,
  initialSelection,
  sheetCaption,
  sheetOptions,
  toRequest,
  toggle,
  type SheetOptions,
  type SheetSelection,
} from '../../../features/topics/suggest/suggest-sheet';
import { TopicFilterBar } from '../../../features/topics/filter/TopicFilterBar';
import { TopicQueueRow } from '../../../features/topics/topic-list/TopicRow';
import { TopicMenuSheet } from '../../../features/topics/topic-menu/TopicMenuSheet';
import { deriveTopicMenu } from '../../../features/topics/topic-menu/topic-menu';
import {
  READY_PARAM,
  filterFromParams,
  keepOwnStyles,
  readyParamRequested,
  withReady,
  type TopicFilter,
} from '../../../features/topics/filter/topic-filter';
import {
  deriveTopicRow,
  queueItemIdByTopic,
  showQueuePlate,
  type TopicRowView,
} from '../../../features/topics/topic-list/topic-rows';
import { useTopics } from '../../../features/topics/topic-data/use-topics';
import { strings } from '../../../strings';
import { colors, spacing, typeSizes } from '../../../theme/tokens';
import { NightBackground } from '../../../ui/layout/NightBackground';
import { SecondaryButton } from '../../../ui/buttons/SecondaryButton';
import { SkeletonRows } from '../../../ui/status/SkeletonRows';
import { showToast } from '../../../ui/toast/toast-store';
import { ToastHost } from '../../../ui/toast/ToastHost';

// The screen «Темы» (design frame s-topics): the heading, the filter chips, the list of topics
// with a «+» / «✓» button on each and the plate «В очереди: N». A tab of the tabs navigator:
// the bottom bar belongs to the layout, and the screen stays mounted (with its filter and scroll
// position) while «Сегодня» is open; the list is read again each time the tab gains focus.
//
// A tap on «+» adds the topic to the end of the queue, a tap on «✓» takes it out again (with
// the toast «Убрали …»). A tap on the row itself opens the topic menu (design frame 2b·4): the
// same add or remove, and «Отметить как не прослушанную» for a heard topic. None of this creates
// a story: no generation is spent here (AGENTS.md architecture rule 10).
// The field «Расскажи про…» of the design is not built yet.
//
// «Подобрать новые темы» (design frames 2e to 2e·7): «Ещё темы» in the heading, the block at
// the end of the list and the empty filter open one sheet. Its button starts one topic
// suggestion (a cheap model call, within the cap of 5 per 24 hours); it never creates a story
// (rule 10). While a suggestion runs, the three entries are inactive; its end shows a snackbar
// and the new topics appear at the top of the list.

const showErrorToast = (message: string) => showToast({ label: message });

const NO_OPTIONS: SheetOptions = { interests: [], styles: [] };
const NOTHING: SheetSelection = { interests: new Set(), styles: new Set() };

// Distance from the bottom edge of the toast to the bottom bar in the design: 16 px (above the
// plate when the plate is shown).
const TOAST_GAP = 16;

export default function Topics() {
  const router = useRouter();
  const focused = useIsFocused();
  const params = useLocalSearchParams<{ [READY_PARAM]?: string | string[] }>();
  // The filter starts from the route («готовые истории» on «Сегодня» opens it with «Только готовые»).
  const [filter, setFilter] = useState<TopicFilter>(() => filterFromParams(params[READY_PARAM]));
  const readyParam = params[READY_PARAM];
  // The screen is already mounted when «готовые истории» is tapped, so the parameter arrives
  // later: choose «Только готовые» and clear it. The effect sets a filter and a route parameter only;
  // it starts nothing and costs nothing (AGENTS.md architecture rule 10).
  useEffect(() => {
    if (!readyParamRequested(readyParam)) return;
    setFilter((current) => withReady(current, 'ready'));
    // The merge keeps the key with the value undefined, which the hook reports as absent.
    router.setParams({ [READY_PARAM]: undefined });
  }, [readyParam, router]);
  const [hintOpen, setHintOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  // The topic menu. `menuRow` is the row as it was when tapped and stays after closing, so the
  // label and the action always agree and the sheet does not change while it slides out.
  const [menuRow, setMenuRow] = useState<TopicRowView | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selection, setSelection] = useState<SheetSelection>(NOTHING);

  const preferences = useMe().data?.preferences ?? null;
  // A style removed in «Настройки» drops out of the filter. The effect sets a filter only; the
  // list is then read for it, which creates no job and costs nothing (AGENTS.md architecture
  // rule 10). An unchanged filter is the same object, so it cannot loop.
  const personStyles = preferences?.styles;
  useEffect(() => {
    setFilter((current) => keepOwnStyles(current, personStyles));
  }, [personStyles]);
  const catalogue = useInterests().data?.interests;
  const options = useMemo(
    () =>
      preferences === null || catalogue === undefined
        ? NO_OPTIONS
        : sheetOptions(preferences, catalogue),
    [preferences, catalogue],
  );
  const onSuggestionFinished = useCallback((result: 'succeeded' | 'failed') => {
    const copy = strings.topics.suggest.toasts;
    showToast(
      result === 'succeeded'
        ? { label: copy.doneLabel, title: copy.doneTitle, kind: 'suggestDone' }
        : { label: '', title: copy.failedTitle, kind: 'suggestFailed' },
    );
  }, []);
  const onSuggestionStarted = useCallback(() => {
    const copy = strings.topics.suggest.toasts;
    showToast({ label: copy.startedLabel, title: copy.startedTitle, kind: 'suggestStarted' });
  }, []);
  const suggestion = useTopicSuggestion({
    onStarted: onSuggestionStarted,
    onFinished: onSuggestionFinished,
    onError: showErrorToast,
  });
  const { suggesting, start: startSuggestion } = suggestion;

  const topics = useTopics(filter, { refetchOnFocus: true });
  const queue = useQueue();
  const queueItems = queue.data?.items;
  const queueCount = queueItems?.length ?? 0;

  const add = useAddToQueue({ onError: showErrorToast });
  const remove = useRemoveQueueItem({
    onError: showErrorToast,
    onRemoved: (title) =>
      showToast({ label: strings.today.toasts.removed, title, kind: 'remove' }),
  });
  const markUnheard = useMarkUnheard({ onError: showErrorToast });
  const addMutate = add.mutate;
  const removeMutate = remove.mutate;

  const itemByTopic = useMemo(() => queueItemIdByTopic(queueItems ?? []), [queueItems]);
  const views = useMemo(
    () => (topics.data?.topics ?? []).map(deriveTopicRow),
    [topics.data],
  );

  const onToggle = useCallback(
    (view: TopicRowView) => {
      if (view.inQueue) {
        // ✓ takes the topic's queue item out. Without a known item (the queue has not loaded
        // yet) the tap does nothing; the next read of the queue settles it.
        const itemId = itemByTopic.get(view.id);
        if (itemId !== undefined) removeMutate(itemId);
      } else {
        addMutate([view.id]);
      }
    },
    [itemByTopic, addMutate, removeMutate],
  );
  const openMenu = useCallback((view: TopicRowView) => {
    setMenuRow(view);
    setMenuOpen(true);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const onMenuToggle = () => {
    setMenuOpen(false);
    if (menuRow !== null) onToggle(menuRow);
  };
  const onMenuMarkUnheard = () => {
    setMenuOpen(false);
    if (menuRow !== null) markUnheard.mutate(menuRow.id);
  };
  const openHint = useCallback(() => setHintOpen(true), []);
  const closeHint = useCallback(() => setHintOpen(false), []);
  const openQueue = useCallback(() => router.navigate('/home'), [router]);

  // Whichever entry opens it, the sheet ticks every interest and the styles of the filter, or
  // every style while the filter has none (owner, 2026-11-23).
  const openSheet = useCallback(() => {
    if (suggesting || options.styles.length === 0) return;
    setSelection(initialSelection(options, filter.styles));
    setSheetOpen(true);
  }, [suggesting, options, filter.styles]);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const toggleInterest = useCallback(
    (key: string) => setSelection((current) => ({ ...current, interests: toggle(current.interests, key) })),
    [],
  );
  const toggleStyle = useCallback(
    (key: string) => setSelection((current) => ({ ...current, styles: toggle(current.styles, key) })),
    [],
  );
  // «Изменить» opens the screen that edits that choice; back returns to «Темы», with the sheet
  // closed.
  const openEditInterests = useCallback(() => {
    setSheetOpen(false);
    router.navigate('/edit-interests');
  }, [router]);
  const openEditStyles = useCallback(() => {
    setSheetOpen(false);
    router.navigate('/edit-styles');
  }, [router]);
  const suggestions = suggestion.status?.suggestions;
  const canGo = suggestions !== undefined && suggestions.left > 0 && hasChoice(selection) && !suggesting;
  // The person's tap on «Подобрать темы», and only that, starts a suggestion.
  const go = useCallback(() => {
    if (!canGo) return;
    setSheetOpen(false);
    startSuggestion(toRequest(selection));
  }, [canGo, selection, startSuggestion]);
  const caption =
    suggestions === undefined ? '' : sheetCaption(selection, suggestions, formatClock);

  const plateShown = showQueuePlate(queueCount);
  const listBottom = (plateShown ? QUEUE_PLATE_HEIGHT : 0) + spacing.lg;
  const toastOffset = (plateShown ? QUEUE_PLATE_HEIGHT : 0) + TOAST_GAP;

  const header = (
    <View>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {strings.topics.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.topics.suggest.headerButton}
          accessibilityState={{ disabled: suggesting }}
          disabled={suggesting}
          onPress={openSheet}
          style={({ pressed }) => [
            styles.more,
            suggesting && styles.inactive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.moreLabel}>{strings.topics.suggest.headerButton}</Text>
        </Pressable>
      </View>
      <View style={styles.filters}>
        <TopicFilterBar filter={filter} onChange={setFilter} />
      </View>
      <View style={styles.rule} />
    </View>
  );

  return (
    <View style={styles.root}>
      <NightBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        {topics.data === undefined && topics.isError ? (
          <View style={styles.plain}>
            {header}
            <View style={styles.failed}>
              <Text style={styles.failedTitle}>{strings.topics.errors.loadFailed}</Text>
              <Text style={styles.failedBody}>{strings.topics.errors.loadFailedBody}</Text>
              <SecondaryButton
                label={strings.topics.errors.retry}
                onPress={() => void topics.refetch()}
              />
            </View>
          </View>
        ) : topics.data === undefined ? (
          <View style={styles.plain}>
            {header}
            <View style={styles.skeletons}>
              <SkeletonRows count={6} numbered={false} />
            </View>
          </View>
        ) : (
          <FlatList
            data={views}
            keyExtractor={(view) => view.id}
            ListHeaderComponent={header}
            ListEmptyComponent={
              <View style={styles.rowWrap}>
                <SuggestEmpty
                  suggesting={suggesting}
                  onOpen={openSheet}
                  styleCount={filter.styles.length}
                />
              </View>
            }
            ListFooterComponent={
              views.length > 0 ? (
                <View style={styles.rowWrap}>
                  <SuggestFooter suggesting={suggesting} onOpen={openSheet} />
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <View style={styles.rowWrap}>
                <TopicQueueRow
                  view={item}
                  onOpenHint={openHint}
                  onToggle={onToggle}
                  onOpenMenu={openMenu}
                />
              </View>
            )}
            contentContainerStyle={{ paddingBottom: listBottom }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
      <QueuePlate count={queueCount} onOpenQueue={openQueue} />
      <TopicMenuSheet
        visible={menuOpen}
        onClose={closeMenu}
        menu={menuRow === null ? null : deriveTopicMenu(menuRow)}
        onToggle={onMenuToggle}
        onMarkUnheard={onMenuMarkUnheard}
      />
      <HintSheet
        visible={hintOpen}
        onClose={closeHint}
        text={queue.data ? deriveHintText(queue.data.generations) : ''}
      />
      <SuggestSheet
        visible={sheetOpen}
        onClose={closeSheet}
        options={options}
        selection={selection}
        onToggleInterest={toggleInterest}
        onToggleStyle={toggleStyle}
        onChangeInterests={openEditInterests}
        onChangeStyles={openEditStyles}
        canGo={canGo}
        onGo={go}
        caption={caption}
      />
      {focused ? <ToastHost bottomOffset={toastOffset} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  plain: { flex: 1 },
  skeletons: { marginHorizontal: spacing.xxl },
  heading: {
    paddingHorizontal: spacing.xxl,
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  // The negative vertical margin keeps the 44 button from making the row taller than the
  // title: a taller row centres the title and pushes it below the one on «Настройки».
  more: {
    height: 44,
    marginVertical: -4,
    marginRight: -8,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  moreLabel: { color: colors.accent, fontSize: typeSizes.body, fontWeight: '500' },
  inactive: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  title: { color: colors.text, fontSize: typeSizes.title, fontWeight: '400' },
  filters: { marginTop: spacing.md },
  rule: {
    height: 1,
    marginTop: spacing.md,
    marginHorizontal: spacing.xxl,
    backgroundColor: colors.hairline,
  },
  rowWrap: { paddingHorizontal: spacing.xxl },
  failed: { marginTop: 34, marginHorizontal: spacing.xxl, gap: 12 },
  failedTitle: { color: colors.text, fontSize: 21, fontWeight: '500' },
  failedBody: { color: colors.muted, fontSize: typeSizes.body, lineHeight: 22, marginBottom: 12 },
});
