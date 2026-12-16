import { StyleSheet, View } from 'react-native';
import { Text } from '../../../ui/typography/typography';
import { colors, typeSizes } from '../../../theme/tokens';
import { BottomSheet } from '../../../ui/layout/BottomSheet';
import { MenuEntryRow } from '../../../ui/menu/MenuEntryRow';
import type { TopicMenuView } from './topic-menu';

type Props = {
  visible: boolean;
  onClose: () => void;
  // Kept after the sheet closes so its content does not blank out during the slide.
  menu: TopicMenuView | null;
  // «Добавить в очередь» or «Убрать из очереди»: the same action as the «+» / «✓» button.
  onToggle: () => void;
  // «Отметить как не прослушанную»: removes the heard mark of this topic's story.
  onMarkUnheard: () => void;
};

// The menu of one topic on «Темы» (design frame 2b·4): title and data line, then add or remove,
// then «Отметить как не прослушанную» (only for heard topics). «Убрать из очереди» has no accent
// tone here, unlike «Убрать» on «Сегодня» (owner).
export function TopicMenuSheet({ visible, onClose, menu, onToggle, onMarkUnheard }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {menu ? (
        <View>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={2}>
              {menu.title}
            </Text>
            <Text style={styles.meta}>{menu.meta}</Text>
          </View>
          <MenuEntryRow
            icon={menu.inQueue ? 'close' : 'plus'}
            entry={menu.toggle}
            onPress={onToggle}
          />
          {menu.markUnheard ? (
            <MenuEntryRow icon="check" entry={menu.markUnheard} onPress={onMarkUnheard} />
          ) : null}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: { gap: 5, paddingTop: 20, paddingBottom: 18 },
  title: { color: colors.text, fontSize: 19, fontWeight: '500' },
  meta: { color: colors.muted, fontSize: typeSizes.small },
});
