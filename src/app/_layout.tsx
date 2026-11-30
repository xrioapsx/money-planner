import Stack from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { AuthScreen } from '../components/AuthScreen';
import { FamilySetup } from '../components/FamilySetup';
import { Button } from '../components/ui';
import { SessionProvider, useSession } from '../lib/session';
import { StoreProvider, useStore } from '../lib/store';
import { colors } from '../lib/theme';

function Loading({ text }: { text?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 }}>
      <ActivityIndicator color={colors.primary} />
      {text && <Text style={{ color: colors.muted }}>{text}</Text>}
    </View>
  );
}

function AppStack() {
  const { loaded } = useStore();
  if (!loaded) return <Loading text="Loading your money book…" />;
  const modal = { presentation: 'modal' as const };
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.primaryText,
        headerTitleStyle: { color: colors.text, fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="tx-form" options={{ ...modal, title: 'Transaction' }} />
      <Stack.Screen name="recurring-form" options={{ ...modal, title: 'Monthly bill' }} />
      <Stack.Screen name="planned-form" options={{ ...modal, title: 'Estimate' }} />
      <Stack.Screen name="goal-form" options={{ ...modal, title: 'Savings goal' }} />
      <Stack.Screen name="goal/[id]" options={{ title: 'Goal' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="budgets" options={{ title: 'Monthly budgets' }} />
    </Stack>
  );
}

function Gate() {
  const session = useSession();
  switch (session.status) {
    case 'loading':
      return <Loading />;
    case 'signedOut':
      return <AuthScreen />;
    case 'needsFamily':
      return <FamilySetup />;
    case 'error':
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 24, gap: 14 }}>
          <Text style={{ color: colors.text, fontSize: 16, textAlign: 'center' }}>{session.error}</Text>
          <Button label="Try again" onPress={session.retry} />
          <Button label="Sign out" variant="ghost" onPress={session.signOut} />
        </View>
      );
    case 'ready':
      return session.store ? (
        <StoreProvider store={session.store}>
          <AppStack />
        </StoreProvider>
      ) : (
        <Loading />
      );
  }
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Gate />
    </SessionProvider>
  );
}
