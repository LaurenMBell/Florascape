import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Avatar } from '@/components/avatar';
import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  displayName: string;
  avatarUri?: string;
  imageUri?: string;
  sightedDate: string;
  description?: string;
  plantIdentification: string;
  scientificName?: string;
  likes: number;
  liked: boolean;
  onToggleLike: () => void;
};


export default function SinglePost({
  displayName,
  avatarUri,
  imageUri,
  likes,
  liked,
  onToggleLike,
  sightedDate,
  description,
  plantIdentification,
  scientificName,
}: Props) {

  return (
    <View style={styles.card}>
      {/* Header: avatar, username + date, likes */}
      <View style={styles.header}>
         <Avatar uri={avatarUri} size={44} />
        <View style={styles.headerText}>
          <Text style={styles.username} numberOfLines={1}>
            @{displayName}
          </Text>
          <Text style={styles.date}>Sighted on: {sightedDate}</Text>
        </View>

        <Pressable style={styles.likes} onPress={onToggleLike} hitSlop={8}>
          <Text style={styles.likeCount}>{likes}</Text>
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={40}
            color={liked ? '#d9534f' : '#1f2a1f'}
          />
        </Pressable>
      </View>

      {/* Photo */}
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.image} />
            ) : (
              <View style={[styles.image, styles.imagePlaceholder]} />
            )}

      <View style={styles.body}>
        {plantIdentification ? (
          <View style={styles.speciesRow}>
            <View style={styles.speciesPill}>
              <Ionicons name="leaf" size={14} color="#2e6b3a" />
              <Text style={styles.plantIdentification}>{plantIdentification}</Text>
            </View>
            {scientificName ? (
              <Text style={styles.scientificName} numberOfLines={1}>
                {scientificName}
              </Text>
            ) : null}
          </View>
        ) : null}

        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1 },
  username: typography.username,
  date: typography.description,
  likes: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  likeCount: { fontSize: 16, color: colors.textMuted },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
  imagePlaceholder: { backgroundColor: colors.surface },

  body: { gap: spacing.sm },
  speciesRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  speciesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  plantIdentification: typography.scientificName,
  scientificName: typography.scientificName,
  description: typography.description,
});