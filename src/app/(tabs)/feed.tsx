import { ScrollView, StyleSheet } from 'react-native';
import Screen from '@/components/screen';
import SinglePost from '@/components/single-post';
import { spacing } from '@/constants/theme';

export default function FeedScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.list}>
        <SinglePost
          displayName="annie_loves_plants1"
          imageUri="https://picsum.photos/seed/iris/800/600"
          likes={21}
          sightedDate="10/22/26"
          caption="Wow look at this plant I found!"
          plantIdentification="Ponderosa Pine"
        />
        <SinglePost
          displayName="laurens_plant_journey"
          imageUri="https://picsum.photos/seed/clover/800/600"
          likes={17}
          sightedDate="10/27/26"
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.xl, gap: spacing.xl },
});