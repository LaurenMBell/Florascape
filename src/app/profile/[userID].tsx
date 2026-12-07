// PROFILE PAGE OF OTHER USERS
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ProfileHeader } from '@/components/profile-header';

export default function UserProfileScreen() {
  const { userID } = useLocalSearchParams<{ userID: string }>();

  return (
    <View style={styles.container}>
      <ProfileHeader
        displayName="test_usr"
        avatarUri={undefined}
        friendCount={12}
        totalSightings={34}
        favoritePlant="oregon grape"
        level={3}
        xp={24000}
        xpGoal={XP_GOAL}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
  },
});
