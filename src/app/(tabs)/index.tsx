import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UpcomingList } from '../../components/upcoming';
import { Button, Card, EmptyState, ListRow, Money, ProgressBar, SectionHeader, styles as ui } from '../../components/ui';
import { getCategory } from '../../lib/categories';
import { upcomingEvents } from '../../lib/forecast';
import { currentMonthKey, dateLabel, formatIDR, monthLabel } from '../../lib/format';
import { availableBalance, monthTotals, savingsTotal } from '../../lib/selectors';
import { useStore } from '../../lib/store';
import { colors, radius } from '../../lib/theme';

export default function Home() {
  const { data } = useStore();
  const insets = useSafeAreaInsets();
  const month = currentMonthKey();
  const totals = useMemo(() => monthTotals(data, month), [data, month]);
  const balance = availableBalance(data);
  const saved = savingsTotal(data);
  const upcoming = useMemo(() => upcomingEvents(data, 14), [data]);
  const recent = useMemo(
    () => [...data.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5),
    [data.transactions],
  );
  const budgetAlerts = Object.entries(data.budgets)
    .map(([cat, limit]) => ({ cat, limit, spent: totals.expenseByCat[cat] ?? 0 }))
    .filter((b) => b.spent / b.limit >= 0.8)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.screenContent, { paddingTop: insets.top + 12 }]}>
      <View style={ui.rowBetween}>
        <View>
          <Text style={{ color: colors.muted, fontSize: 14 }}>{monthLabel(month)}</Text>
          <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Money Planner</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} style={s.iconBtn} accessibilityLabel="Settings">
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      <View style={s.hero}>
        <Text style={s.heroLabel}>Available balance</Text>
        <Text style={s.heroValue}>{formatIDR(balance)}</Text>
        <View style={s.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroSmall}>Income this month</Text>
            <Text style={s.heroSmallValue}>{formatIDR(totals.income)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.heroSmall}>Outcome this month</Text>
            <Text style={s.heroSmallValue}>{formatIDR(totals.expense)}</Text>
          </View>
        </View>
        <Pressable onPress={() => router.push('/savings')} style={s.savedPill}>
          <Ionicons name="wallet" size={14} color={colors.income} />
          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>In savings goals: {formatIDR(saved)}</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label="Income"
          icon="arrow-down"
          variant="income"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/tx-form', params: { type: 'income' } })}
        />
        <Button
          label="Outcome"
          icon="arrow-up"
          variant="expense"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/tx-form', params: { type: 'expense' } })}
        />
      </View>

      {budgetAlerts.length > 0 && (
        <Card style={{ backgroundColor: colors.warnSoft }}>
          <Text style={{ fontWeight: '700', color: colors.warn, marginBottom: 8 }}>Budget alerts</Text>
          {budgetAlerts.map((b) => (
            <View key={b.cat} style={{ marginBottom: 8, gap: 4 }}>
              <View style={ui.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{getCategory(b.cat).label}</Text>
                <Text style={{ color: b.spent > b.limit ? colors.expense : colors.warn, fontWeight: '600', fontSize: 13 }}>
                  {formatIDR(b.spent)} / {formatIDR(b.limit)}
                </Text>
              </View>
              <ProgressBar value={b.spent / b.limit} color={b.spent > b.limit ? colors.expense : colors.warn} height={6} />
            </View>
          ))}
        </Card>
      )}

      <SectionHeader title="Coming up (14 days)" action="Plan" onAction={() => router.push('/plan')} />
      <Card>
        {upcoming.length ? (
          <UpcomingList events={upcoming} />
        ) : (
          <EmptyState icon="calendar-outline" text="No bills or estimated income/outcome in the next 2 weeks." />
        )}
      </Card>

      <SectionHeader title="Recent records" action="See all" onAction={() => router.push('/records')} />
      <Card>
        {recent.length ? (
          recent.map((t, i) => (
            <ListRow
              key={t.id}
              category={t.category}
              title={t.note || getCategory(t.category).label}
              subtitle={dateLabel(t.date)}
              right={<Money value={t.amount} type={t.type} />}
              onPress={() => router.push({ pathname: '/tx-form', params: { id: t.id } })}
              last={i === recent.length - 1}
            />
          ))
        ) : (
          <EmptyState icon="receipt-outline" text="No records yet. Tap Income or Outcome to add your first one." />
        )}
      </Card>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: colors.heroBalance, borderRadius: radius.lg, padding: 20, gap: 4 },
  heroLabel: { color: colors.primaryText, fontSize: 14, fontWeight: '600' },
  heroValue: { color: colors.text, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroRow: { flexDirection: 'row', marginTop: 14, gap: 12 },
  heroSmall: { color: colors.muted, fontSize: 12 },
  heroSmallValue: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 2 },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 14,
  },
});
