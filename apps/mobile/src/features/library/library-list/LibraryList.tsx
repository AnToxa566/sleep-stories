import { SectionList, StyleSheet, View } from 'react-native';
import type { ReactElement } from 'react';
import { Text } from '../../../ui/typography/typography';
import { strings } from '../../../strings';
import { colors, spacing, typeSizes } from '../../../theme/tokens';
import type { TopicRowView } from '../../topics/topic-list/topic-rows';
import type { DateGroupKey } from '../date-groups/date-groups';
import { LibraryRow } from './LibraryRow';

export type LibrarySection = { key: DateGroupKey; data: TopicRowView[] };

type Props = {
  sections: LibrarySection[];
  // The heading of the screen, scrolled with the list.
  header: ReactElement;
  onOpenMenu: (view: TopicRowView) => void;
};

// The groups of «Библиотека» (design frame 4a): a small uppercase label with a hairline under
// it, then the rows. The labels scroll away with the list (no sticky headers).
export function LibraryList({ sections, header, onOpenMenu }: Props) {
  return (
    <SectionList
      sections={sections}
      keyExtractor={(view) => view.id}
      ListHeaderComponent={header}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={styles.groupWrap}>
          <Text accessibilityRole="header" style={styles.group}>
            {strings.library.groups[section.key]}
          </Text>
          <View style={styles.rule} />
        </View>
      )}
      renderItem={({ item }) => (
        <View style={styles.rowWrap}>
          <LibraryRow view={item} onOpen={onOpenMenu} />
        </View>
      )}
      contentContainerStyle={{ paddingBottom: spacing.lg }}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  groupWrap: { paddingHorizontal: spacing.xxl, marginTop: 28 },
  group: {
    color: colors.muted,
    fontSize: typeSizes.eyebrow,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    fontWeight: '500',
    marginBottom: 6,
  },
  rule: { height: 1, backgroundColor: colors.hairline },
  rowWrap: { paddingHorizontal: spacing.xxl },
});
