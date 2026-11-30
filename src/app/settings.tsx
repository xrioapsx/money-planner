import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, Share, Text, View } from 'react-native';
import { AmountInput } from '../components/inputs';
import { Card, confirm, notify, Screen, SectionHeader, styles as ui } from '../components/ui';
import { exportBackup, exportTransactionsCSV, pickBackup } from '../lib/backup';
import type { IconName } from '../lib/categories';
import { useSession } from '../lib/session';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

function Item({ icon, label, sub, onPress, danger, right }: { icon: IconName; label: string; sub?: string; onPress?: () => void; danger?: boolean; right?: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }, pressed && { opacity: 0.6 }]}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: danger ? colors.expenseSoft : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={18} color={danger ? colors.expense : colors.primaryText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '600', color: danger ? colors.expense : colors.text, fontSize: 15 }}>{label}</Text>
        {sub && <Text style={ui.muted}>{sub}</Text>}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color={colors.faint} />}
    </Pressable>
  );
}

async function shareInvite(familyName: string, code: string) {
  const message = `Join our family money book "${familyName}" in Money Planner.\nFamily code: ${code}`;
  if (Platform.OS === 'web') {
    const nav = globalThis.navigator as Navigator | undefined;
    if (nav?.share) {
      await nav.share({ text: message }).catch(() => {});
      return;
    }
    await nav?.clipboard?.writeText(message);
    notify('Copied', 'The invite message is copied. Paste it into WhatsApp or a message.');
    return;
  }
  await Share.share({ message });
}

function FamilySection() {
  const { user, household, signOut } = useSession();
  return (
    <>
      <SectionHeader title="Family" />
      <Card style={{ gap: 12 }}>
        {household ? (
          <>
            <View style={ui.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }}>{household.name}</Text>
                <Text style={ui.muted}>
                  {household.members.length} member{household.members.length === 1 ? '' : 's'}: {Object.values(household.memberEmails ?? {}).join(', ')}
                </Text>
              </View>
            </View>
            <View style={{ backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, alignItems: 'center', gap: 2 }}>
              <Text style={ui.muted}>Family code</Text>
              <Text selectable style={{ fontSize: 26, fontWeight: '800', letterSpacing: 4, color: colors.primaryText }}>
                {household.inviteCode}
              </Text>
            </View>
            <Text style={ui.muted}>To add someone: they open the app, create an account, choose “Join”, and type this code.</Text>
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        {household && <Item icon="share-social-outline" label="Invite family member" sub="Send the code by WhatsApp…" onPress={() => shareInvite(household.name, household.inviteCode)} />}
        <Item
          icon="log-out-outline"
          label="Sign out"
          sub={user?.email ?? undefined}
          onPress={async () => {
            if (await confirm('Sign out?', 'Your data stays safe in the cloud. Sign in again to see it.', 'Sign out')) await signOut();
          }}
        />
      </Card>
    </>
  );
}

export default function SettingsScreen() {
  const { data, actions } = useStore();
  const { mode } = useSession();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify('Something went wrong', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const counts = `${data.transactions.length} records · ${data.recurring.length} bills · ${data.planned.length} estimates · ${data.goals.length} goals`;

  return (
    <Screen>
      {mode === 'cloud' && <FamilySection />}
      <SectionHeader title="Balance" />
      <Card style={{ gap: 8 }}>
        <Text style={{ fontWeight: '600', color: colors.text }}>Opening balance</Text>
        <Text style={ui.muted}>Money you already had before you started recording in this app (cash + bank).</Text>
        <AmountInput value={data.settings.openingBalance} onChange={(v) => actions.setSettings({ openingBalance: v })} />
      </Card>

      <SectionHeader title="Planning" />
      <Card style={{ paddingVertical: 4 }}>
        <Item icon="speedometer-outline" label="Monthly budgets" sub="Spending limit per category" onPress={() => router.push('/budgets')} />
      </Card>

      <SectionHeader title="Backup & export" />
      <Card style={{ paddingVertical: 4 }}>
        <Item icon="cloud-upload-outline" label="Export backup (JSON)" sub="Save all data to Files, Drive, WhatsApp…" onPress={() => run(() => exportBackup(data))} />
        <Item icon="document-text-outline" label="Export records (CSV)" sub="Open in Excel / Google Sheets" onPress={() => run(() => exportTransactionsCSV(data))} />
        <Item
          icon="cloud-download-outline"
          label="Import backup"
          sub={mode === 'cloud' ? "Replaces the family's data for everyone" : 'Replaces all current data'}
          onPress={() =>
            run(async () => {
              const imported = await pickBackup();
              if (!imported) return;
              const summary = `${imported.transactions.length} records, ${imported.recurring.length} bills, ${imported.planned.length} estimates, ${imported.goals.length} goals`;
              if (await confirm('Replace all data?', `The backup contains ${summary}. Your current data will be replaced.`, 'Replace')) {
                actions.replaceAll(imported);
                notify('Backup restored');
              }
            })
          }
        />
      </Card>
      {busy && <ActivityIndicator color={colors.primary} />}

      <SectionHeader title="Danger zone" />
      <Card style={{ paddingVertical: 4 }}>
        <Item
          icon="trash-outline"
          label="Delete all data"
          sub={counts}
          danger
          onPress={async () => {
            const who = mode === 'cloud' ? "This deletes the family book's data for every member. " : '';
            if (await confirm('Delete ALL data?', `${who}Export a backup first if you might need it. This cannot be undone.`, 'Delete all')) {
              actions.resetAll();
              router.back();
            }
          }}
        />
      </Card>
      <Text style={[ui.muted, { textAlign: 'center' }]}>
        Money Planner · {mode === 'cloud' ? 'data is saved in the cloud and synced to your family' : 'data is stored only on this device'}
      </Text>
    </Screen>
  );
}
