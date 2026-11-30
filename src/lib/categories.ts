import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { TxType } from './types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export interface Category {
  id: string;
  label: string;
  icon: IconName;
  color: string;
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: 'food', label: 'Food & Drink', icon: 'restaurant', color: '#F4A97A' },
  { id: 'transport', label: 'Transport', icon: 'car', color: '#7EC4E6' },
  { id: 'housing', label: 'Housing', icon: 'home', color: '#B09DE8' },
  { id: 'bills', label: 'Bills & Utilities', icon: 'flash', color: '#EBC66E' },
  { id: 'subscriptions', label: 'Subscriptions', icon: 'phone-portrait', color: '#9BA3EC' },
  { id: 'shopping', label: 'Shopping', icon: 'bag-handle', color: '#EE9DC2' },
  { id: 'health', label: 'Health', icon: 'medkit', color: '#EE9494' },
  { id: 'entertainment', label: 'Entertainment', icon: 'game-controller', color: '#7FCFC2' },
  { id: 'education', label: 'Education', icon: 'school', color: '#8DB3EE' },
  { id: 'family', label: 'Family & Gifts', icon: 'people', color: '#D9A2E6' },
  { id: 'insurance', label: 'Insurance', icon: 'shield-checkmark', color: '#A3ADBD' },
  { id: 'debt', label: 'Debt & Loans', icon: 'card', color: '#D49090' },
  { id: 'other-expense', label: 'Other', icon: 'ellipsis-horizontal', color: '#B9C0CC' },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: 'salary', label: 'Salary', icon: 'briefcase', color: '#7CC49C' },
  { id: 'business', label: 'Business', icon: 'storefront', color: '#74BFB3' },
  { id: 'bonus', label: 'Bonus', icon: 'star', color: '#E0BE6E' },
  { id: 'investment', label: 'Investment', icon: 'trending-up', color: '#8EA8E8' },
  { id: 'freelance', label: 'Freelance', icon: 'laptop', color: '#B4A0E6' },
  { id: 'gift', label: 'Gift', icon: 'gift', color: '#EA9FBE' },
  { id: 'other-income', label: 'Other', icon: 'cash', color: '#A6C97E' },
];

const ALL = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export const categoriesFor = (type: TxType) => (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

export const defaultCategory = (type: TxType) => (type === 'income' ? 'salary' : 'food');

export function getCategory(id: string): Category {
  return ALL.find((c) => c.id === id) ?? EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
}

export const GOAL_COLORS = ['#8E97E0', '#7CC49C', '#F4A97A', '#7EC4E6', '#EE9DC2', '#E0BE6E', '#B09DE8', '#7FCFC2'];
