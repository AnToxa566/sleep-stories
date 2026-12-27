import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../ui/typography/typography';
import { colors, typeSizes } from '../../../theme/tokens';
import type { TopicRowView } from '../../topics/topic-list/topic-rows';
import { libraryMeta } from './library-meta';

// Minimum height of a row in the design (frame 4a). A long title takes a second line (never a
// third) and the row grows with it.
const LIBRARY_ROW_MIN_HEIGHT = 72;

// A row of «Библиотека»: the title and the data line, nothing to tap and no «✓ Прослушана»
// (every row here is heard). The story menu comes with its own slice.
export const LibraryRow = memo(function LibraryRow({ view }: { view: TopicRowView }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={2}>
        {view.title}
      </Text>
      <Text style={styles.meta}>{libraryMeta(view)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: LIBRARY_ROW_MIN_HEIGHT,
    paddingVertical: 12,
    justifyContent: 'center',
    gap: 5,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  title: { color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '500' },
  meta: { color: colors.muted, fontSize: typeSizes.small, fontVariant: ['tabular-nums'] },
});
