import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/constants/theme';

export type PinnedSighting = {
  id: string;
  name: string;
  date: string;
  image: string | number;
};

type Props = {
  sightings: PinnedSighting[];
};

export function PinnedSightings({ sightings }: Props) {
  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>Pinned Sightings</Text>

      {sightings.length === 0 ? (
        <Text style={styles.empty}>No pinned sightings yet.</Text>
      ) : (
        <View style={styles.grid}>
          {sightings.map((sighting) => (
            <View key={sighting.id} style={styles.card}>
              <Image source={sighting.image} style={styles.image} contentFit="cover" />
              <Text style={styles.label} numberOfLines={1}>
                {sighting.name} - {sighting.date}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexGrow: 1,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  heading: { ...typography.heading, textAlign: 'center' },
  empty: { ...typography.caption, textAlign: 'center' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
  },
  card: {
    width: '48%',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    padding: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md - 4,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  label: { ...typography.body, fontSize: 12, paddingHorizontal: spacing.xs },
});