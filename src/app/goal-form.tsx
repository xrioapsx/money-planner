import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FormScreen } from '../components/FormScreen';
import { AmountInput, DateField } from '../components/inputs';
import { Card, Field, Input } from '../components/ui';
import { GOAL_COLORS } from '../lib/categories';
import { formatIDR, monthsUntil, toISO, todayISO, uid } from '../lib/format';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

function inMonths(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return toISO(d);
}

export default function GoalForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, actions } = useStore();
  const existing = data.goals.find((g) => g.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [target, setTarget] = useState(existing?.target ?? 0);
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? inMonths(12));
  const [color, setColor] = useState(existing?.color ?? GOAL_COLORS[data.goals.length % GOAL_COLORS.length]);
  const [initial, setInitial] = useState(0);

  const months = Math.max(1, monthsUntil(todayISO(), targetDate) + 1);
  const perMonth = Math.ceil(Math.max(0, target - initial) / months);

  return (
    <FormScreen
      title={existing ? 'Edit goal' : 'New savings goal'}
      canSave={target > 0 && name.trim().length > 0}
      onSave={() => {
        actions.saveGoal({
          id: existing?.id,
          name: name.trim(),
          target,
          targetDate,
          color,
          createdAt: existing?.createdAt ?? todayISO(),
          contributions:
            existing?.contributions ?? (initial > 0 ? [{ id: uid(), amount: initial, date: todayISO(), note: 'Starting amount' }] : []),
        });
        router.back();
      }}
      onDelete={
        existing
          ? () => {
              actions.deleteGoal(existing.id);
              router.dismissTo('/savings');
            }
          : undefined
      }
      deleteMessage="The saved amount in this goal will go back to your available balance."
    >
      <Field label="Goal name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Emergency fund, House DP, Hajj, Vacation" autoFocus={!existing} />
      </Field>
      <Field label="Target amount">
        <AmountInput value={target} onChange={setTarget} />
      </Field>
      <Field label="Target date">
        <DateField value={targetDate} onChange={setTargetDate} minDate={todayISO()} />
      </Field>
      {!existing && (
        <Field label="Already saved (optional)" hint="Money you've already set aside for this goal.">
          <AmountInput value={initial} onChange={setInitial} />
        </Field>
      )}
      <Field label="Color">
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {GOAL_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 3, borderColor: color === c ? colors.text : 'transparent' }}
            />
          ))}
        </View>
      </Field>
      {target > 0 && (
        <Card style={{ backgroundColor: colors.primarySoft }}>
          <Text style={{ color: colors.text }}>
            You need to save <Text style={{ fontWeight: '800', color: colors.primaryText }}>{formatIDR(perMonth)}</Text> per month for {months} month
            {months === 1 ? '' : 's'} to reach this goal.
          </Text>
        </Card>
      )}
    </FormScreen>
  );
}
