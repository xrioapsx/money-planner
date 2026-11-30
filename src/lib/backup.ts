import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { getCategory } from './categories';
import { todayISO } from './format';
import { normalizeData } from './store';
import type { AppData } from './types';

async function saveAndShare(filename: string, content: string, mimeType: string) {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Save your Money Planner data' });
}

export function exportBackup(data: AppData) {
  return saveAndShare(`money-planner-backup-${todayISO()}.json`, JSON.stringify(data, null, 2), 'application/json');
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportTransactionsCSV(data: AppData) {
  const rows = [['Date', 'Type', 'Category', 'Amount', 'Note']];
  for (const t of [...data.transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([t.date, t.type, getCategory(t.category).label, String(t.amount), t.note]);
  }
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
  return saveAndShare(`money-planner-transactions-${todayISO()}.csv`, csv, 'text/csv');
}

/** Let the user pick a backup JSON. Returns null when cancelled; throws when the file is invalid. */
export async function pickBackup(): Promise<AppData | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  let text: string;
  if (Platform.OS === 'web') {
    text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  } else {
    text = await new File(asset.uri).text();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  return normalizeData(parsed);
}
