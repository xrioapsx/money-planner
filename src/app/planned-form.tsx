import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FormScreen } from '../components/FormScreen';
import { AmountInput, CategoryPicker, DateField } from '../components/inputs';
import { Field, Input, Segmented } from '../components/ui';
import { categoriesFor, defaultCategory } from '../lib/categories';
import { addDays, todayISO } from '../lib/format';
import { useStore } from '../lib/store';
import type { TxType } from '../lib/types';

export default function PlannedForm() {
  const { id, type: typeParam } = useLocalSearchParams<{ id?: string; type?: TxType }>();
  const { data, actions } = useStore();
  const existing = data.planned.find((p) => p.id === id);

  const [type, setType] = useState<TxType>(existing?.type ?? typeParam ?? 'income');
  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [category, setCategory] = useState(existing?.category ?? defaultCategory(type));
  const [date, setDate] = useState(existing?.date ?? addDays(todayISO(), 7));

  const changeType = (t: TxType) => {
    setType(t);
    if (!categoriesFor(t).some((c) => c.id === category)) setCategory(defaultCategory(t));
  };

  return (
    <FormScreen
      title={existing ? 'Edit estimate' : type === 'income' ? 'Estimated income' : 'Estimated outcome'}
      canSave={amount > 0 && name.trim().length > 0}
      onSave={() => {
        actions.savePlanned({ id: existing?.id, type, name: name.trim(), amount, category, date, txId: existing?.txId });
        router.back();
      }}
      onDelete={
        existing
          ? () => {
              actions.deletePlanned(existing.id);
              router.back();
            }
          : undefined
      }
    >
      <Segmented<TxType>
        value={type}
        onChange={changeType}
        options={[
          { value: 'income', label: 'Expected income' },
          { value: 'expense', label: 'Expected outcome' },
        ]}
      />
      <Field label="Name">
        <Input
          value={name}
          onChangeText={setName}
          placeholder={type === 'income' ? 'e.g. Project payment, THR bonus' : 'e.g. Car service, School fees'}
          autoFocus={!existing}
        />
      </Field>
      <Field label="Estimated amount">
        <AmountInput value={amount} onChange={setAmount} />
      </Field>
      <Field label={type === 'income' ? 'Expected date to receive' : 'Expected date to pay'}>
        <DateField value={date} onChange={setDate} />
      </Field>
      <Field label="Category">
        <CategoryPicker type={type} value={category} onChange={setCategory} />
      </Field>
    </FormScreen>
  );
}
