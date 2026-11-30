import { Ionicons } from '@expo/vector-icons';
import Stack from 'expo-router/stack';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AmountInput } from '../../components/inputs';
import { Button, Card, confirm, EmptyState, notify, ProgressBar, Screen, SectionHeader, styles as ui } from '../../components/ui';
import { dateLabel, formatIDR } from '../../lib/format';
import { availableBalance, goalPlan } from '../../lib/selectors';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, actions } = useStore();
  const goal = data.goals.find((g) => g.id === id);
  const [amount, setAmount] = useState(0);

  if (!goal) {
    return (
      <Screen>
        <EmptyState icon="flag-outline" text="This goal no longer exists." />
      </Screen>
    );
  }
  const p = goalPlan(goal);
  const history = [...goal.contributions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const balance = availableBalance(data);

  const deposit = () => {
    if (amount > balance) {
      notify('Not enough balance', `Your available balance is ${formatIDR(balance)}. Record your income first, or deposit a smaller amount.`);
      return;
    }
    actions.addContribution(goal.id, amount);
    setAmount(0);
  };
  const withdraw = () => {
    if (amount > p.saved) {
      notify('Not enough saved', `This goal only has ${formatIDR(p.saved)}.`);
      return;
    }
    actions.addContribution(goal.id, -amount, undefined, 'Withdrawal');
    setAmount(0);
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: goal.name,
          headerRight: () => (
            <Pressable onPress={() => router.push({ pathname: '/goal-form', params: { id: goal.id } })} hitSlop={10} style={{ paddingHorizontal: 8 }}>
              <Text style={{ color: colors.primaryText, fontWeight: '600', fontSize: 16 }}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      <Card style={{ gap: 10 }}>
        <Text style={ui.muted}>Saved</Text>
        <Text style={{ fontSize: 30, fontWeight: '800', color: goal.color }}>{formatIDR(p.saved)}</Text>
        <ProgressBar value={p.progress} color={goal.color} height={12} />
        <View style={ui.rowBetween}>
          <Text style={ui.muted}>{Math.round(p.progress * 100)}% of {formatIDR(goal.target)}</Text>
          <Text style={ui.muted}>by {dateLabel(goal.targetDate, { relative: false })}</Text>
        </View>
        <View style={{ backgroundColor: colors.bg, borderRadius: 12, padding: 12, gap: 2 }}>
          {p.status === 'done' ? (
            <Text style={{ color: colors.income, fontWeight: '700' }}>🎉 Goal reached! Well done.</Text>
          ) : p.status === 'overdue' ? (
            <Text style={{ color: colors.expense, fontWeight: '600' }}>
              Target date has passed with {formatIDR(p.remaining)} remaining. Edit the goal to set a new date.
            </Text>
          ) : (
            <>
              <Text style={{ color: colors.text }}>
                Remaining <Text style={{ fontWeight: '700' }}>{formatIDR(p.remaining)}</Text>
              </Text>
              <Text style={{ color: colors.text }}>
                Save <Text style={{ fontWeight: '800', color: colors.primaryText }}>{formatIDR(p.perMonth)}</Text> / month for {p.monthsLeft} month
                {p.monthsLeft === 1 ? '' : 's'}
              </Text>
            </>
          )}
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>Add or take out money</Text>
        <AmountInput value={amount} onChange={setAmount} />
        {p.status === 'active' && (
          <Pressable onPress={() => setAmount(Math.min(p.perMonth, p.remaining))}>
            <Text style={{ color: colors.primaryText, fontSize: 13, fontWeight: '600' }}>Use monthly amount ({formatIDR(p.perMonth)})</Text>
          </Pressable>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Deposit" icon="add" variant="income" onPress={deposit} disabled={amount <= 0} style={{ flex: 1 }} />
          <Button label="Withdraw" icon="remove" variant="danger" onPress={withdraw} disabled={amount <= 0} style={{ flex: 1 }} />
        </View>
        <Text style={ui.muted}>Deposits move money out of your available balance; withdrawals move it back.</Text>
      </Card>

      <SectionHeader title="History" />
      <Card>
        {history.length ? (
          history.map((c, i) => (
            <View
              key={c.id}
              style={[ui.rowBetween, { paddingVertical: 10 }, i < history.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
            >
              <View>
                <Text style={{ fontWeight: '600', color: colors.text }}>{c.note || (c.amount >= 0 ? 'Deposit' : 'Withdrawal')}</Text>
                <Text style={ui.muted}>{dateLabel(c.date)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ fontWeight: '700', color: c.amount >= 0 ? colors.income : colors.expense }}>{formatIDR(c.amount, { sign: true })}</Text>
                <Pressable
                  hitSlop={8}
                  onPress={async () => {
                    if (await confirm('Remove entry?', `${formatIDR(c.amount, { sign: true })} on ${dateLabel(c.date)}`, 'Remove')) {
                      actions.deleteContribution(goal.id, c.id);
                    }
                  }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.faint} />
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <EmptyState icon="wallet-outline" text="No deposits yet." />
        )}
      </Card>
    </Screen>
  );
}
