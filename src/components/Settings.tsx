import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useStore, QuickAction } from '../store/useStore';
import { Eye, EyeOff, Globe, Download, Upload, Trash2, Plus, Tag, CheckCircle2, Zap, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { BottomSheet } from './BottomSheet';

export function Settings() {
  const { state, updateSettings, exportData, importData, addCategory, deleteCategory, addQuickAction, updateQuickAction, deleteQuickAction } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#D0BCFF');

  const [isQuickActionModalOpen, setIsQuickActionModalOpen] = useState(false);
  const [editingQuickAction, setEditingQuickAction] = useState<QuickAction | null>(null);
  const [qaName, setQaName] = useState('');
  const [qaAmount, setQaAmount] = useState('');
  const [qaPersonId, setQaPersonId] = useState('');
  const [qaDescription, setQaDescription] = useState('');
  const [qaType, setQaType] = useState<'owed_to_me' | 'i_owe'>('owed_to_me');

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (importData(content)) {
        toast.success('Data byla úspěšně importována.');
      } else {
        toast.error('Chyba při importu dat. Neplatný formát.');
      }
    };
    reader.readAsText(file);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    
    addCategory({
      name: newCategoryName.trim(),
      color: newCategoryColor,
      icon: 'Tag' // Default icon for now
    });
    
    toast.success('Kategorie přidána');
    setNewCategoryName('');
    setIsCategoryModalOpen(false);
  };

  const handleDeleteCategory = (id: string) => {
    // Check if category is used
    const isUsed = state.debts.some(d => d.categoryId === id);
    if (isUsed) {
      toast.error('Nelze smazat kategorii, která je používána u dluhů.');
      return;
    }
    deleteCategory(id);
    toast.success('Kategorie smazána');
  };

  const openQuickActionModal = (action?: QuickAction) => {
    if (action) {
      setEditingQuickAction(action);
      setQaName(action.name);
      setQaAmount(action.amount.toString());
      setQaPersonId(action.personId);
      setQaDescription(action.description);
      setQaType(action.type);
    } else {
      setEditingQuickAction(null);
      setQaName('');
      setQaAmount('');
      setQaPersonId(state.people[0]?.id || '');
      setQaDescription('');
      setQaType('owed_to_me');
    }
    setIsQuickActionModalOpen(true);
  };

  const handleSaveQuickAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaName || !qaAmount || !qaPersonId) {
      toast.error('Vyplňte všechna povinná pole.');
      return;
    }

    const actionData = {
      name: qaName,
      amount: parseFloat(qaAmount),
      personId: qaPersonId,
      description: qaDescription,
      type: qaType,
    };

    if (editingQuickAction) {
      updateQuickAction(editingQuickAction.id, actionData);
      toast.success('Rychlá akce upravena');
    } else {
      addQuickAction(actionData);
      toast.success('Rychlá akce přidána');
    }
    
    setIsQuickActionModalOpen(false);
  };

  const handleDeleteQuickAction = (id: string) => {
    deleteQuickAction(id);
    toast.success('Rychlá akce smazána');
  };

  return (
    <div className="p-4 pb-24 space-y-6">
      <header className="pt-8 pb-4">
        <h1 className="text-2xl font-bold text-text-primary">Nastavení</h1>
        <p className="text-sm text-text-secondary">Přizpůsobení aplikace</p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="glass-card p-4 space-y-6">
          {/* Privacy Mode */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${state.settings.privacyMode ? 'bg-primary/20 text-primary' : 'bg-surface-border text-text-secondary'}`}>
                {state.settings.privacyMode ? <EyeOff size={20} /> : <Eye size={20} />}
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Režim soukromí</h3>
                <p className="text-xs text-text-secondary">Skryje finanční částky</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={state.settings.privacyMode}
                onChange={(e) => updateSettings({ privacyMode: e.target.checked })}
              />
              <div className="w-11 h-6 bg-surface-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          {/* Currency */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-border text-text-secondary flex items-center justify-center">
                <span className="font-bold">Kč</span>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Měna</h3>
                <p className="text-xs text-text-secondary">Výchozí měna aplikace</p>
              </div>
            </div>
            <select
              value={state.settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value as any })}
              className="bg-background border border-surface-border rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="CZK">CZK (Kč)</option>
              <option value="EUR">EUR (€)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>

          {/* Language */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-border text-text-secondary flex items-center justify-center">
                <Globe size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Jazyk</h3>
                <p className="text-xs text-text-secondary">Jazyk rozhraní</p>
              </div>
            </div>
            <select
              value={state.settings.language}
              onChange={(e) => updateSettings({ language: e.target.value as any })}
              className="bg-background border border-surface-border rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="cs">Čeština</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        {/* Quick Actions Management */}
        <div className="glass-card p-4 space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Rychlé akce</h3>
            <button onClick={() => openQuickActionModal()} className="text-xs text-primary font-medium flex items-center gap-1">
              <Plus size={14} /> Přidat
            </button>
          </div>
          
          <div className="space-y-2">
            {state.quickActions.length === 0 ? (
              <p className="text-sm text-text-secondary text-center py-2">Zatím žádné rychlé akce.</p>
            ) : (
              state.quickActions.map(action => {
                const person = state.people.find(p => p.id === action.personId);
                return (
                  <div key={action.id} className="flex items-center justify-between p-3 rounded-xl bg-surface border border-surface-border">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center">
                        <Zap size={16} />
                      </div>
                      <div>
                        <span className="font-medium text-text-primary block">{action.name}</span>
                        <span className="text-xs text-text-secondary">{person?.name || 'Neznámý'} • {action.amount} {state.settings.currency}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => openQuickActionModal(action)}
                        className="p-2 text-text-secondary hover:text-primary transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteQuickAction(action.id)}
                        className="p-2 text-text-secondary hover:text-negative transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Categories Management */}
        <div className="glass-card p-4 space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Kategorie</h3>
            <button onClick={() => setIsCategoryModalOpen(true)} className="text-xs text-primary font-medium flex items-center gap-1">
              <Plus size={14} /> Přidat
            </button>
          </div>
          
          <div className="space-y-2">
            {state.categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl bg-surface border border-surface-border">
                <div className="flex items-center gap-3">
                  <span className="text-xl" style={{ color: cat.color }}>●</span>
                  <span className="font-medium text-text-primary">{cat.name}</span>
                </div>
                <button 
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-2 text-text-secondary hover:text-negative transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Data Management */}
        <div className="glass-card p-4 space-y-4">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-2">Správa dat</h3>
          
          <button onClick={exportData} className="w-full glass-button py-3 px-4 flex items-center justify-between text-text-primary hover:bg-surface-border transition-colors">
            <div className="flex items-center gap-3">
              <Download size={18} className="text-primary" />
              <span>Exportovat zálohu (JSON)</span>
            </div>
          </button>
          
          <button onClick={() => fileInputRef.current?.click()} className="w-full glass-button py-3 px-4 flex items-center justify-between text-text-primary hover:bg-surface-border transition-colors">
            <div className="flex items-center gap-3">
              <Upload size={18} className="text-positive" />
              <span>Importovat zálohu (JSON)</span>
            </div>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleImport} accept=".json" className="hidden" />
          
          <button onClick={() => {
            // We can't use window.confirm easily in an iframe without issues sometimes, but let's keep it simple or use a custom modal.
            // Since it's a PWA, window.confirm is okay, but let's use toast for feedback.
            if (window.confirm('Opravdu chcete smazat všechna data? Tato akce je nevratná.')) {
              localStorage.removeItem('debt-pro-state');
              window.location.reload();
            }
          }} className="w-full glass-button py-3 px-4 flex items-center justify-between text-negative hover:bg-negative/10 transition-colors border-negative/20">
            <div className="flex items-center gap-3">
              <Trash2 size={18} />
              <span>Smazat všechna data</span>
            </div>
          </button>
        </div>
      </motion.div>

      <BottomSheet
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Nová kategorie"
      >
        <form onSubmit={handleAddCategory} className="space-y-6">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Název kategorie</label>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              placeholder="Např. Jídlo"
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-2">Barva</label>
            <div className="flex gap-3">
              {['#D0BCFF', '#FF0055', '#00FF87', '#FFD700', '#38BDF8', '#F472B6'].map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewCategoryColor(color)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${newCategoryColor === color ? 'scale-110 ring-2 ring-white' : ''}`}
                  style={{ backgroundColor: color }}
                >
                  {newCategoryColor === color && <CheckCircle2 size={16} className="text-background" />}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="w-full py-4 rounded-2xl bg-primary text-background font-bold text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors">
            Přidat kategorii
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        isOpen={isQuickActionModalOpen}
        onClose={() => setIsQuickActionModalOpen(false)}
        title={editingQuickAction ? "Upravit rychlou akci" : "Nová rychlá akce"}
      >
        <form onSubmit={handleSaveQuickAction} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Název akce (na tlačítku)</label>
            <input
              type="text"
              value={qaName}
              onChange={(e) => setQaName(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              placeholder="Např. Cigareta Martinovi"
              required
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-text-secondary mb-1">Částka</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={qaAmount}
                onChange={(e) => setQaAmount(e.target.value)}
                className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
                placeholder="0.00"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-text-secondary mb-1">Typ</label>
              <select
                value={qaType}
                onChange={(e) => setQaType(e.target.value as any)}
                className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="owed_to_me">Dluží mi</option>
                <option value="i_owe">Dlužím</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Osoba</label>
            <select
              value={qaPersonId}
              onChange={(e) => setQaPersonId(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              required
            >
              <option value="" disabled>Vyberte osobu</option>
              {state.people.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Popis dluhu (volitelné)</label>
            <input
              type="text"
              value={qaDescription}
              onChange={(e) => setQaDescription(e.target.value)}
              className="w-full bg-background border border-surface-border rounded-xl px-4 py-3 text-text-primary focus:outline-none focus:border-primary"
              placeholder="Např. Krabička cigaret"
            />
          </div>

          <button type="submit" className="w-full py-4 rounded-2xl bg-primary text-background font-bold text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors mt-4">
            Uložit rychlou akci
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
