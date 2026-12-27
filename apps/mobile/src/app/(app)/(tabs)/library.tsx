import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { groupByDate } from '../../../features/library/date-groups/date-groups';
import { useLibrary } from '../../../features/library/library-data/use-library';
import { LibraryEmpty } from '../../../features/library/library-list/LibraryEmpty';
import {
  LibraryList,
  type LibrarySection,
} from '../../../features/library/library-list/LibraryList';
import { deriveTopicRow } from '../../../features/topics/topic-list/topic-rows';
import { strings } from '../../../strings';
import { colors, spacing, typeSizes } from '../../../theme/tokens';
import { SecondaryButton } from '../../../ui/buttons/SecondaryButton';
import { NightBackground } from '../../../ui/layout/NightBackground';
import { SkeletonRows } from '../../../ui/status/SkeletonRows';
import { Text } from '../../../ui/typography/typography';

// The screen «Библиотека» (design library.dc.html, frames 4a and 4a·2): the stories the person
// has heard, in groups by the calendar date of the listen on this phone («Сегодня», «Вчера»,
// «На этой неделе», «Ранее»). A tab of the tabs navigator, so it stays mounted and the list is
// read again each time the tab gains focus. It only reads: no story, no generation
// (AGENTS.md architecture rule 10). The rows are not tappable yet; the story menu is built
// separately. «Слушать снова», the inline expansion, ratings and favourites of the design are
// not built.
//
// The route holds the screen logic (as `topics.tsx` does) because `features/library` may not
// import `features/today`.
export default function Library() {
  const router = useRouter();
  const library = useLibrary();
  const { data, dataUpdatedAt } = library;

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
          <LibraryList sections={sections} header={header} />
        )}
      </SafeAreaView>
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
