import { Pressable, StyleSheet, Text } from 'react-native';
import { supabase } from '@/lib/supabase';
import { colors, radius, spacing } from '@/constants/theme';

export default function SignOutButton() {
  async function onSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Error signing out:', error);
  }

  return (
    <Pressable
      onPress={onSignOut}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.label}>Sign out</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  label: { fontSize: 15, fontWeight: '600', color: colors.primaryDark },
  pressed: { opacity: 0.8 },
});