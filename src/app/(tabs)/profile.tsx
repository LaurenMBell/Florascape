//LOGGED IN USER'S PROFILE PAGE
import { useAuthContext } from '@/hooks/use-auth-context';
import { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Switch, ActivityIndicator, TextInput, ScrollView } from 'react-native';
import { ProfileHeader } from '@/components/profile-header';
import { PinnedSightings, type PinnedSighting } from '@/components/pinned-sightings';
import Screen from '@/components/screen';
import SignOutButton from '@/components/sign-out-button';
import { supabase } from '@/lib/supabase';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { XP_GOAL } from '@/constants/game';

// TODO: replace with the user's real pinned sightings
const SAMPLE_PINNED: PinnedSighting[] = [
  { id: '1', name: 'Douglas Fir', date: '11/27', image: require('@/assets/images/douglas-fir-1.jpg') },
  { id: '2', name: 'Ponderosa Pine', date: '10/13', image: require('@/assets/images/Ponderosa-22-08-06-UNM10.jpeg') },
];
type User = {
  uuid: string
  created_at: string
  experience: number
  is_public: boolean
  is_developer: boolean
  biography: string
  username: string
  friend_count: number
  level: number
  favorite_plant: string
  total_sightings: number
  favorite_species: string
  avatar_uri: string
}

export default function ProfileScreen() {
  const { profile } = useAuthContext();
  const [ userData, setUserData ] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ publicity, setPublicity ] = useState(false);
  const [ isEditing, setEditing ] = useState(false);
  const [ bio, setBio ] = useState('');

  function swapEditing() {
    // When opening the editor, start from the saved bio and privacy setting
    if (!isEditing && userData) {
      setBio(userData.biography ?? '');
      setPublicity(userData.is_public);
    }
    setEditing(!isEditing)
    return isEditing;
  }

  async function saveChanges() {
    if (!profile?.id) return;
    if (!userData) return;
    if ( userData.biography == bio && userData.is_public == publicity) {
      swapEditing();
      return;
    }
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_public: publicity, biography: bio })
      .eq('id', profile.id)
      .select();

    if (error) {
      console.log('Error updating profile:', error.message);
    } else {
      setUserData(prev => prev ? {...prev, is_public: publicity, biography: bio} : null)
      console.log('Updated successfully');
      swapEditing();
    }
  }

  useEffect(() => {
    async function getUserData() {
      if(!profile?.id){
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select()
        .eq('id',profile.id)
        .single();

      if (error) {
        setError(error.message);
        return;
      }
      setUserData(data);
    }
    getUserData();
  }, [profile]); // [profile] makes it re-render when profile changes

  async function toggleSwitch() {
    setPublicity(!publicity);
  }

  if (error) {
    return (
      <Screen style={styles.centered}>
        <Text style={typography.body}>Error loading profile data: {error}</Text>
      </Screen>
    );
  }

  if (!profile || !userData) {
    return (
      <Screen style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ProfileHeader
          displayName={userData.username}
          avatarUri={userData.avatar_uri ?? undefined}
          friendCount={userData.friend_count ?? 0}
          totalSightings={userData.total_sightings ?? 0}
          level={userData.level ?? 1}
          xp={userData.experience ?? 0}
          xpGoal={XP_GOAL}
          favoritePlant={userData.favorite_species ?? undefined}
        />

        <View style={styles.bioCard}>
          {isEditing ? (
            <>
              <TextInput
                multiline
                style={styles.bioInput}
                onChangeText={setBio}
                value={bio}
                placeholder="Write a short bio"
                placeholderTextColor={colors.textMuted}
              />
              <View style={styles.switchRow}>
                <Text style={typography.body}>Public profile</Text>
                <Switch
                  trackColor={{ false: '#c9cfc0', true: colors.primary }}
                  thumbColor={colors.white}
                  onValueChange={toggleSwitch}
                  value={publicity}
                />
              </View>
              <PrimaryButton label="Save Changes" onPress={saveChanges} />
            </>
          ) : (
            <>
              <Text style={styles.bio}>{userData.biography || 'No bio yet.'}</Text>
              <Text style={typography.caption}>
                {userData.is_public ? 'Public profile' : 'Private profile'}
              </Text>
              <PrimaryButton label="Edit Profile" onPress={swapEditing} />
            </>
          )}
        </View>

        <PinnedSightings sightings={SAMPLE_PINNED} />

        <View style={styles.signOut}>
          <SignOutButton />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  content: {
    flexGrow: 1,
    gap: spacing.lg,
  },
  bioCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
  },
  bio: {
    ...typography.body,
    textAlign: 'center',
  },
  bioInput: {
    ...typography.body,
    width: '100%',
    minHeight: 80,
    padding: spacing.md,
    textAlignVertical: 'top',
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primaryTint,
  },
  switchRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  signOut: {
    alignItems: 'center',
    paddingBottom: spacing.xl,
  },
});