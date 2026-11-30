import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Card, EmptyState, Fab, ProgressBar, SectionHeader, styles as ui } from '../../components/ui';
import { dateLabel, formatIDR } from '../../lib/format';
import { averageMonthlySurplus, goalPlan, savingsTotal } from '../../lib/selectors';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

export default function Savings() {
  const { data } = useStore();
  const goals = [...data.goals].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  const plans = goals.map((g) => ({ g, p: goalPlan(g) }));
  const totalTarget = goals.reduce((s, g) => s + g.target, 0);
  const total = savingsTotal(data);
  const monthlyNeeded = plans.filter((x) => x.p.status === 'active').reduce((s, x) => s + x.p.perMonth, 0);
  const surplus = averageMonthlySurplus(data);

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={ui.screenContent}>
        <View style={{ backgroundColor: colors.heroSavings, borderRadius: 20, padding: 20, gap: 4 }}>
          <Text style={{ color: colors.income, fontWeight: '600' }}>Total saved</Text>
          <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800' }}>{formatIDR(total)}</Text>
          {totalTarget > 0 && (
            <>
              <View style={{ marginTop: 8 }}>
                <ProgressBar value={total / totalTarget} color={colors.income} />
              </View>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>
                {Math.round((total / totalTarget) * 100)}% of {formatIDR(totalTarget)} across {goals.length} goal{goals.length === 1 ? '' : 's'}
              </Text>
            </>
          )}
        </View>

        {monthlyNeeded > 0 && (
          <Card style={{ gap: 6 }}>
            <Text style={{ fontWeight: '700', color: colors.text }}>Monthly saving plan</Text>
            <Text style={{ color: colors.text }}>
              To hit every goal on time, save <Text style={{ fontWeight: '800', color: colors.primaryText }}>{formatIDR(monthlyNeeded)}</Text> per month.
            </Text>
            {surplus !== null && (
              <Text style={{ color: surplus >= monthlyNeeded ? colors.income : colors.warn, fontSize: 13 }}>
                Your average monthly surplus (last 3 months) is {formatIDR(surplus)}
                {surplus >= monthlyNeeded ? ' — you are on track.' : ' — that is not enough; consider extending a target date or cutting outcome.'}
              </Text>
            )}
          </Card>
        )}

        <SectionHeader title="Goals" />
        {plans.length ? (
          plans.map(({ g, p }) => (
            <Pressable key={g.id} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })}>
              <Card style={{ gap: 10 }}>
                <View style={ui.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: g.color + '22', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={p.status === 'done' ? 'trophy' : 'flag'} size={18} color={g.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700', fontSize: 16, color: colors.text }} numberOfLines={1}>
                        {g.name}
                      </Text>
                      <Text style={ui.muted}>Target {dateLabel(g.targetDate, { relative: false })}</Text>
                    </View>
                  </View>
                  <Text style={{ fontWeight: '800', color: g.color, fontSize: 16 }}>{Math.round(p.progress * 100)}%</Text>
                </View>
                <ProgressBar value={p.progress} color={g.color} height={10} />
                <View style={ui.rowBetween}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{formatIDR(p.saved)}</Text>
                  <Text style={ui.muted}>of {formatIDR(g.target)}</Text>
                </View>
                <Text
                  style={{
                    fontSize: 13,
                    color: p.status === 'done' ? colors.income : p.status === 'overdue' ? colors.expense : colors.muted,
                  }}
                >
                  {p.status === 'done'
                    ? '🎉 Goal reached!'
                    : p.status === 'overdue'
                      ? `Target date passed — ${formatIDR(p.remaining)} still to go`
                      : `Save ${formatIDR(p.perMonth)}/month for ${p.monthsLeft} month${p.monthsLeft === 1 ? '' : 's'}`}
                </Text>
              </Card>
            </Pressable>
          ))
        ) : (
          <Card>
            <EmptyState icon="flag-outline" text="Plan long-term savings: emergency fund, house down payment, wedding, vacation… Tap + to add a goal." />
          </Card>
        )}
      </ScrollView>
      <Fab onPress={() => router.push('/goal-form')} />
    </View>
  );
}
