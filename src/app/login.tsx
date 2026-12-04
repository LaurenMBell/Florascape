import React, { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  KeyboardAvoidingView,
  Platform, 
  StyleSheet
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { AuthFooter, AuthLayout } from '@/components/auth-layout';
import { FormField } from '@/components/form-field';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { colors } from '@/constants/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    // On success, the auth provider notices the new session and the
    // root layout switches to the tabs on its own.
    if (error) {
      setError(error.message);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to keep logging your sightings!!"
      footer={
        <AuthFooter
          text="New to Florascape?"
          linkLabel="Create an account"
          onPress={() => router.replace('/create-account')}
        />
      }
    >
      <FormField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <FormField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={handleSignIn}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton label="Sign In" onPress={handleSignIn} loading={loading} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 13, color: colors.error, textAlign: 'center' },
});