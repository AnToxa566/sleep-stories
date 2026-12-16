import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useMe } from '../../../api/me/use-me';
import { strings } from '../../../strings';
import { spacing } from '../../../theme/tokens';
import { Chip } from '../../../ui/inputs/Chip';
import { FilterSheet } from './FilterSheet';
import { StyleFilterSheet } from './style-filter/StyleFilterSheet';
import {
  offeredStyles,
  showsStyleFilter,
  styleChipLabel,
  toggleStyle,
} from './style-filter/style-filter';
import {
  HEARD_OPTIONS,
  READY_OPTIONS,
  heardChipLabel,
  readyChipLabel,
  withHeard,
  withReady,
  type TopicFilter,
} from './topic-filter';

type Props = {
  filter: TopicFilter;
  onChange: (filter: TopicFilter) => void;
};

type OpenSheet = 'style' | 'ready' | 'heard' | null;

// The chips under the heading of «Темы» and «Замена» (design frames s-topics, s-replace):
// «Стиль», «Готовность» and «Прослушивание». A chip opens a sheet: «Стиль» takes any number of
// styles, the other two one choice; while something is chosen the chip is highlighted and shows
// it. «Стиль» is not there for a person with one style. The row scrolls sideways on a narrow
// phone. The filter state lives in the screen; only the open sheet lives here.
export function TopicFilterBar({ filter, onChange }: Props) {
  const [open, setOpen] = useState<OpenSheet>(null);
  // Only the person's own styles (GET /me, already cached by the gate).
  const personStyles = useMe().data?.preferences?.styles;
  const withStyleChip = showsStyleFilter(personStyles);
  const close = () => setOpen(null);
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={strings.topics.a11y.filters}
        contentContainerStyle={styles.content}
        style={styles.scroll}
      >
        {withStyleChip ? (
          <Chip
            opensSheet
            label={styleChipLabel(filter.styles)}
            selected={filter.styles.length > 0}
            onPress={() => setOpen('style')}
          />
        ) : null}
        <Chip
          opensSheet
          label={readyChipLabel(filter.ready)}
          selected={filter.ready !== 'all'}
          onPress={() => setOpen('ready')}
        />
        <Chip
          opensSheet
          label={heardChipLabel(filter.heard)}
          selected={filter.heard !== 'all'}
          onPress={() => setOpen('heard')}
        />
      </ScrollView>
      {withStyleChip ? (
        <StyleFilterSheet
          visible={open === 'style'}
          onClose={close}
          offered={offeredStyles(personStyles)}
          selected={filter.styles}
          onToggle={(style) =>
            onChange({ ...filter, styles: toggleStyle(filter.styles, style) })
          }
        />
      ) : null}
      <FilterSheet
        visible={open === 'ready'}
        onClose={close}
        title={strings.topics.filters.ready.title}
        options={READY_OPTIONS}
        value={filter.ready}
        onSelect={(ready) => onChange(withReady(filter, ready))}
      />
      <FilterSheet
        visible={open === 'heard'}
        onClose={close}
        title={strings.topics.filters.heard.title}
        options={HEARD_OPTIONS}
        value={filter.heard}
        onSelect={(heard) => onChange(withHeard(filter, heard))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xs,
  },
});
