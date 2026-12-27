import { StyleSheet, View } from 'react-native';
import { Text } from '../../../ui/typography/typography';
import { strings } from '../../../strings';
import { colors, typeSizes } from '../../../theme/tokens';
import { SecondaryButton } from '../../../ui/buttons/SecondaryButton';

// Nothing heard yet (design frame 4a·2). The one action is the way to «Темы», where a person
// picks what to listen to; this screen creates nothing (AGENTS.md architecture rule 10).
export function LibraryEmpty({ onOpenTopics }: { onOpenTopics: () => void }) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{strings.library.empty.text}</Text>
      <SecondaryButton label={strings.library.empty.action} onPress={onOpenTopics} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 56, alignItems: 'flex-start', gap: 20 },
  text: { color: colors.muted, fontSize: typeSizes.body, lineHeight: 22 },
});
