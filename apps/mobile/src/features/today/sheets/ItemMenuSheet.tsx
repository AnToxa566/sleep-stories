import { StyleSheet, View } from 'react-native';
import { Text } from '../../../ui/typography/typography';
import { colors, typeSizes } from '../../../theme/tokens';
import { BottomSheet } from '../../../ui/layout/BottomSheet';
import { MenuEntryRow } from '../../../ui/menu/MenuEntryRow';
import type { MenuView } from '../queue-list/rows';

type Props = {
  visible: boolean;
  onClose: () => void;
  // Kept after the sheet closes so its content does not blank out during the slide.
  menu: MenuView | null;
  // «Создать сейчас»: starts ONE explicit generation (rule 10). A tap only.
  onCreateNow: () => void;
  onAnother: () => void;
  // «Выбрать из тем»: opens the replace screen for this item.
  onChooseFromTopics: () => void;
  // «Отметить как не прослушанную»: removes the heard mark of this item's story.
  onMarkUnheard: () => void;
  onRemove: () => void;
};

// The menu of one queue item (design frame 2a·8): header with number, title and status, then
// «Создать сейчас» (only for items that need a generation), «Другая история», «Выбрать из
// тем» (opens the replace screen), «Отметить как не прослушанную» (only for heard items) and
// «Убрать».
export function ItemMenuSheet({
  visible,
  onClose,
  menu,
  onCreateNow,
  onAnother,
  onChooseFromTopics,
  onMarkUnheard,
  onRemove,
}: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {menu ? (
        <View>
          <View style={styles.header}>
            <Text style={styles.position}>{menu.position}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {menu.title}
            </Text>
            <Text style={styles.meta}>{menu.meta}</Text>
          </View>
          {menu.createNow ? (
            <MenuEntryRow icon="circleDashed" entry={menu.createNow} onPress={onCreateNow} />
          ) : null}
          <MenuEntryRow icon="refresh" entry={menu.another} onPress={onAnother} />
          <MenuEntryRow icon="compass" entry={menu.chooseFromTopics} onPress={onChooseFromTopics} chevron />
          {menu.markUnheard ? (
            <MenuEntryRow icon="check" entry={menu.markUnheard} onPress={onMarkUnheard} />
          ) : null}
          <MenuEntryRow icon="close" entry={menu.remove} onPress={onRemove} tone="accent" />
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: { gap: 5, paddingTop: 20, paddingBottom: 18 },
  position: {
    color: colors.accent,
    fontSize: typeSizes.eyebrow,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  title: { color: colors.text, fontSize: 19, fontWeight: '500' },
  meta: { color: colors.muted, fontSize: typeSizes.small },
});
