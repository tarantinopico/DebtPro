import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { toast } from 'sonner';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export function NewDebtForm({ onClose, initialCategoryId }: { onClose: () => void, initialCategoryId?: string }) {
  const { state, addDebt } = useStore();
  const [type, setType] = useState<'owed_to_me' | 'i_owe'>('owed_to_me');
  const [amount, setAmount] = useState('');
  const [personId, setPersonId] = useState(state.people[0]?.id || '');
  const [categoryId, setCategoryId] = useState(initialCategoryId || state.categories[0]?.id || '');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !personId || !categoryId) {
      toast.error('Vyplňte všechna povinná pole.');
      return;
    }

    addDebt({
      personId,
      amount: parseFloat(amount),
      description,
      categoryId,
      date: new Date(date).toISOString(),
      type,
      isPaid: false,
      paidAmount: 0,
    });

    toast.success('Dluh byl úspěšně přidán.');
    onClose();
  };

  if (state.people.length === 0) {
    return (
      <div className="text-center py-8 text-text-secondary">
        <p>Nejprve musíte přidat alespoň jednu osobu v záložce Lidé.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-primary text-background rounded-xl font-medium">Zavřít</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Type Toggle */}
      <div className="flex bg-surface-border p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setType('owed_to_me')}
          className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${type === 'owed_to_me' ? 'bg-positive text-background shadow-md' : 'text-text-secondary hover:text-text-primary'}`}
        >
          <ArrowDownLeft size={18} />
          Dluží mi
        </button>
        <button
          type="button"
          onClick={() => setType('i_owe')}
          className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${type === 'i_owe' ? 'bg-negative text-background shadow-md' : 'text-text-secondary hover:text-text-primary'}`}
        >
          <ArrowUpRight size={18} />
          Dlužím
        </button>
      </div>

      {/* Amount */}
      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Částka ({state.settings.currency})</label>
        <div className="relative">
          <input
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-background border border-surface-border rounded-xl px-4 py-4 text-2xl font-bold text-text-primary focus:outline-none focus:border-primary"
            placeholder="0.00"
            required
          />
          <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-text-secondary font-bold">
            {state.settings.currency === 'CZK' ? 'Kč' : state.settings.currency === 'EUR' ? '€' : '$'}
          </div>
        </div>
      </div>

      {/* Person */}
      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Osoba</label>
        <select
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary appearance-none"
          required
        >
          {state.people.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {/* Category */}
      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Kategorie</label>
        <div className="grid grid-cols-4 gap-2">
          {state.categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`flex flex-col items-center justify-center py-3 rounded-xl border transition-all ${categoryId === cat.id ? 'bg-primary/20 border-primary' : 'bg-surface border-surface-border opacity-60 hover:opacity-100'}`}
            >
              <span className="text-xl mb-1" style={{ color: cat.color }}>●</span>
              <span className="text-[10px] font-medium text-text-secondary truncate w-full text-center px-1">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Popis (volitelné)</label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
          placeholder="Za co to bylo?"
        />
      </div>

      {/* Date */}
      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Datum</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
          required
        />
      </div>

      <button type="submit" className="w-full py-4 rounded-2xl bg-primary text-background font-bold text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors">
        Uložit dluh
      </button>
    </form>
  );
}
