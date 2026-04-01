import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';

export type Currency = 'CZK' | 'EUR' | 'USD';
export type Language = 'cs' | 'en';

export interface Person {
  id: string;
  name: string;
  avatarUrl?: string;
  notes?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface Debt {
  id: string;
  personId: string;
  amount: number;
  description: string;
  categoryId: string;
  date: string; // ISO string
  type: 'owed_to_me' | 'i_owe';
  isPaid: boolean;
  paidAmount: number;
}

export interface QuickAction {
  id: string;
  name: string;
  amount: number;
  personId: string;
  description: string;
  type: 'owed_to_me' | 'i_owe';
  icon?: string;
  color?: string;
}

export interface AppState {
  debts: Debt[];
  people: Person[];
  categories: Category[];
  quickActions: QuickAction[];
  settings: {
    currency: Currency;
    language: Language;
    privacyMode: boolean;
  };
}

const defaultCategories: Category[] = [
  { id: 'cat-1', name: 'Káva', color: '#D0BCFF', icon: 'Coffee' },
  { id: 'cat-2', name: 'Pivo', color: '#FF0055', icon: 'Beer' },
  { id: 'cat-3', name: 'Oběd', color: '#00FF87', icon: 'Utensils' },
  { id: 'cat-4', name: 'Nákup', color: '#FFD700', icon: 'ShoppingCart' },
];

const initialState: AppState = {
  debts: [],
  people: [],
  categories: defaultCategories,
  quickActions: [],
  settings: {
    currency: 'CZK',
    language: 'cs',
    privacyMode: false,
  },
};

export function useStore() {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('debt-pro-state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...initialState, ...parsed, quickActions: parsed.quickActions || [] };
      } catch (e) {
        console.error('Failed to parse state', e);
      }
    }
    return initialState;
  });

  useEffect(() => {
    localStorage.setItem('debt-pro-state', JSON.stringify(state));
  }, [state]);

  const addDebt = useCallback((debt: Omit<Debt, 'id'>) => {
    setState(s => ({
      ...s,
      debts: [{ ...debt, id: uuidv4() }, ...s.debts],
    }));
  }, []);

  const updateDebt = useCallback((id: string, updates: Partial<Debt>) => {
    setState(s => ({
      ...s,
      debts: s.debts.map(d => d.id === id ? { ...d, ...updates } : d),
    }));
  }, []);

  const deleteDebt = useCallback((id: string) => {
    setState(s => ({
      ...s,
      debts: s.debts.filter(d => d.id !== id),
    }));
  }, []);

  const addPerson = useCallback((person: Omit<Person, 'id'>) => {
    setState(s => ({
      ...s,
      people: [{ ...person, id: uuidv4() }, ...s.people],
    }));
  }, []);

  const updatePerson = useCallback((id: string, updates: Partial<Person>) => {
    setState(s => ({
      ...s,
      people: s.people.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
  }, []);

  const deletePerson = useCallback((id: string) => {
    setState(s => ({
      ...s,
      people: s.people.filter(p => p.id !== id),
    }));
  }, []);

  const addCategory = useCallback((category: Omit<Category, 'id'>) => {
    setState(s => ({
      ...s,
      categories: [{ ...category, id: uuidv4() }, ...s.categories],
    }));
  }, []);

  const updateCategory = useCallback((id: string, updates: Partial<Category>) => {
    setState(s => ({
      ...s,
      categories: s.categories.map(c => c.id === id ? { ...c, ...updates } : c),
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setState(s => ({
      ...s,
      categories: s.categories.filter(c => c.id !== id),
    }));
  }, []);

  const addQuickAction = useCallback((action: Omit<QuickAction, 'id'>) => {
    setState(s => ({
      ...s,
      quickActions: [{ ...action, id: uuidv4() }, ...s.quickActions],
    }));
  }, []);

  const updateQuickAction = useCallback((id: string, updates: Partial<QuickAction>) => {
    setState(s => ({
      ...s,
      quickActions: s.quickActions.map(a => a.id === id ? { ...a, ...updates } : a),
    }));
  }, []);

  const deleteQuickAction = useCallback((id: string) => {
    setState(s => ({
      ...s,
      quickActions: s.quickActions.filter(a => a.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((updates: Partial<AppState['settings']>) => {
    setState(s => ({
      ...s,
      settings: { ...s.settings, ...updates },
    }));
  }, []);

  const exportData = useCallback(() => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", "debt-pro-backup.json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }, [state]);

  const importData = useCallback((jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      const debts = (parsed.debts || []).map((d: any) => ({
        ...d,
        isPaid: d.isPaid || false,
        paidAmount: d.paidAmount || 0,
      }));
      setState({ ...initialState, ...parsed, debts, quickActions: parsed.quickActions || [] });
      return true;
    } catch (e) {
      console.error('Failed to import data', e);
      return false;
    }
  }, []);

  const clearAllData = useCallback(() => {
    setState(initialState);
  }, []);

  return {
    state,
    addDebt,
    updateDebt,
    deleteDebt,
    addPerson,
    updatePerson,
    deletePerson,
    addCategory,
    updateCategory,
    deleteCategory,
    addQuickAction,
    updateQuickAction,
    deleteQuickAction,
    updateSettings,
    exportData,
    importData,
    clearAllData,
  };
}
