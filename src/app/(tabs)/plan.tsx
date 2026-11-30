import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { BalanceLineChart } from '../../components/charts';
import { UpcomingList } from '../../components/upcoming';
import { Button, Card, Chip, EmptyState, ListRow, Money, Screen, Segmented, SectionHeader, styles as ui } from '../../components/ui';
import { buildForecast } from '../../lib/forecast';
import { currentMonthKey, dateLabel, dayInMonth, formatIDR, todayISO } from '../../lib/format';
import { useStore } from '../../lib/store';
import { colors } from '../../lib/theme';

type Tab = 'bills' | 'estimates' | 'forecast';

export default function Plan() {
  const [tab, setTab] = useState<Tab>('bills');
  return (
    <Screen>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'bills', label: 'Monthly bills' },
          { value: 'estimates', label: 'Estimates' },
          { value: 'forecast', label: 'Forecast' },
        ]}
      />
      {tab === 'bills' && <Bills />}
      {tab === 'estimates' && <Estimates />}
      {tab === 'forecast' && <ForecastView />}
    </Screen>
  );
}

function Bills() {
  const { data, actions } = useStore();
  const month = currentMonthKey();
  const bills = [...data.recurring].sort((a, b) => a.dayOfMonth - b.dayOfMonth);
  const active = bills.filter((b) => b.active);
  const total = active.reduce((s, b) => s + b.amount, 0);
  const paid = active.filter((b) => b.paid[month]).reduce((s, b) => s + b.amount, 0);

  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text style={ui.muted}>Frequent monthly outcome</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{formatIDR(total)}</Text>
        <Text style={ui.muted}>
          Paid this month: <Text style={{ color: colors.income, fontWeight: '700' }}>{formatIDR(paid)}</Text> · Remaining:{' '}
          <Text style={{ color: colors.expense, fontWeight: '700' }}>{formatIDR(total - paid)}</Text>
        </Text>
      </Card>
      <SectionHeader title="Bills" action="+ Add bill" onAction={() => router.push('/recurring-form')} />
      <Card>
        {bills.length ? (
          bills.map((b, i) => {
            const isPaid = !!b.paid[month];
            const due = dayInMonth(month, b.dayOfMonth);
            const late = !isPaid && b.active && due < todayISO();
            return (
              <ListRow
                key={b.id}
                category={b.category}
                title={b.name}
                subtitle={!b.active ? 'Paused' : isPaid ? `Paid for this month` : `${late ? 'Overdue · ' : 'Due '}${dateLabel(due)}`}
                onPress={() => router.push({ pathname: '/recurring-form', params: { id: b.id } })}
                last={i === bills.length - 1}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 6, opacity: b.active ? 1 : 0.5 }}>
                    <Money value={b.amount} type="expense" />
                    {b.active && (
                      <Button
                        small
                        icon={isPaid ? 'checkmark-done' : 'checkmark'}
                        variant={isPaid ? 'income' : late ? 'danger' : 'secondary'}
                        label={isPaid ? 'Paid' : 'Mark paid'}
                        onPress={() => actions.toggleRecurringPaid(b.id, month)}
                      />
                    )}
                  </View>
                }
              />
            );
          })
        ) : (
          <EmptyState icon="repeat-outline" text="Add your frequent monthly outcome — rent, internet, phone, insurance, loans…" />
        )}
      </Card>
      {bills.length > 0 && <Text style={[ui.muted, { textAlign: 'center' }]}>“Mark paid” records the outcome for you. Tap again to undo.</Text>}
    </>
  );
}

function Estimates() {
  const { data, actions } = useStore();
  const [show, setShow] = useState<'open' | 'done'>('open');
  const list = data.planned
    .filter((p) => (show === 'open' ? !p.txId : !!p.txId))
    .sort((a, b) => (show === 'open' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  const open = data.planned.filter((p) => !p.txId);
  const expIn = open.filter((p) => p.type === 'income').reduce((s, p) => s + p.amount, 0);
  const expOut = open.filter((p) => p.type === 'expense').reduce((s, p) => s + p.amount, 0);
  const today = todayISO();

  return (
    <>
      <Card style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1 }}>
          <Text style={ui.muted}>Expected income</Text>
          <Text style={{ color: colors.income, fontWeight: '800', fontSize: 17 }}>{formatIDR(expIn)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ui.muted}>Expected outcome</Text>
          <Text style={{ color: colors.expense, fontWeight: '800', fontSize: 17 }}>{formatIDR(expOut)}</Text>
        </View>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label="Est. income"
          icon="add"
          variant="income"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/planned-form', params: { type: 'income' } })}
        />
        <Button
          label="Est. outcome"
          icon="add"
          variant="expense"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/planned-form', params: { type: 'expense' } })}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label={`Upcoming (${open.length})`} active={show === 'open'} onPress={() => setShow('open')} />
        <Chip label="Settled" active={show === 'done'} onPress={() => setShow('done')} />
      </View>
      <Card>
        {list.length ? (
          list.map((p, i) => (
            <ListRow
              key={p.id}
              category={p.category}
              title={p.name}
              subtitle={`${!p.txId && p.date < today ? 'Overdue · ' : ''}${dateLabel(p.date)}`}
              onPress={() => router.push({ pathname: '/planned-form', params: { id: p.id } })}
              last={i === list.length - 1}
              right={
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Money value={p.amount} type={p.type} />
                  <Button
                    small
                    variant={p.txId ? 'ghost' : p.type === 'income' ? 'income' : 'secondary'}
                    icon={p.txId ? 'arrow-undo' : 'checkmark'}
                    label={p.txId ? 'Undo' : p.type === 'income' ? 'Received' : 'Paid'}
                    onPress={() => actions.togglePlannedDone(p.id)}
                  />
                </View>
              }
            />
          ))
        ) : (
          <EmptyState
            icon="time-outline"
            text={show === 'open' ? 'Add income you expect (salary, bonus, payments) or outcome you expect, with the date.' : 'Nothing settled yet.'}
          />
        )}
      </Card>
    </>
  );
}

function ForecastView() {
  const { data } = useStore();
  const [days, setDays] = useState(30);
  const f = useMemo(() => buildForecast(data, days), [data, days]);
  const danger = f.lowest.balance < 0;

  return (
    <>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {[30, 60, 90, 180].map((d) => (
          <Chip key={d} label={`${d}d`} active={days === d} onPress={() => setDays(d)} />
        ))}
      </View>
      <Card style={{ gap: 12 }}>
        <View style={ui.rowBetween}>
          <View>
            <Text style={ui.muted}>Now</Text>
            <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>{formatIDR(f.start)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={ui.muted}>In {days} days</Text>
            <Text style={{ fontWeight: '800', fontSize: 17, color: f.end < 0 ? colors.expense : colors.text }}>{formatIDR(f.end)}</Text>
          </View>
        </View>
        <BalanceLineChart points={f.points} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, backgroundColor: colors.incomeSoft, borderRadius: 10, padding: 10 }}>
            <Text style={{ fontSize: 11, color: colors.muted }}>Coming in</Text>
            <Text style={{ fontWeight: '700', color: colors.income }}>{formatIDR(f.totalIn)}</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: colors.expenseSoft, borderRadius: 10, padding: 10 }}>
            <Text style={{ fontSize: 11, color: colors.muted }}>Going out</Text>
            <Text style={{ fontWeight: '700', color: colors.expense }}>{formatIDR(f.totalOut)}</Text>
          </View>
        </View>
      </Card>
      <Card style={{ backgroundColor: danger ? colors.expenseSoft : colors.incomeSoft }}>
        <Text style={{ fontWeight: '700', color: danger ? colors.expense : colors.income }}>
          {danger ? '⚠️ Money may run short' : '✓ You stay positive'}
        </Text>
        <Text style={{ color: colors.text, marginTop: 4, fontSize: 14 }}>
          Lowest projected balance is {formatIDR(f.lowest.balance)} on {dateLabel(f.lowest.date)}.
          {danger ? ' Consider moving a payment or reducing outcome before then.' : ''}
        </Text>
      </Card>
      <SectionHeader title="Timeline" />
      <Card>
        {f.events.length ? (
          <UpcomingList events={f.events} showBalance />
        ) : (
          <EmptyState icon="analytics-outline" text="Add monthly bills and estimated income/outcome to see your forecast." />
        )}
      </Card>
      <Text style={[ui.muted, { textAlign: 'center' }]}>
        Forecast = available balance + estimates + unpaid monthly bills. Daily spending is not included.
      </Text>
    </>
  );
}
