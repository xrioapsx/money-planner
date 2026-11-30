import { Text, View } from 'react-native';
import type { UpcomingEvent } from '../lib/forecast';
import { dateLabel, formatIDR } from '../lib/format';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';
import { Button, ListRow, Money } from './ui';

/** List of unsettled bills/estimates with a one-tap "Paid" / "Received" action. */
export function UpcomingList({ events, showBalance }: { events: (UpcomingEvent & { balanceAfter?: number })[]; showBalance?: boolean }) {
  const { actions } = useStore();
  return (
    <View>
      {events.map((e, i) => (
        <ListRow
          key={e.key}
          category={e.category}
          title={e.name}
          subtitle={`${e.overdue ? 'Overdue · ' : ''}${dateLabel(e.date)}${e.kind === 'recurring' ? ' · Monthly bill' : ' · Estimate'}${
            showBalance && e.balanceAfter !== undefined ? ` · bal ${formatIDR(e.balanceAfter)}` : ''
          }`}
          last={i === events.length - 1}
          right={
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Money value={e.amount} type={e.type} />
              <Button
                small
                variant={e.type === 'income' ? 'income' : 'secondary'}
                label={e.type === 'income' ? 'Received' : 'Mark paid'}
                icon="checkmark"
                onPress={() =>
                  e.kind === 'recurring' ? actions.toggleRecurringPaid(e.refId, e.month!) : actions.togglePlannedDone(e.refId)
                }
              />
            </View>
          }
        />
      ))}
      {events.some((e) => e.overdue) && (
        <Text style={{ color: colors.warn, fontSize: 12, marginTop: 8 }}>Overdue items are still unpaid/unreceived — tap the button once settled.</Text>
      )}
    </View>
  );
}
