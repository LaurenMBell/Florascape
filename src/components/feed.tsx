import React from "react";
import { FeedPost } from '@/components/feed-post';
import { StyleSheet } from 'react-native';
import { Host, Text, RNHostView } from '@expo/ui';
import { FlashList } from "@shopify/flash-list";
// If you decide to not use flash-list, remove it from package.json

const DATA = [
  {
    id: "b3e64550-e784-40f0-9257-246bda379534",
    title: "First Item",
  },
  {
    id: "1",
    title: "Second Item",
  },
];

type ItemProps = { title: string };

function renderItem (item) {
  return(
    <FeedPost postId={'b3e64550-e784-40f0-9257-246bda379534'}/>
  );
}

export function Feed() {
  return (
    <RNHostView style={styles.container}>
      <Host style={styles.headerHost}>
        <Text textStyle={styles.textStyle}>
          Feed Home
        </Text>
      </Host>
      <FlashList
        data={DATA}
        renderItem={({ item }) => <FeedPost postId={item.id} />}
        keyExtractor={item => item.id}
        estimatedItemSize={120}
        contentContainerStyle={styles.listContent}
      />
    </RNHostView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#21262d',
    width: '100%',
  },
  headerHost: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    width: '100%',
  },
  listContent: {
    paddingBottom: 20,
  },
  textStyle: {
     color: '#ffffff',
     fontSize: 18,
     fontWeight: 'bold'
  }
});