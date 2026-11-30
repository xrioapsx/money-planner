import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, Text, View } from 'react-native';
import { Card, EmptyState, Fab, ListRow, Money, MonthSwitcher, Segmented, styles as ui } from '../../components/ui';
import { getCategory } from '../../lib/categories';
import { addMonths, currentMonthKey, dateLabel, formatIDR, monthKey } from '../../lib/format';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';
import type { Transaction } from '../../lib/types';

type Filter = 'all' | 'income' | 'expense';

export default function Records() {
  const { data } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [filter, setFilter] = useState<Filter>('all');

  const { sections, income, expense } = useMemo(() => {
    const txs = data.transactions.filter((t) => monthKey(t.date) === month && (filter === 'all' || t.type === filter));
    const byDay = new Map<string, Transaction[]>();
    for (const t of txs) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t]);
    const sections = [...byDay.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({
        date,
        net: items.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0),
        data: items.sort((a, b) => b.id.localeCompare(a.id)),
      }));
    return {
      sections,
      income: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      expense: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    };
  }, [data.transactions, month, filter]);

  return (
    <View style={ui.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <MonthSwitcher month={month} onChange={(d) => setMonth(addMonths(month, d))} />
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'income', label: 'Income' },
                { value: 'expense', label: 'Outcome' },
              ]}
            />
            <Card style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Text style={ui.muted}>Income</Text>
                <Text style={{ color: colors.income, fontWeight: '700', fontSize: 13 }}>{formatIDR(income)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ui.muted}>Outcome</Text>
                <Text style={{ color: colors.expense, fontWeight: '700', fontSize: 13 }}>{formatIDR(expense)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ui.muted}>Net</Text>
                <Text style={{ color: income - expense < 0 ? colors.expense : colors.text, fontWeight: '700', fontSize: 13 }}>
                  {formatIDR(income - expense)}
                </Text>
              </View>
            </Card>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={[ui.rowBetween, { marginTop: 14, marginBottom: 4, paddingHorizontal: 4 }]}>
            <Text style={{ fontWeight: '700', color: colors.text }}>{dateLabel(section.date)}</Text>
            <Text style={{ color: section.net < 0 ? colors.expense : colors.income, fontWeight: '600', fontSize: 13 }}>
              {formatIDR(section.net, { sign: true })}
            </Text>
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View
            style={{
              backgroundColor: colors.card,
              paddingHorizontal: 14,
              borderTopLeftRadius: index === 0 ? 16 : 0,
              borderTopRightRadius: index === 0 ? 16 : 0,
              borderBottomLeftRadius: index === section.data.length - 1 ? 16 : 0,
              borderBottomRightRadius: index === section.data.length - 1 ? 16 : 0,
            }}
          >
            <ListRow
              category={item.category}
              title={item.note || getCategory(item.category).label}
              subtitle={item.note ? getCategory(item.category).label : undefined}
              right={<Money value={item.amount} type={item.type} />}
              onPress={() => router.push({ pathname: '/tx-form', params: { id: item.id } })}
              last={index === section.data.length - 1}
            />
          </View>
        )}
        ListEmptyComponent={<EmptyState icon="receipt-outline" text="No records this month. Tap + to add income or outcome." />}
      />
      <Fab onPress={() => router.push('/tx-form')} />
    </View>
  );
}
