import type { StoryStyle } from '@sleep-stories/contracts';
import { StyleSheet, View } from 'react-native';
import { strings } from '../../../../strings';
import { colors } from '../../../../theme/tokens';
import { BottomSheet } from '../../../../ui/layout/BottomSheet';
import { StyleList } from '../../../../ui/story-styles/StyleList';
import { Text } from '../../../../ui/typography/typography';

type Props = {
  visible: boolean;
  onClose: () => void;
  offered: readonly StoryStyle[];
  selected: readonly StoryStyle[];
  onToggle: (style: StoryStyle) => void;
};

// The sheet behind the chip «Стиль» (design «2b·3а · Фильтр «Стиль» (несколько)»): the
// checkboxes of «Настройки» without their descriptions. Unlike the single-choice sheets a tap
// does not close it, and there is no «Готово»: the list behind follows each tap.
export function StyleFilterSheet({ visible, onClose, offered, selected, onToggle }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <Text accessibilityRole="header" style={styles.title}>
          {strings.topics.filters.style.title}
        </Text>
        <View style={styles.list}>
          <StyleList
            offered={offered}
            selected={selected}
            onToggle={onToggle}
            withDescriptions={false}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 8 },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '500',
    paddingTop: 22,
    paddingBottom: 14,
  },
  list: { borderTopWidth: 1, borderTopColor: colors.hairline },
});
