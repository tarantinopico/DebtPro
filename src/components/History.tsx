import React from 'react';
import { motion } from 'motion/react';
import { useStore } from '../store/useStore';
import { formatCurrency } from '../lib/utils';
import { format } from 'date-fns';
import { cs, enUS } from 'date-fns/locale';
import { Trash2 } from 'lucide-react';

export function History() {
  const { state, deleteDebt } = useStore();
  const { debts, people, categories, settings } = state;

  const paidDebts = debts.filter(d => d.isPaid).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="p-4 pb-24 space-y-6">
      <header className="pt-8 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Historie</h1>
          <p className="text-sm text-text-secondary">Vyrovnané účty</p>
        </div>
        {paidDebts.length > 0 && (
          <button 
            onClick={() => {
              if (window.confirm('Opravdu chcete vymazat celou historii zaplacených dluhů?')) {
                paidDebts.forEach(debt => deleteDebt(debt.id));
              }
            }}
            className="text-xs text-negative hover:underline font-medium flex items-center gap-1"
          >
            <Trash2 size={14} />
            Vymazat historii
          </button>
        )}
      </header>

      {paidDebts.length === 0 ? (
        <div className="text-center py-12 text-text-secondary glass-card">
          <p>Zatím žádná historie.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {paidDebts.map(debt => {
            const person = people.find(p => p.id === debt.personId);
            const category = categories.find(c => c.id === debt.categoryId);
            const isOwedToMe = debt.type === 'owed_to_me';

            return (
              <motion.div
                key={debt.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-4 flex items-center gap-4 opacity-75 hover:opacity-100 transition-opacity"
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${category?.color}20`, color: category?.color }}>
                  <span className="text-xl">●</span>
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-text-primary line-through decoration-text-secondary">{person?.name || 'Neznámý'}</h4>
                  <p className="text-xs text-text-secondary">{debt.description}</p>
                </div>
                <div className="text-right flex flex-col items-end">
                  <p className={`font-bold text-text-secondary ${settings.privacyMode ? 'blur-amount' : ''}`}>
                    {formatCurrency(debt.amount || 0, settings.currency)}
                  </p>
                  <p className="text-[10px] text-text-secondary mb-2">
                    {format(new Date(debt.date), settings.language === 'cs' ? 'dd.MM.yyyy' : 'MM/dd/yyyy', { locale: settings.language === 'cs' ? cs : enUS })}
                  </p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Opravdu chcete smazat tento záznam z historie?')) {
                        deleteDebt(debt.id);
                      }
                    }}
                    className="p-1.5 rounded-full bg-surface-border text-text-secondary hover:text-negative transition-colors"
                    title="Smazat záznam"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
