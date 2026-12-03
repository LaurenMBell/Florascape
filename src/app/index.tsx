import { useAuthContext } from '@/hooks/use-auth-context';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Host, Text } from "@expo/ui"
import { Feed } from '@/components/feed';
import SignOutButton from '@/components/sign-out-button';
import { supabase } from '@/lib/supabase'


export default function FeedScreen() {


  return(
    <Host style={styles.container}>
        <Feed/>
    </Host>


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
