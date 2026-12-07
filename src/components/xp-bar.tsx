import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  xp: number;
  xpGoal: number;
  level: number;
};

export function XpBar({ xp, xpGoal, level }: Props) {
  const progress = xpGoal > 0 ? Math.min(xp / xpGoal, 1) : 0;

  return (
    <View style={styles.row}>
      <View style={styles.barColumn}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.count}>
          {xp?.toLocaleString()} / {xpGoal?.toLocaleString()}
        </Text>
      </View>
      <View style={styles.level}>
        <Text style={styles.levelLabel}>LEVEL</Text>
        <Text style={styles.levelNumber}>{level}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barColumn: { flex: 1, gap: spacing.xs },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  count: { fontSize: 10, color: colors.textMuted },
  level: { alignItems: 'center' },
  levelLabel: { ...typography.label, fontSize: 9 },
  levelNumber: { fontSize: 18, fontWeight: '800', color: colors.text },
});