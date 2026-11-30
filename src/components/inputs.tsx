import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { categoriesFor } from '../lib/categories';
import {
  addMonths,
  dateLabel,
  dayInMonth,
  daysInMonth,
  groupThousands,
  monthKey,
  monthLabel,
  parseISO,
  todayISO,
  WEEKDAY_INITIALS,
} from '../lib/format';
import { colors, radius } from '../lib/theme';
import type { TxType } from '../lib/types';
import { Button, styles as ui } from './ui';

/** Rupiah amount field with live thousand separators. */
export function AmountInput({
  value,
  onChange,
  autoFocus,
  large,
  placeholder = '0',
}: {
  value: number;
  onChange: (n: number) => void;
  autoFocus?: boolean;
  large?: boolean;
  placeholder?: string;
}) {
  return (
    <View style={[ui.input, s.amountWrap, large && s.amountLarge]}>
      <Text style={[s.rp, large && { fontSize: 22 }]}>Rp</Text>
      <TextInput
        value={value ? groupThousands(value) : ''}
        onChangeText={(t) => onChange(Number(t.replace(/\D/g, '').slice(0, 15)) || 0)}
        keyboardType="number-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        autoFocus={autoFocus}
        style={[s.amountInput, large && { fontSize: 30 }]}
      />
    </View>
  );
}

export function CategoryPicker({ type, value, onChange }: { type: TxType; value: string; onChange: (id: string) => void }) {
  return (
    <View style={s.catGrid}>
      {categoriesFor(type).map((c) => {
        const active = c.id === value;
        return (
          <Pressable
            key={c.id}
            onPress={() => onChange(c.id)}
            style={[s.catItem, active && { borderColor: c.color, backgroundColor: c.color + '14' }]}
          >
            <View style={[s.catDot, { backgroundColor: c.color + (active ? 'FF' : '22') }]}>
              <Ionicons name={c.icon} size={18} color={active ? '#fff' : c.color} />
            </View>
            <Text style={[s.catLabel, active && { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DateField({ value, onChange, minDate }: { value: string; onChange: (iso: string) => void; minDate?: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(monthKey(value));

  const first = parseISO(`${view}-01`).getDay();
  const count = daysInMonth(view);
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => dayInMonth(view, i + 1))];
  while (cells.length % 7) cells.push(null);
  const today = todayISO();

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        style={[ui.input, s.dateBtn]}
        onPress={() => {
          setView(monthKey(value));
          setOpen(true);
        }}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text style={{ fontSize: 16, color: colors.text, flex: 1 }}>{dateLabel(value)}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={s.calendar} onPress={() => {}}>
            <View style={s.calHeader}>
              <Pressable onPress={() => setView(addMonths(view, -1))} hitSlop={10} style={s.calNav}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={s.calTitle}>{monthLabel(view)}</Text>
              <Pressable onPress={() => setView(addMonths(view, 1))} hitSlop={10} style={s.calNav}>
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>
            <View style={s.week}>
              {WEEKDAY_INITIALS.map((d, i) => (
                <Text key={i} style={s.weekDay}>
                  {d}
                </Text>
              ))}
            </View>
            <View style={s.grid}>
              {cells.map((iso, i) => {
                if (!iso) return <View key={i} style={s.cell} />;
                const selected = iso === value;
                const disabled = !!minDate && iso < minDate;
                return (
                  <Pressable key={i} style={s.cell} disabled={disabled} onPress={() => pick(iso)}>
                    <View style={[s.dayCircle, selected && { backgroundColor: colors.primary }, !selected && iso === today && s.todayRing]}>
                      <Text style={[s.dayText, selected && { color: '#fff', fontWeight: '700' }, disabled && { color: colors.faint }]}>
                        {Number(iso.slice(8))}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <Button label="Today" variant="secondary" small onPress={() => pick(today)} style={{ flex: 1 }} />
              <Button label="Close" variant="ghost" small onPress={() => setOpen(false)} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  amountWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 0 },
  amountLarge: { paddingVertical: 6 },
  rp: { fontSize: 16, fontWeight: '600', color: colors.muted },
  amountInput: { flex: 1, minWidth: 0, width: '100%', fontSize: 18, fontWeight: '700', color: colors.text, paddingVertical: 12 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catItem: {
    width: '31.5%',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    gap: 6,
  },
  catDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'center', padding: 20 },
  calendar: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, maxWidth: 380, width: '100%', alignSelf: 'center' },
  calHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  calNav: { padding: 6, borderRadius: 16, backgroundColor: colors.bg },
  calTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  week: { flexDirection: 'row' },
  weekDay: { width: `${100 / 7}%`, textAlign: 'center', color: colors.faint, fontSize: 12, fontWeight: '700', paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  todayRing: { borderWidth: 1.5, borderColor: colors.primary },
  dayText: { fontSize: 15, color: colors.text },
});
