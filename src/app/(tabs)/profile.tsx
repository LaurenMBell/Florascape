//LOGGED IN USER'S PROFILE PAGE
import { useAuthContext } from '@/hooks/use-auth-context';
import { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Switch, ActivityIndicator } from 'react-native';
import { ProfileHeader } from '@/components/profile-header';
import SignOutButton from '@/components/sign-out-button';
import { supabase } from '@/lib/supabase';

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
  const [isEnabled, setIsEnabled] = useState(false);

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
    if (!profile?.id) return;

    setUserData(prev => prev ? { ...prev, is_public: !userData.is_public } : null);

    const { data, error } = await supabase
      .from('profiles')
      .update({ is_public: !userData.is_public })
      .eq('id', profile.id)
      .select();

    if (error) {
      console.log('Error updating profile:', error.message);
      setUserData(prev => prev ? { ...prev, is_public: !userData.is_public } : null);
    } else {
      console.log('Updated successfully:');
    }
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text>Error loading profile data: {error}</Text>
      </View>
    )
  }

  if (!profile || !userData) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#81b0ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text>PROFILE - MOBILE</Text>
      <ProfileHeader
        displayName={userData.username}
        avatarUri={undefined}
        friendCount={userData.friend_count}
        favoritePlant={userData.favorite_species}
        totalSightings={userData.total_sightings}
        level={userData.level}
        xpProgress={userData.experience}
      />
      <Text>Public: {userData.is_public.toString()} </Text>
      <Switch
        trackColor={{false: '#767577', true: '#81b0ff'}}
        thumbColor={'#f4f3f4'}
        ios_backgroundColor="#3e3e3e"
        onValueChange={toggleSwitch}
        value={userData.is_public}
      />
      <SignOutButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16
  },
  text: {
    fontSize: 30,
    color: '#fff',
  },
});
