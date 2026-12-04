import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import type { AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { AuthFooter, AuthLayout } from '@/components/auth-layout';
import { FormField } from '@/components/form-field';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { colors, typography } from '@/constants/theme';

type Errors = {
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
};

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const MIN_PASSWORD_LENGTH = 6;

function validate(username: string, email: string, password: string, confirmPassword: string): Errors {
  const errors: Errors = {};

  if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'Use 3–20 letters, numbers, or underscores.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords don\u2019t match.';
  }

  return errors;
}

// Turns Supabase's sign-up errors into messages under the right field
function errorsFromSignUp(error: AuthError): Errors {
  if (error.code === 'user_already_exists' || error.code === 'email_exists') {
    return { email: 'An account with this email already exists.' };
  }
  if (error.code === 'weak_password') {
    return { password: error.message };
  }
  // A failed insert into profiles (e.g. a duplicate username) comes back
  // from Supabase as this generic message.
  if (error.message.includes('Database error saving new user')) {
    return { username: 'That username is taken. Try another one.' };
  }
  return { form: error.message };
}

export default function CreateAccountScreen() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreateAccount() {
    setNotice(null);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const found = validate(trimmedUsername, trimmedEmail, password, confirmPassword);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      // Saved on the new user as metadata, for the database to copy into profiles
      options: { data: { username: trimmedUsername } },
    });
    setLoading(false);

    if (error) {
      setErrors(errorsFromSignUp(error));
      return;
    }

    // When email confirmation is on, Supabase hides "email already used"
    // by returning a user with no identities instead of an error.
    if (data.user && data.user.identities?.length === 0) {
      setErrors({ email: 'An account with this email already exists.' });
      return;
    }

    // With a session, the user is signed in and the root layout moves them
    // to the tabs. Without one, they need to confirm their email first.
    if (!data.session) {
      setNotice('Almost there! Check your email to confirm your account, then sign in.');
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Start collecting the plants you spot."
      footer={
        <AuthFooter
          text="Already have an account?"
          linkLabel="Sign in"
          onPress={() => router.replace('/login')}
        />
      }
    >
      <FormField
        label="Username"
        value={username}
        onChangeText={setUsername}
        placeholder="annie_loves_plants1"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        error={errors.username}
      />
      <FormField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        error={errors.email}
      />
      <FormField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        error={errors.password}
      />
      <FormField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Type it again"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        error={errors.confirmPassword}
        onSubmitEditing={handleCreateAccount}
      />

      {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <PrimaryButton label="Create Account" onPress={handleCreateAccount} loading={loading} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: { fontSize: 13, color: colors.error, textAlign: 'center' },
  notice: { ...typography.body, textAlign: 'center', color: colors.primary },
});