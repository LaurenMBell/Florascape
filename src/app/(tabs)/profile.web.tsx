//LOGGED IN USER'S PROFILE PAGE
import { useAuthContext } from '@/hooks/use-auth-context';
import { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Switch, ActivityIndicator, TextInput } from 'react-native';
import { ProfileHeader } from '@/components/profile-header';
import SignOutButton from '@/components/sign-out-button';
import { supabase } from '@/lib/supabase';
import Button from '@/components/buttons/button';
import { XP_GOAL } from '@/constants/game';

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
  const [error, setError ] = useState<string | null>(null);
  const [ publicity, setPublicity ] = useState(false);
  const [ isEditing, setEditing ] = useState(false);
  const [ bio, setBio ] = useState("Biography Placeholder");

  function swapEditing() {
    if(bio == "Biography Placeholder"){
      setBio(userData.biography)
    }
    setEditing(!isEditing)
    return isEditing;
  }

  async function saveChanges() {
    if (!profile?.id) return;
    if ( userData.biography == bio && userData.is_public == publicity) {
      swapEditing();
      return;
    }
    const old_bio = userData.biography;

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
      <Text>PROFILE - WEB</Text>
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
      {isEditing ? <>{/* Conditional if. yes it's ugly*/}
        <TextInput
          multiline
          style={styles.input}
          onChangeText={setBio}
          value={bio}
        />
        <Text>Public: {publicity.toString()} </Text>
        <Switch
          trackColor={{false: '#767577', true: '#81b0ff'}}
          thumbColor={'#f4f3f4'}
          ios_backgroundColor="#3e3e3e"
          onValueChange={toggleSwitch}
          value={publicity}
        />

        <Button theme="primary" label="Save Changes" onPress={saveChanges} />
      </>
      :<>{/* Conditional else*/}
        <Text style={styles.input}>{userData.biography}</Text>
        <Text>Public: {userData.is_public.toString()} </Text>
        <Button theme="primary" label="Edit Profile" onPress={swapEditing} />
      </>
      }
      <Text>Editing: {isEditing.toString()} </Text>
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
  },
  text: {
    fontSize: 30,
    color: '#fff',
  },
  input: {
    width: '20%',
    flexShrink: 1,
    flex: 0.5,
    height: 40,
    margin: 12,
    borderWidth: 1,
    padding: 10,
  },
});
