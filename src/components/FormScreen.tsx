import Stack from 'expo-router/stack';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../lib/theme';
import { Button, confirm } from './ui';

export function FormScreen({
  title,
  children,
  onSave,
  canSave = true,
  onDelete,
  deleteMessage = 'This cannot be undone.',
}: {
  title: string;
  children: ReactNode;
  onSave: () => void;
  canSave?: boolean;
  onDelete?: () => void;
  deleteMessage?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 16 + insets.bottom, borderTopWidth: 1, borderTopColor: colors.border }}>
        {onDelete && (
          <Button
            label="Delete"
            icon="trash-outline"
            variant="danger"
            onPress={async () => {
              if (await confirm(`Delete?`, deleteMessage)) onDelete();
            }}
          />
        )}
        <Button label="Save" icon="checkmark" onPress={onSave} disabled={!canSave} style={{ flex: 1 }} />
      </View>
    </KeyboardAvoidingView>
  );
}
