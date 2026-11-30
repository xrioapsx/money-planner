import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { FormScreen } from '../components/FormScreen';
import { AmountInput, CategoryPicker } from '../components/inputs';
import { Card, Field, Input, styles as ui } from '../components/ui';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

export default function RecurringForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, actions } = useStore();
  const existing = data.recurring.find((r) => r.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [category, setCategory] = useState(existing?.category ?? 'bills');
  const [day, setDay] = useState(String(existing?.dayOfMonth ?? new Date().getDate()));
  const [active, setActive] = useState(existing?.active ?? true);

  const dayNum = Number(day);
  const validDay = Number.isInteger(dayNum) && dayNum >= 1 && dayNum <= 31;

  return (
    <FormScreen
      title={existing ? 'Edit monthly bill' : 'New monthly bill'}
      canSave={amount > 0 && name.trim().length > 0 && validDay}
      onSave={() => {
        actions.saveRecurring({
          id: existing?.id,
          name: name.trim(),
          amount,
          category,
          dayOfMonth: dayNum,
          active,
          paid: existing?.paid ?? {},
        });
        router.back();
      }}
      onDelete={
        existing
          ? () => {
              actions.deleteRecurring(existing.id);
              router.back();
            }
          : undefined
      }
      deleteMessage="Past payments you already recorded stay in your records."
    >
      <Field label="Name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Rent, Internet, Phone credit" autoFocus={!existing} />
      </Field>
      <Field label="Amount per month">
        <AmountInput value={amount} onChange={setAmount} />
      </Field>
      <Field label="Due day of month" hint="For months with fewer days it falls on the last day.">
        <Input value={day} onChangeText={(t) => setDay(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="1-31" />
      </Field>
      <Field label="Category">
        <CategoryPicker type="expense" value={category} onChange={setCategory} />
      </Field>
      <Card style={ui.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', color: colors.text }}>Active</Text>
          <Text style={ui.muted}>Paused bills are skipped in the forecast.</Text>
        </View>
        <Switch value={active} onValueChange={setActive} trackColor={{ true: colors.primary }} />
      </Card>
    </FormScreen>
  );
}
