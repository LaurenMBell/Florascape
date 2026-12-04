import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Screen from '@/components/screen';
import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Ionicons name="leaf" size={36} color={colors.onPrimary} />
            </View>
            <Text style={styles.appName}>Florascape</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </View>
            {children}
          </View>

          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

type FooterProps = {
  text: string;
  linkLabel: string;
  onPress: () => void;
};

export function AuthFooter({ text, linkLabel, onPress }: FooterProps) {
  return (
    <View style={styles.footer}>
      <Text style={typography.body}>{text} </Text>
      <Pressable onPress={onPress} hitSlop={8}>
        <Text style={styles.link}>{linkLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.xl,
  },
  brand: { alignItems: 'center', gap: spacing.sm },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontSize: 28, fontWeight: '800', color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  cardHeader: { gap: spacing.xs },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  link: { ...typography.body, fontWeight: '700', color: colors.primary },
});