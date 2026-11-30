import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { DonutChart, MonthBars } from '../../components/charts';
import { Card, CategoryIcon, EmptyState, MonthSwitcher, ProgressBar, Screen, SectionHeader, styles as ui } from '../../components/ui';
import { EXPENSE_CATEGORIES, getCategory } from '../../lib/categories';
import { addMonths, currentMonthKey, daysInMonth, formatIDR, formatShort, monthLabel, todayISO } from '../../lib/format';
import { monthTotals } from '../../lib/selectors';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

function pctChange(now: number, before: number) {
  if (before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

export default function Summary() {
  const { data } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const t = useMemo(() => monthTotals(data, month), [data, month]);
  const prev = useMemo(() => monthTotals(data, addMonths(month, -1)), [data, month]);

  const expenseCats = Object.entries(t.expenseByCat).sort((a, b) => b[1] - a[1]);
  const incomeCats = Object.entries(t.incomeByCat).sort((a, b) => b[1] - a[1]);
  const trend = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const key = addMonths(month, i - 5);
        const mt = monthTotals(data, key);
        return { label: monthLabel(key, true).split(' ')[0], income: mt.income, expense: mt.expense, active: key === month };
      }),
    [data, month],
  );

  const isCurrent = month === currentMonthKey();
  const daysCounted = isCurrent ? Number(todayISO().slice(8)) : daysInMonth(month);
  const dailyAvg = t.expense / Math.max(1, daysCounted);
  const savingRate = t.income > 0 ? Math.round((t.net / t.income) * 100) : null;
  const expChange = pctChange(t.expense, prev.expense);
  const budgets = EXPENSE_CATEGORIES.filter((c) => data.budgets[c.id]);

  return (
    <Screen>
      <MonthSwitcher month={month} onChange={(d) => setMonth(addMonths(month, d))} />

      <Card style={{ gap: 12 }}>
        <View style={ui.rowBetween}>
          <View>
            <Text style={ui.muted}>Income</Text>
            <Text style={{ color: colors.income, fontWeight: '800', fontSize: 18 }}>{formatIDR(t.income)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={ui.muted}>Outcome</Text>
            <Text style={{ color: colors.expense, fontWeight: '800', fontSize: 18 }}>{formatIDR(t.expense)}</Text>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={ui.rowBetween}>
          <Text style={{ fontWeight: '600', color: colors.text }}>Net {t.net >= 0 ? 'surplus' : 'deficit'}</Text>
          <Text style={{ fontWeight: '800', fontSize: 18, color: t.net < 0 ? colors.expense : colors.text }}>{formatIDR(t.net, { sign: true })}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat label="Daily avg. outcome" value={formatIDR(dailyAvg)} />
          <Stat label="Saving rate" value={savingRate === null ? '–' : `${savingRate}%`} />
          <Stat
            label="Outcome vs last month"
            value={expChange === null ? '–' : `${expChange > 0 ? '+' : ''}${expChange}%`}
            color={expChange === null ? undefined : expChange > 0 ? colors.expense : colors.income}
          />
        </View>
      </Card>

      <SectionHeader title="Outcome by category" />
      <Card>
        {expenseCats.length ? (
          <>
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <DonutChart
                data={expenseCats.map(([id, v]) => ({ value: v, color: getCategory(id).color }))}
                centerTop="Total"
                centerBottom={formatShort(t.expense)}
              />
            </View>
            {expenseCats.map(([id, v]) => (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 }}>
                <CategoryIcon category={id} size={32} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={ui.rowBetween}>
                    <Text style={{ fontWeight: '600', color: colors.text }}>{getCategory(id).label}</Text>
                    <Text style={{ fontWeight: '600', color: colors.text }}>{formatIDR(v)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <ProgressBar value={v / t.expense} color={getCategory(id).color} height={5} />
                    </View>
                    <Text style={[ui.muted, { width: 36, textAlign: 'right' }]}>{Math.round((v / t.expense) * 100)}%</Text>
                  </View>
                </View>
              </View>
            ))}
          </>
        ) : (
          <EmptyState icon="pie-chart-outline" text="No outcome recorded this month." />
        )}
      </Card>

      {incomeCats.length > 0 && (
        <>
          <SectionHeader title="Income by category" />
          <Card>
            {incomeCats.map(([id, v]) => (
              <View key={id} style={[ui.rowBetween, { paddingVertical: 7 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <CategoryIcon category={id} size={32} />
                  <Text style={{ fontWeight: '600', color: colors.text }}>{getCategory(id).label}</Text>
                </View>
                <Text style={{ fontWeight: '600', color: colors.income }}>{formatIDR(v)}</Text>
              </View>
            ))}
          </Card>
        </>
      )}

      <SectionHeader title="Budgets" action={budgets.length ? 'Edit' : 'Set budgets'} onAction={() => router.push('/budgets')} />
      <Card>
        {budgets.length ? (
          budgets.map((c) => {
            const limit = data.budgets[c.id];
            const spent = t.expenseByCat[c.id] ?? 0;
            const ratio = spent / limit;
            const color = ratio > 1 ? colors.expense : ratio >= 0.8 ? colors.warn : colors.income;
            return (
              <View key={c.id} style={{ paddingVertical: 8, gap: 6 }}>
                <View style={ui.rowBetween}>
                  <Text style={{ fontWeight: '600', color: colors.text }}>{c.label}</Text>
                  <Text style={{ fontSize: 13, color: colors.muted }}>
                    <Text style={{ color, fontWeight: '700' }}>{formatIDR(spent)}</Text> / {formatIDR(limit)}
                  </Text>
                </View>
                <ProgressBar value={ratio} color={color} />
                <Text style={{ fontSize: 12, color }}>
                  {ratio > 1 ? `Over by ${formatIDR(spent - limit)}` : `${formatIDR(limit - spent)} left`}
                </Text>
              </View>
            )
          })
        ) : (
          <EmptyState icon="speedometer-outline" text="Set a monthly spending limit per category to track it here." />
        )}
      </Card>

      <SectionHeader title="Last 6 months" />
      <Card>
        <MonthBars data={trend} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 6 }}>
          <Legend color={colors.income} label="Income" />
          <Legend color={colors.expense} label="Outcome" />
        </View>
      </Card>
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, borderRadius: 10, padding: 10 }}>
      <Text style={{ fontSize: 11, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: '700', color: color ?? colors.text, marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
      <Text style={ui.muted}>{label}</Text>
    </View>
  );
}
