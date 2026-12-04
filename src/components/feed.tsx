import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { FeedPost } from '@/components/feed-post';
import { supabase } from '@/lib/supabase';
import { colors, spacing } from '@/constants/theme';

export function Feed() {
  const [posts, setPosts] = useState<{ id: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('sighting_with_location')
        .select('id')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        setError(error.message);
        return;
      }
      setPosts(data ?? []);
    }
    load();
  }, []);

  if (error) {
    return <Text style={{ color: colors.text, padding: spacing.xl }}>Could not load feed: {error}</Text>;
  }

  return (
    <FlashList
      data={posts}
      renderItem={({ item }) => <FeedPost postId={item.id} />}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.xl }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.xl }} />}
    />
  );
}