import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createHousehold, joinHousehold } from '../lib/cloud';
import { firebase } from '../lib/firebase';
import { useSession } from '../lib/session';
import { hasAnyData, readLocalData } from '../lib/store';
import { colors } from '../lib/theme';
import type { AppData } from '../lib/types';
import { Button, Card, Field, Input, styles as ui } from './ui';

export function FamilySetup() {
  const insets = useSafeAreaInsets();
  const { user, setHouseholdId, signOut } = useSession();
  const [name, setName] = useState('Our family');
  const [code, setCode] = useState('');
  const [local, setLocal] = useState<AppData | null>(null);
  const [upload, setUpload] = useState(true);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    readLocalData()
      .then((d) => setLocal(hasAnyData(d) ? d : null))
      .catch(() => setLocal(null));
  }, []);

  if (!firebase || !user) return null;
  const cloudUser = { uid: user.uid, email: user.email };

  const run = async (kind: 'create' | 'join') => {
    setBusy(kind);
    setError(null);
    try {
      const id =
        kind === 'create'
          ? await createHousehold(firebase!.db, cloudUser, name.trim() || 'Our family', upload && local ? local : undefined)
          : await joinHousehold(firebase!.db, cloudUser, code);
      setHouseholdId(id);
    } catch (e) {
      const c = (e as { code?: string })?.code;
      setError(c === 'permission-denied' ? 'That code did not work. Check it with the family member who shared it.' : e instanceof Error ? e.message : String(e));
      setBusy(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 28, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>Set up your family book</Text>
        <Text style={ui.muted}>Signed in as {user.email}. One person creates the family book, everyone else joins it with the code.</Text>

        <Card style={{ gap: 12 }}>
          <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>Join an existing family book</Text>
          <Field label="Family code" hint="Ask the family member who created it: Settings → Family → code.">
            <Input value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="e.g. K7M2QX9P" autoCapitalize="characters" autoCorrect={false} />
          </Field>
          <Button label={busy === 'join' ? 'Joining…' : 'Join family'} icon="people" onPress={() => run('join')} disabled={!!busy || code.trim().length < 6} />
        </Card>

        <Text style={[ui.muted, { textAlign: 'center' }]}>— or —</Text>

        <Card style={{ gap: 12 }}>
          <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>Create a new family book</Text>
          <Field label="Family name">
            <Input value={name} onChangeText={setName} placeholder="e.g. Samosir family" />
          </Field>
          {local && (
            <View style={[ui.rowBetween, { gap: 12 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600', color: colors.text }}>Upload data from this device</Text>
                <Text style={ui.muted}>
                  {local.transactions.length} records, {local.recurring.length} bills, {local.planned.length} estimates, {local.goals.length} goals
                </Text>
              </View>
              <Switch value={upload} onValueChange={setUpload} trackColor={{ true: colors.primary }} />
            </View>
          )}
          <Button label={busy === 'create' ? 'Creating…' : 'Create family book'} icon="add" variant="secondary" onPress={() => run('create')} disabled={!!busy} />
        </Card>

        {error && <Text style={{ color: colors.expense, textAlign: 'center' }}>{error}</Text>}

        <Pressable onPress={signOut} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: colors.primaryText, fontWeight: '600' }}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
