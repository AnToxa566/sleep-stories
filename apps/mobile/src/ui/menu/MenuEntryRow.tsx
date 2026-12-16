import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../typography/typography';
import { colors, typeSizes } from '../../theme/tokens';
import { Icon, type IconName } from '../icons/icons';

// One action of a menu sheet. `enabled: false` keeps the row on screen, dimmed and inert.
export interface MenuEntry {
  readonly label: string;
  readonly detail: string | null;
  readonly enabled: boolean;
}

type Props = {
  icon: IconName;
  entry: MenuEntry;
  onPress?: () => void;
  tone?: 'normal' | 'accent';
  chevron?: boolean;
};

export function MenuEntryRow({ icon, entry, onPress, tone = 'normal', chevron = false }: Props) {
  const dim = !entry.enabled;
  const color = dim ? colors.placeholder : tone === 'accent' ? colors.accent : colors.textSoft;
  // «Создать сейчас · 1 из 3» keeps its detail on the right; the others under the label.
  const detailOnRight = chevron === false && icon === 'circleDashed' && entry.enabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.detail ? `${entry.label}, ${entry.detail}` : entry.label}
      accessibilityState={{ disabled: dim }}
      disabled={dim || onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.entry, pressed && styles.pressed]}
    >
      <Icon name={icon} size={22} color={color} />
      <View style={styles.entryTexts}>
        <Text style={[styles.entryLabel, { color }]}>{entry.label}</Text>
        {entry.detail && !detailOnRight ? <Text style={styles.detail}>{entry.detail}</Text> : null}
      </View>
      {entry.detail && detailOnRight ? <Text style={styles.detail}>{entry.detail}</Text> : null}
      {chevron ? <Icon name="chevronRight" size={16} color={colors.muted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  entry: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  pressed: { opacity: 0.7 },
  entryTexts: { flex: 1, gap: 4 },
  entryLabel: { fontSize: typeSizes.input },
  detail: { color: colors.muted, fontSize: typeSizes.small, fontVariant: ['tabular-nums'] },
});
