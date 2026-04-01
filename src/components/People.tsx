import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, UserCircle2, Star, MessageCircle, Trash2, Info } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatCurrency } from '../lib/utils';
import { toast } from 'sonner';
import { BottomSheet } from './BottomSheet';

export function People() {
  const { state, addPerson, deletePerson, updateDebt } = useStore();
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  const filteredPeople = state.people.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addPerson({ name: newName, notes: newNotes, avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${newName}` });
    setNewName('');
    setNewNotes('');
    setIsAdding(false);
    toast.success('Osoba přidána');
  };

  const handleDeletePerson = (personId: string) => {
    const hasActiveDebts = state.debts.some(d => d.personId === personId && !d.isPaid);
    if (hasActiveDebts) {
      toast.error('Nelze smazat osobu s aktivními dluhy.');
      return;
    }
    if (window.confirm('Opravdu chcete smazat tuto osobu?')) {
      deletePerson(personId);
      toast.success('Osoba smazána');
    }
  };

  const calculateReliability = (personId: string) => {
    const personDebts = state.debts.filter(d => d.personId === personId);
    if (personDebts.length === 0) return 100;
    const paidDebts = personDebts.filter(d => d.isPaid);
    return Math.round((paidDebts.length / personDebts.length) * 100);
  };

  const getNetBalance = (personId: string) => {
    const personDebts = state.debts.filter(d => d.personId === personId && !d.isPaid);
    const owedToMe = personDebts.filter(d => d.type === 'owed_to_me').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    const iOwe = personDebts.filter(d => d.type === 'i_owe').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    return owedToMe - iOwe;
  };

  return (
    <div className="p-4 pb-24 space-y-6">
      <header className="pt-8 pb-4">
        <h1 className="text-2xl font-bold text-text-primary">Lidé</h1>
        <p className="text-sm text-text-secondary">Správa kontaktů a spolehlivosti</p>
      </header>

      <div className="relative">
        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
          <Search size={18} className="text-text-secondary" />
        </div>
        <input
          type="text"
          placeholder="Hledat osobu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-surface border border-surface-border rounded-[16px] py-3 pl-10 pr-4 text-text-primary focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <button
        onClick={() => setIsAdding(true)}
        className="w-full glass-button py-4 flex items-center justify-center gap-2 text-primary font-semibold hover:bg-primary/10 transition-colors"
      >
        <Plus size={20} />
        Přidat osobu
      </button>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddPerson} className="glass-card p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Jméno</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-background border border-surface-border rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Poznámka</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-background border border-surface-border rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-2 rounded-xl border border-surface-border text-text-secondary font-medium">Zrušit</button>
                <button type="submit" className="flex-1 py-2 rounded-xl bg-primary text-background font-medium">Uložit</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {filteredPeople.map(person => {
          const reliability = calculateReliability(person.id);
          const netBalance = getNetBalance(person.id);
          
          return (
            <motion.div
              key={person.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-4 flex items-center gap-4 relative overflow-hidden group"
            >
              <img src={person.avatarUrl} alt={person.name} className="w-14 h-14 rounded-full bg-surface-border" />
              <div className="flex-1">
                <h4 className="font-semibold text-text-primary text-lg">{person.name}</h4>
                <div className="flex items-center gap-1 text-xs text-text-secondary mt-1">
                  <Star size={12} className={reliability >= 80 ? 'text-positive' : reliability >= 50 ? 'text-yellow-500' : 'text-negative'} />
                  <span>Spolehlivost: {reliability}%</span>
                </div>
              </div>
              <div className="text-right flex flex-col items-end">
                <p className={`font-bold ${netBalance > 0 ? 'text-positive' : netBalance < 0 ? 'text-negative' : 'text-text-secondary'} ${state.settings.privacyMode ? 'blur-amount' : ''}`}>
                  {netBalance > 0 ? '+' : ''}{formatCurrency(netBalance, state.settings.currency)}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <button 
                    onClick={() => {
                      const message = encodeURIComponent(`Ahoj ${person.name}, připomínám náš společný dluh. Můžeš to prosím zkontrolovat?`);
                      window.open(`https://wa.me/?text=${message}`, '_blank');
                    }}
                    className="text-xs flex items-center gap-1 text-primary hover:underline"
                    title="Připomenout na WhatsApp"
                  >
                    <MessageCircle size={14} />
                  </button>
                  <button 
                    onClick={() => setSelectedPersonId(person.id)}
                    className="text-xs flex items-center gap-1 text-text-secondary hover:text-primary transition-colors"
                    title="Statistiky osoby"
                  >
                    <Info size={14} />
                  </button>
                  <button 
                    onClick={() => handleDeletePerson(person.id)}
                    className="text-xs flex items-center gap-1 text-text-secondary hover:text-negative transition-colors"
                    title="Smazat osobu"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <BottomSheet
        isOpen={!!selectedPersonId}
        onClose={() => setSelectedPersonId(null)}
        title={state.people.find(p => p.id === selectedPersonId)?.name || 'Statistiky osoby'}
      >
        {selectedPersonId && (() => {
          const person = state.people.find(p => p.id === selectedPersonId);
          if (!person) return null;

          const personDebts = state.debts.filter(d => d.personId === selectedPersonId);
          const activeDebts = personDebts.filter(d => !d.isPaid);
          const paidDebts = personDebts.filter(d => d.isPaid);
          
          const owedToMe = activeDebts.filter(d => d.type === 'owed_to_me').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
          const iOwe = activeDebts.filter(d => d.type === 'i_owe').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
          const totalPaid = paidDebts.reduce((acc, d) => acc + (d.amount || 0), 0);
          
          const reliability = calculateReliability(person.id);

          return (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <img src={person.avatarUrl} alt={person.name} className="w-16 h-16 rounded-full bg-surface-border" />
                <div>
                  <h3 className="text-xl font-bold text-text-primary">{person.name}</h3>
                  <p className="text-sm text-text-secondary">{person.notes || 'Bez poznámky'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card p-4">
                  <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Dluží mi</p>
                  <p className={`text-xl font-bold text-positive ${state.settings.privacyMode ? 'blur-amount' : ''}`}>
                    {formatCurrency(owedToMe, state.settings.currency)}
                  </p>
                </div>
                <div className="glass-card p-4">
                  <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Dlužím</p>
                  <p className={`text-xl font-bold text-negative ${state.settings.privacyMode ? 'blur-amount' : ''}`}>
                    {formatCurrency(iOwe, state.settings.currency)}
                  </p>
                </div>
                <div className="glass-card p-4">
                  <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Spolehlivost</p>
                  <div className="flex items-center gap-1">
                    <Star size={16} className={reliability >= 80 ? 'text-positive' : reliability >= 50 ? 'text-yellow-500' : 'text-negative'} />
                    <p className="text-xl font-bold text-text-primary">{reliability}%</p>
                  </div>
                </div>
                <div className="glass-card p-4">
                  <p className="text-xs text-text-secondary uppercase tracking-wider mb-1">Historie</p>
                  <p className="text-xl font-bold text-text-primary">{personDebts.length} dluhů</p>
                  <p className="text-xs text-text-secondary mt-1">{paidDebts.length} zaplaceno</p>
                </div>
              </div>
              
              {activeDebts.length > 0 && (
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Aktivní dluhy</h4>
                    <button 
                      onClick={() => {
                        if (window.confirm(`Opravdu chcete označit všechny dluhy s osobou ${person.name} jako zaplacené?`)) {
                          activeDebts.forEach(debt => {
                            updateDebt(debt.id, { isPaid: true, paidAmount: debt.amount || 0 });
                          });
                          toast.success('Všechny dluhy byly označeny jako zaplacené.');
                          setSelectedPersonId(null);
                        }
                      }}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Zaplatit vše
                    </button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {activeDebts.map(debt => (
                      <div key={debt.id} className="flex justify-between items-center p-3 rounded-xl bg-surface-border/50">
                        <div>
                          <p className="text-sm font-medium text-text-primary">{debt.description || 'Bez popisu'}</p>
                          <p className="text-[10px] text-text-secondary">{new Date(debt.date).toLocaleDateString(state.settings.language === 'cs' ? 'cs-CZ' : 'en-US')}</p>
                        </div>
                        <p className={`font-bold ${debt.type === 'owed_to_me' ? 'text-positive' : 'text-negative'} ${state.settings.privacyMode ? 'blur-amount' : ''}`}>
                          {debt.type === 'owed_to_me' ? '+' : '-'}{formatCurrency((debt.amount || 0) - (debt.paidAmount || 0), state.settings.currency)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </BottomSheet>
    </div>
  );
}
