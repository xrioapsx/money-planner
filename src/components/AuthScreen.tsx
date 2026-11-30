import { Ionicons } from '@expo/vector-icons';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { firebase } from '../lib/firebase';
import { colors } from '../lib/theme';
import { Button, Card, Field, Input, Segmented, styles as ui } from './ui';

export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address is not valid.',
    'auth/missing-password': 'Please enter your password.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/email-already-in-use': 'An account with this email already exists. Choose “Sign in” instead.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'No account with this email. Choose “Create account”.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/network-request-failed': 'No internet connection.',
  };
  return map[code] ?? (e instanceof Error ? e.message : String(e));
}

type Mode = 'signin' | 'signup';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok?: boolean } | null>(null);

  const submit = async () => {
    if (!firebase) return;
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signin') await signInWithEmailAndPassword(firebase.auth, email.trim(), password);
      else await createUserWithEmailAndPassword(firebase.auth, email.trim(), password);
    } catch (e) {
      setMessage({ text: authErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!firebase) return;
    if (!email.trim()) {
      setMessage({ text: 'Type your email above first, then tap “Forgot password”.' });
      return;
    }
    try {
      await sendPasswordResetEmail(firebase.auth, email.trim());
      setMessage({ text: 'Password reset email sent. Check your inbox (and spam folder).', ok: true });
    } catch (e) {
      setMessage({ text: authErrorMessage(e) });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 40, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: colors.heroBalance, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="wallet" size={36} color={colors.primaryText} />
          </View>
          <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>Money Planner</Text>
          <Text style={[ui.muted, { textAlign: 'center', fontSize: 14 }]}>Your family&apos;s money book, safely saved in the cloud.</Text>
        </View>
        <Segmented<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            setMessage(null);
          }}
          options={[
            { value: 'signin', label: 'Sign in' },
            { value: 'signup', label: 'Create account' },
          ]}
        />
        <Card style={{ gap: 16 }}>
          <Field label="Email">
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
          </Field>
          <Field label="Password" hint={mode === 'signup' ? 'At least 6 characters.' : undefined}>
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              textContentType={mode === 'signup' ? 'newPassword' : 'password'}
              onSubmitEditing={submit}
            />
          </Field>
          {message && <Text style={{ color: message.ok ? colors.income : colors.expense, fontSize: 14 }}>{message.text}</Text>}
          <Button
            label={busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            onPress={submit}
            disabled={busy || !email.trim() || !password}
          />
          {mode === 'signin' && <Button label="Forgot password?" variant="ghost" small onPress={reset} />}
        </Card>
        <Text style={[ui.muted, { textAlign: 'center' }]}>
          Each family member creates their own account, then joins the family book with its code.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
