import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Avatar } from '@/components/avatar';
import { colors, radius, spacing, typography } from '@/constants/theme';

type Props = {
  displayName: string;
  avatarUri?: string;
  imageUri?: string;
  likes: number;
  sightedDate: string;
  caption?: string;
  plantIdentification: string;
  thumbhash?: string | null //older posts don't have one yet
};

export default function SinglePost({
  displayName,
  avatarUri,
  imageUri,
  likes,
  sightedDate,
  caption,
  plantIdentification,
  thumbhash
}: Props) {
  const [liked, setLiked] = useState(false);
  const likeCount = likes + (liked ? 1 : 0);
  const getCacheKey = (url: string) => url.split('?')[0];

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

        <Pressable style={styles.likes} onPress={() => setLiked(!liked)} hitSlop={8}>
          <Text style={styles.likeCount}>{likeCount}</Text>
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={40}
            color={liked ? '#d9534f' : '#1f2a1f'}
          />
        </Pressable>
      </View>

      {/* Photo */}
      {imageUri || thumbhash ? (
        <Image
          source={imageUri ? { uri: imageUri, cacheKey: getCacheKey(imageUri) } : null}
          placeholder={thumbhash ? { thumbhash } : undefined}
          placeholderContentFit="cover"
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          style={styles.image}
        />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]} />
      )}

      {plantIdentification ? <Text style={styles.caption}>{plantIdentification}</Text> : null}
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
   card: { width: '100%', gap: spacing.md },
   header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
   headerText: { flex: 1 },
   username: typography.username,
   date: typography.caption,
   likes: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
   likeCount: { fontSize: 16, color: colors.textMuted },
   image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
   caption: typography.body,
   imagePlaceholder: { backgroundColor: colors.surface },
 });