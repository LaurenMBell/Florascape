import { View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { FeedPost } from '@/components/feed-post';
import { spacing } from '@/constants/theme';

// Test posts until the list loads from Supabase
const DATA = [
  { id: 'b3e64550-e784-40f0-9257-246bda379534' },
  { id: '1' },
];

export function Feed() {
  return (
    <FlashList
      data={DATA}
      renderItem={({ item }) => <FeedPost postId={item.id} />}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: spacing.xl }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.xl }} />}
    />
  );
}