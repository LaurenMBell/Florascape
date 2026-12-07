import { StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/avatar';
import { XpBar } from '@/components/xp-bar';
import { spacing, typography } from '@/constants/theme';

type Props = {
  displayName: string;
  avatarUri?: string;
  friendCount: number;
  totalSightings: number;
  level: number;
  xp: number;
  xpGoal: number;
  favoritePlant?: string;
};

export function ProfileHeader(props: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.stats}>
        <Text style={styles.statsHeading}>Stats:</Text>
        <Text style={typography.body}>
          Sightings: <Text style={styles.statValue}>{props.totalSightings}</Text>
        </Text>
        <Text style={typography.body}>
          Friends: <Text style={styles.statValue}>{props.friendCount}</Text>
        </Text>
        {props.favoritePlant ? (
          <Text style={typography.body}>
            Favorite: <Text style={styles.statValue}>{props.favoritePlant}</Text>
          </Text>
        ) : null}
      </View>

      <View style={styles.identity}>
        <Avatar uri={props.avatarUri} size={96} />
        <Text style={styles.username} numberOfLines={1}>
          @{props.displayName}
        </Text>
        <XpBar xp={props.xp} xpGoal={props.xpGoal} level={props.level} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  stats: { gap: spacing.xs },
  statsHeading: { ...typography.heading, marginBottom: spacing.xs },
  statValue: { fontWeight: '700' },
  identity: { width: 180, alignItems: 'center', gap: spacing.sm },
  username: { ...typography.username, fontSize: 14 },
});