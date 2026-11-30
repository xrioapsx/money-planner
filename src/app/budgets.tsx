import { Text, View } from 'react-native';
import { AmountInput } from '../components/inputs';
import { Card, CategoryIcon, Screen, styles as ui } from '../components/ui';
import { EXPENSE_CATEGORIES } from '../lib/categories';
import { formatIDR } from '../lib/format';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

export default function Budgets() {
  const { data, actions } = useStore();
  const total = Object.values(data.budgets).reduce((s, v) => s + v, 0);
  return (
    <Screen>
      <Card style={{ gap: 4 }}>
        <Text style={ui.muted}>Total monthly budget</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{formatIDR(total)}</Text>
        <Text style={ui.muted}>Leave a category empty for no limit. Changes save automatically.</Text>
      </Card>
      <Card>
        {EXPENSE_CATEGORIES.map((c, i) => (
          <View
            key={c.id}
            style={[
              { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
              i < EXPENSE_CATEGORIES.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
            ]}
          >
            <CategoryIcon category={c.id} size={34} />
            <Text style={{ flex: 1, minWidth: 0, fontWeight: '600', color: colors.text }} numberOfLines={2}>
              {c.label}
            </Text>
            <View style={{ width: 150, flexShrink: 0 }}>
              <AmountInput value={data.budgets[c.id] ?? 0} onChange={(v) => actions.setBudget(c.id, v)} placeholder="No limit" />
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
