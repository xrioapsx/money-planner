import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FormScreen } from '../components/FormScreen';
import { AmountInput, CategoryPicker, DateField } from '../components/inputs';
import { Field, Input, Segmented } from '../components/ui';
import { categoriesFor, defaultCategory } from '../lib/categories';
import { todayISO } from '../lib/format';
import { useStore } from '../lib/store';
import type { TxType } from '../lib/types';

export default function TxForm() {
  const { id, type: typeParam } = useLocalSearchParams<{ id?: string; type?: TxType }>();
  const { data, actions } = useStore();
  const existing = data.transactions.find((t) => t.id === id);

  const [type, setType] = useState<TxType>(existing?.type ?? typeParam ?? 'expense');
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [category, setCategory] = useState(existing?.category ?? defaultCategory(type));
  const [note, setNote] = useState(existing?.note ?? '');
  const [date, setDate] = useState(existing?.date ?? todayISO());

  const changeType = (t: TxType) => {
    setType(t);
    if (!categoriesFor(t).some((c) => c.id === category)) setCategory(defaultCategory(t));
  };

  return (
    <FormScreen
      title={existing ? 'Edit record' : type === 'income' ? 'New income' : 'New outcome'}
      canSave={amount > 0}
      onSave={() => {
        actions.saveTransaction({ id: existing?.id, type, amount, category, note: note.trim(), date });
        router.back();
      }}
      onDelete={
        existing
          ? () => {
              actions.deleteTransaction(existing.id);
              router.back();
            }
          : undefined
      }
    >
      <Segmented<TxType>
        value={type}
        onChange={changeType}
        options={[
          { value: 'expense', label: 'Outcome' },
          { value: 'income', label: 'Income' },
        ]}
      />
      <Field label="Amount">
        <AmountInput value={amount} onChange={setAmount} autoFocus={!existing} large />
      </Field>
      <Field label="Category">
        <CategoryPicker type={type} value={category} onChange={setCategory} />
      </Field>
      <Field label="Date">
        <DateField value={date} onChange={setDate} />
      </Field>
      <Field label="Note">
        <Input value={note} onChangeText={setNote} placeholder={type === 'income' ? 'e.g. November salary' : 'e.g. Lunch with team'} />
      </Field>
    </FormScreen>
  );
}
