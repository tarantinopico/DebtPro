import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, ArrowUpRight, ArrowDownLeft, CheckCircle2, Trash2, MoreVertical, Coins, SplitSquareHorizontal, Zap, Share2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { formatCurrency } from '../lib/utils';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { BottomSheet } from './BottomSheet';
import { NewDebtForm } from './NewDebtForm';
import { SwipeableDebtItem } from './SwipeableDebtItem';

export function Dashboard() {
  const { state, updateDebt, deleteDebt, addDebt } = useStore();
  const { debts, settings, people, categories } = state;
  const [isNewDebtOpen, setIsNewDebtOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>();
  
  const [isPartialPaymentOpen, setIsPartialPaymentOpen] = useState(false);
  const [partialPaymentDebtId, setPartialPaymentDebtId] = useState<string | null>(null);
  const [partialAmount, setPartialAmount] = useState('');

  const [isSplitBillOpen, setIsSplitBillOpen] = useState(false);
  const [splitAmount, setSplitAmount] = useState('');
  const [splitDescription, setSplitDescription] = useState('');
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [showAllDebts, setShowAllDebts] = useState(false);

  const activeDebts = debts.filter(d => !d.isPaid);
  const displayedDebts = showAllDebts ? activeDebts : activeDebts.slice(0, 5);
  const totalOwedToMe = activeDebts.filter(d => d.type === 'owed_to_me').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
  const totalIOwe = activeDebts.filter(d => d.type === 'i_owe').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
  const netBalance = totalOwedToMe - totalIOwe;

  const handleMarkPaid = (id: string) => {
    updateDebt(id, { isPaid: true, paidAmount: debts.find(d => d.id === id)?.amount || 0 });
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#00FF87', '#D0BCFF', '#ffffff']
    });
    toast.success('Dluh byl označen jako zaplacený!');
  };

  const handleDelete = (id: string) => {
    deleteDebt(id);
    toast.error('Dluh byl smazán.');
  };

  const openNewDebt = (categoryId?: string) => {
    setSelectedCategoryId(categoryId);
    setIsNewDebtOpen(true);
  };

  const handlePartialPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partialPaymentDebtId || !partialAmount) return;
    
    const debt = debts.find(d => d.id === partialPaymentDebtId);
    if (!debt) return;

    const amount = parseFloat(partialAmount);
    const newPaidAmount = (debt.paidAmount || 0) + amount;
    
    if (newPaidAmount >= (debt.amount || 0)) {
      handleMarkPaid(debt.id);
    } else {
      updateDebt(debt.id, { paidAmount: newPaidAmount });
      toast.success(`Zaznamenána částečná platba: ${formatCurrency(amount, settings.currency)}`);
    }
    
    setIsPartialPaymentOpen(false);
    setPartialAmount('');
    setPartialPaymentDebtId(null);
  };

  const handleSplitBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitAmount || selectedPeople.length === 0) {
      toast.error('Zadejte částku a vyberte alespoň jednu osobu.');
      return;
    }

    const total = parseFloat(splitAmount);
    // Split among selected people + yourself
    const splitCount = selectedPeople.length + 1;
    const amountPerPerson = total / splitCount;

    selectedPeople.forEach(personId => {
      addDebt({
        personId,
        amount: amountPerPerson,
        description: splitDescription || 'Rozdělený účet',
        categoryId: categories[0]?.id || '',
        date: new Date().toISOString(),
        type: 'owed_to_me',
        isPaid: false,
        paidAmount: 0,
      });
    });

    toast.success(`Účet rozdělen. Každý dluží ${formatCurrency(amountPerPerson, settings.currency)}`);
    setIsSplitBillOpen(false);
    setSplitAmount('');
    setSplitDescription('');
    setSelectedPeople([]);
  };

  const togglePersonSelection = (id: string) => {
    setSelectedPeople(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  return (
    <div className="p-4 pb-24 space-y-6">
      <header className="flex justify-between items-center pt-8 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Přehled</h1>
          <p className="text-sm text-text-secondary">Vítejte zpět</p>
        </div>
        <button className="w-10 h-10 rounded-full bg-surface border border-surface-border flex items-center justify-center">
          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Avatar" className="w-8 h-8 rounded-full" />
        </button>
      </header>

      {/* Floating Balance Card */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="glass-card p-6 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-3xl -mr-10 -mt-10" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-positive/20 rounded-full blur-2xl -ml-10 -mb-10" />
        
        <div className="relative z-10">
          <p className="text-sm font-medium text-text-secondary mb-1">Celkový zůstatek</p>
          <h2 className={`text-4xl font-bold tracking-tight ${settings.privacyMode ? 'blur-amount' : ''}`}>
            {formatCurrency(netBalance, settings.currency)}
          </h2>
          
          <div className="flex gap-4 mt-6">
            <div className="flex-1 glass-button p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-positive/20 flex items-center justify-center text-positive">
                <ArrowDownLeft size={18} />
              </div>
              <div>
                <p className="text-[10px] text-text-secondary uppercase tracking-wider font-semibold">Dluží mi</p>
                <p className={`font-semibold text-positive ${settings.privacyMode ? 'blur-amount' : ''}`}>
                  {formatCurrency(totalOwedToMe, settings.currency)}
                </p>
              </div>
            </div>
            <div className="flex-1 glass-button p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-negative/20 flex items-center justify-center text-negative">
                <ArrowUpRight size={18} />
              </div>
              <div>
                <p className="text-[10px] text-text-secondary uppercase tracking-wider font-semibold">Dlužím</p>
                <p className={`font-semibold text-negative ${settings.privacyMode ? 'blur-amount' : ''}`}>
                  {formatCurrency(totalIOwe, settings.currency)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <section>
        <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Rychlé akce</h3>
        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2 -mx-4 px-4">
          <button onClick={() => openNewDebt()} className="flex-shrink-0 w-16 h-16 rounded-[20px] bg-primary text-background flex flex-col items-center justify-center gap-1 shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors">
            <Plus size={24} />
            <span className="text-[10px] font-semibold">Nový</span>
          </button>
          <button onClick={() => setIsSplitBillOpen(true)} className="flex-shrink-0 w-24 h-16 rounded-[20px] bg-surface-border text-text-primary flex flex-col items-center justify-center gap-1 hover:bg-surface-border/80 transition-colors">
            <SplitSquareHorizontal size={20} className="text-primary" />
            <span className="text-[10px] font-semibold">Rozdělit účet</span>
          </button>
          
          {/* User defined Quick Actions */}
          {state.quickActions.map(action => (
            <button 
              key={action.id} 
              onClick={() => {
                addDebt({
                  personId: action.personId,
                  amount: action.amount,
                  type: action.type,
                  categoryId: state.categories[0]?.id || '',
                  description: action.description || action.name,
                  date: new Date().toISOString(),
                  isPaid: false,
                  paidAmount: 0,
                });
                toast.success(`Rychlá akce "${action.name}" přidána`);
              }} 
              className="flex-shrink-0 w-24 h-16 rounded-[20px] glass-button flex flex-col items-center justify-center gap-1 hover:bg-surface-border transition-colors border-primary/30"
            >
              <Zap size={16} className="text-primary" />
              <span className="text-[10px] font-medium text-text-secondary truncate w-full px-2 text-center">{action.name}</span>
            </button>
          ))}

          {/* Categories */}
          {state.categories.map(cat => (
            <button key={cat.id} onClick={() => openNewDebt(cat.id)} className="flex-shrink-0 w-24 h-16 rounded-[20px] glass-button flex flex-col items-center justify-center gap-1 hover:bg-surface-border transition-colors">
              <span className="text-xl" style={{ color: cat.color }}>●</span>
              <span className="text-[10px] font-medium text-text-secondary">{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Active Debts */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Aktivní dluhy</h3>
          {activeDebts.length > 5 && (
            <button 
              onClick={() => setShowAllDebts(!showAllDebts)} 
              className="text-xs text-primary font-medium"
            >
              {showAllDebts ? 'Zobrazit méně' : 'Zobrazit vše'}
            </button>
          )}
        </div>
        
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {activeDebts.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-8 text-text-secondary glass-card"
              >
                <p>Žádné aktivní dluhy. Paráda!</p>
              </motion.div>
            ) : (
              displayedDebts.map(debt => {
                const person = state.people.find(p => p.id === debt.personId);
                const isOwedToMe = debt.type === 'owed_to_me';
                const progress = ((debt.paidAmount || 0) / (debt.amount || 1)) * 100;
                
                return (
                  <SwipeableDebtItem
                    key={debt.id}
                    onMarkPaid={() => handleMarkPaid(debt.id)}
                    onDelete={() => handleDelete(debt.id)}
                  >
                    <div className="glass-card p-4 flex items-center gap-4 relative overflow-hidden group rounded-[28px] border-none shadow-none bg-background/80 backdrop-blur-xl">
                      <img 
                        src={person?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${person?.name || 'Unknown'}`} 
                        alt={person?.name} 
                        className="w-12 h-12 rounded-full bg-surface-border"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-text-primary truncate">{person?.name || 'Neznámý'}</h4>
                        <p className="text-xs text-text-secondary truncate">{debt.description}</p>
                        
                        {/* Progress Bar for Partial Payments */}
                        {(debt.paidAmount || 0) > 0 && (
                          <div className="mt-2">
                            <div className="flex justify-between text-[10px] text-text-secondary mb-1">
                              <span>Zaplaceno {formatCurrency(debt.paidAmount || 0, settings.currency)}</span>
                              <span>z {formatCurrency(debt.amount || 0, settings.currency)}</span>
                            </div>
                            <div className="h-1.5 w-full bg-surface-border rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${isOwedToMe ? 'bg-positive' : 'bg-negative'}`} 
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="text-right whitespace-nowrap flex flex-col items-end">
                        <p className={`font-bold ${isOwedToMe ? 'text-positive' : 'text-negative'} ${settings.privacyMode ? 'blur-amount' : ''}`}>
                          {isOwedToMe ? '+' : '-'}{formatCurrency((debt.amount || 0) - (debt.paidAmount || 0), settings.currency)}
                        </p>
                        <p className="text-[10px] text-text-secondary mb-2">{new Date(debt.date).toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US')}</p>
                        
                        <div className="flex items-center gap-1 mt-1">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkPaid(debt.id);
                            }}
                            className="p-1.5 rounded-full bg-surface-border text-text-secondary hover:text-positive transition-colors"
                            title="Zaplatit vše"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (navigator.share) {
                                navigator.share({
                                  title: 'Debt Pro',
                                  text: `Ahoj ${person?.name}, připomínám náš společný dluh: ${debt.description || 'Bez popisu'} ve výši ${formatCurrency((debt.amount || 0) - (debt.paidAmount || 0), settings.currency)}.`,
                                }).catch(console.error);
                              } else {
                                toast.error('Sdílení není na tomto zařízení podporováno.');
                              }
                            }}
                            className="p-1.5 rounded-full bg-surface-border text-text-secondary hover:text-primary transition-colors"
                            title="Sdílet"
                          >
                            <Share2 size={14} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setPartialPaymentDebtId(debt.id);
                              setIsPartialPaymentOpen(true);
                            }}
                            className="p-1.5 rounded-full bg-surface-border text-text-secondary hover:text-primary transition-colors"
                            title="Částečná platba"
                          >
                            <Coins size={14} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm('Opravdu chcete smazat tento dluh?')) {
                                handleDelete(debt.id);
                              }
                            }}
                            className="p-1.5 rounded-full bg-surface-border text-text-secondary hover:text-negative transition-colors"
                            title="Smazat dluh"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </SwipeableDebtItem>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </section>

      <BottomSheet
        isOpen={isNewDebtOpen}
        onClose={() => setIsNewDebtOpen(false)}
        title="Nový dluh"
      >
        <NewDebtForm onClose={() => setIsNewDebtOpen(false)} initialCategoryId={selectedCategoryId} />
      </BottomSheet>

      <BottomSheet
        isOpen={isPartialPaymentOpen}
        onClose={() => {
          setIsPartialPaymentOpen(false);
          setPartialAmount('');
          setPartialPaymentDebtId(null);
        }}
        title="Částečná platba"
      >
        <form onSubmit={handlePartialPaymentSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Částka k zaplacení ({settings.currency})</label>
            <div className="relative">
              <input
                type="number"
                min="0.01"
                step="0.01"
                max={debts.find(d => d.id === partialPaymentDebtId)?.amount || 0}
                value={partialAmount}
                onChange={(e) => setPartialAmount(e.target.value)}
                className="w-full bg-background border border-surface-border rounded-xl px-4 py-4 text-2xl font-bold text-text-primary focus:outline-none focus:border-primary"
                placeholder="0.00"
                required
              />
            </div>
          </div>
          <button type="submit" className="w-full py-4 rounded-2xl bg-primary text-background font-bold text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors">
            Zaznamenat platbu
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        isOpen={isSplitBillOpen}
        onClose={() => {
          setIsSplitBillOpen(false);
          setSplitAmount('');
          setSplitDescription('');
          setSelectedPeople([]);
        }}
        title="Rozdělit účet"
      >
        <form onSubmit={handleSplitBillSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Celková částka ({settings.currency})</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={splitAmount}
              onChange={(e) => setSplitAmount(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-4 text-2xl font-bold text-text-primary focus:outline-none focus:border-primary"
              placeholder="0.00"
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Popis (volitelné)</label>
            <input
              type="text"
              value={splitDescription}
              onChange={(e) => setSplitDescription(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              placeholder="Za co to bylo?"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-2">S kým se dělíte? (Vy + vybraní)</label>
            <div className="space-y-2 max-h-48 overflow-y-auto hide-scrollbar">
              {people.length === 0 ? (
                <p className="text-sm text-text-secondary">Nejprve přidejte osoby v záložce Lidé.</p>
              ) : (
                people.map(person => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => togglePersonSelection(person.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border transition-colors ${selectedPeople.includes(person.id) ? 'bg-primary/20 border-primary' : 'bg-surface border-surface-border'}`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={person.avatarUrl} alt={person.name} className="w-8 h-8 rounded-full" />
                      <span className="font-medium text-text-primary">{person.name}</span>
                    </div>
                    {selectedPeople.includes(person.id) && <CheckCircle2 size={18} className="text-primary" />}
                  </button>
                ))
              )}
            </div>
          </div>

          {splitAmount && selectedPeople.length > 0 && (
            <div className="p-4 bg-surface-border rounded-xl text-center">
              <p className="text-sm text-text-secondary">Každý zaplatí (včetně vás)</p>
              <p className="text-xl font-bold text-primary mt-1">
                {formatCurrency(parseFloat(splitAmount) / (selectedPeople.length + 1), settings.currency)}
              </p>
            </div>
          )}

          <button type="submit" className="w-full py-4 rounded-2xl bg-primary text-background font-bold text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors">
            Rozdělit a uložit
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
