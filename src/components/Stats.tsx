import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../store/useStore';
import { formatCurrency } from '../lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download, FileText, File, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { BottomSheet } from './BottomSheet';

export function Stats() {
  const { state } = useStore();
  const { debts, categories, settings, people } = state;
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const activeDebts = debts.filter(d => !d.isPaid);
  
  const categoryData = categories.map(cat => {
    const amount = activeDebts
      .filter(d => d.categoryId === cat.id && d.type === 'owed_to_me')
      .reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    return { name: cat.name, value: amount, color: cat.color };
  }).filter(d => d.value > 0);

  const myDebtCategoryData = categories.map(cat => {
    const amount = activeDebts
      .filter(d => d.categoryId === cat.id && d.type === 'i_owe')
      .reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    return { name: cat.name, value: amount, color: cat.color };
  }).filter(d => d.value > 0);

  const topDebtors = people.map(p => {
    const amount = activeDebts
      .filter(d => d.personId === p.id && d.type === 'owed_to_me')
      .reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    return { name: p.name, value: amount };
  }).filter(d => d.value > 0).sort((a, b) => b.value - a.value).slice(0, 3);

  const topCreditors = people.map(p => {
    const amount = activeDebts
      .filter(d => d.personId === p.id && d.type === 'i_owe')
      .reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
    return { name: p.name, value: amount };
  }).filter(d => d.value > 0).sort((a, b) => b.value - a.value).slice(0, 3);

  const totalPaid = debts.reduce((acc, d) => acc + (d.paidAmount || 0), 0);
  const totalDebtsCount = debts.length;
  const activeDebtsCount = activeDebts.length;

  // Calculate monthly data for the last 6 months
  const monthlyData = useMemo(() => {
    const data = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = d.toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US', { month: 'short' });
      
      const monthDebts = debts.filter(debt => {
        const debtDate = new Date(debt.date);
        return debtDate.getMonth() === d.getMonth() && debtDate.getFullYear() === d.getFullYear();
      });

      const owedToMe = monthDebts
        .filter(debt => debt.type === 'owed_to_me')
        .reduce((sum, debt) => sum + (debt.amount || 0), 0);
        
      const iOwe = monthDebts
        .filter(debt => debt.type === 'i_owe')
        .reduce((sum, debt) => sum + (debt.amount || 0), 0);

      data.push({
        name: monthName,
        'Dluží mi': owedToMe,
        'Dlužím': iOwe
      });
    }
    return data;
  }, [debts, settings.language]);

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(20);
      doc.text('Debt Pro - Výpis dluhů', 14, 22);
      
      // Date
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Datum vygenerování: ${new Date().toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US')}`, 14, 30);
      
      // Summary
      const totalOwedToMe = activeDebts.filter(d => d.type === 'owed_to_me').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
      const totalIOwe = activeDebts.filter(d => d.type === 'i_owe').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
      
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(`Celkem mi dluží: ${totalOwedToMe.toFixed(2)} ${settings.currency}`, 14, 40);
      doc.text(`Celkem dlužím: ${totalIOwe.toFixed(2)} ${settings.currency}`, 14, 48);

      // Table Data
      const tableColumn = ["Osoba", "Popis", "Kategorie", "Typ", "Částka", "Zbývá zaplatit", "Datum"];
      const tableRows = activeDebts.map(debt => {
        const person = people.find(p => p.id === debt.personId)?.name || 'Neznámý';
        const category = categories.find(c => c.id === debt.categoryId)?.name || 'Bez kategorie';
        const type = debt.type === 'owed_to_me' ? 'Dluží mi' : 'Dlužím';
        const remaining = (debt.amount || 0) - (debt.paidAmount || 0);
        const date = new Date(debt.date).toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US');
        
        return [
          person,
          debt.description || '-',
          category,
          type,
          `${debt.amount || 0} ${settings.currency}`,
          `${remaining} ${settings.currency}`,
          date
        ];
      });

      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 55,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [103, 80, 164] }, // Primary color
        alternateRowStyles: { fillColor: [245, 245, 245] }
      });
      
      doc.save('debt-pro-vypis.pdf');
      toast.success('PDF report byl úspěšně vygenerován.');
      setIsExportModalOpen(false);
    } catch (e) {
      console.error(e);
      toast.error('Chyba při generování PDF reportu.');
    }
  };

  const handleExportTXT = () => {
    try {
      let content = `Debt Pro - Výpis dluhů\n`;
      content += `Datum vygenerování: ${new Date().toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US')}\n\n`;
      
      const totalOwedToMe = activeDebts.filter(d => d.type === 'owed_to_me').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
      const totalIOwe = activeDebts.filter(d => d.type === 'i_owe').reduce((acc, d) => acc + (d.amount || 0) - (d.paidAmount || 0), 0);
      
      content += `Celkem mi dluží: ${totalOwedToMe.toFixed(2)} ${settings.currency}\n`;
      content += `Celkem dlužím: ${totalIOwe.toFixed(2)} ${settings.currency}\n\n`;
      
      content += `--- AKTIVNÍ DLUHY ---\n\n`;
      
      activeDebts.forEach(debt => {
        const person = people.find(p => p.id === debt.personId)?.name || 'Neznámý';
        const category = categories.find(c => c.id === debt.categoryId)?.name || 'Bez kategorie';
        const type = debt.type === 'owed_to_me' ? 'Dluží mi' : 'Dlužím';
        const remaining = (debt.amount || 0) - (debt.paidAmount || 0);
        const date = new Date(debt.date).toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US');
        
        content += `Osoba: ${person}\n`;
        content += `Popis: ${debt.description || '-'}\n`;
        content += `Kategorie: ${category}\n`;
        content += `Typ: ${type}\n`;
        content += `Částka: ${debt.amount || 0} ${settings.currency}\n`;
        content += `Zbývá zaplatit: ${remaining} ${settings.currency}\n`;
        content += `Datum: ${date}\n`;
        content += `------------------------\n`;
      });

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'debt-pro-vypis.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('TXT report byl úspěšně vygenerován.');
      setIsExportModalOpen(false);
    } catch (e) {
      console.error(e);
      toast.error('Chyba při generování TXT reportu.');
    }
  };

  const handleExportCSV = () => {
    try {
      const headers = ['Osoba', 'Popis', 'Kategorie', 'Typ', 'Částka', 'Zaplaceno', 'Zbývá', 'Datum'];
      const rows = activeDebts.map(debt => {
        const person = people.find(p => p.id === debt.personId)?.name || 'Neznámý';
        const category = categories.find(c => c.id === debt.categoryId)?.name || 'Bez kategorie';
        const type = debt.type === 'owed_to_me' ? 'Dluží mi' : 'Dlužím';
        const remaining = (debt.amount || 0) - (debt.paidAmount || 0);
        const date = new Date(debt.date).toLocaleDateString(settings.language === 'cs' ? 'cs-CZ' : 'en-US');
        
        return [
          `"${person}"`,
          `"${debt.description || ''}"`,
          `"${category}"`,
          `"${type}"`,
          debt.amount || 0,
          debt.paidAmount || 0,
          remaining,
          `"${date}"`
        ].join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' }); // \uFEFF for Excel UTF-8 BOM
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'debt-pro-vypis.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('CSV report byl úspěšně vygenerován.');
      setIsExportModalOpen(false);
    } catch (e) {
      console.error(e);
      toast.error('Chyba při generování CSV reportu.');
    }
  };

  return (
    <div className="p-4 pb-24 space-y-6">
      <header className="pt-8 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Statistiky</h1>
          <p className="text-sm text-text-secondary">Analýza dluhů</p>
        </div>
        <button onClick={() => setIsExportModalOpen(true)} className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center hover:bg-primary hover:text-background transition-colors">
          <Download size={20} />
        </button>
      </header>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Dluží mi podle kategorií</h3>
        
        {categoryData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-text-secondary">
            Nedostatek dat pro zobrazení
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value, settings.currency)}
                  contentStyle={{ backgroundColor: '#1A1C1E', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '16px' }}
                  itemStyle={{ color: '#E3E2E6' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="space-y-3 mt-6">
          {categoryData.map(cat => (
            <div key={cat.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="text-sm text-text-primary">{cat.name}</span>
              </div>
              <span className={`font-semibold ${settings.privacyMode ? 'blur-amount' : ''}`}>
                {formatCurrency(cat.value, settings.currency)}
              </span>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Vzniklé dluhy (posledních 6 měsíců)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="name" stroke="#8E9299" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#8E9299" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => value > 0 ? `${value >= 1000 ? (value/1000).toFixed(1) + 'k' : value}` : '0'} />
              <Tooltip 
                formatter={(value: number) => formatCurrency(value, settings.currency)}
                contentStyle={{ backgroundColor: '#1A1C1E', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '16px' }}
                itemStyle={{ color: '#E3E2E6' }}
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar dataKey="Dluží mi" fill="#00FF87" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="Dlužím" fill="#FF4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-2 gap-4"
      >
        <div className="glass-card p-4">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Celkem dluhů</h3>
          <p className="text-2xl font-bold text-text-primary">{totalDebtsCount}</p>
          <p className="text-xs text-text-secondary mt-1">Z toho {activeDebtsCount} aktivních</p>
        </div>
        <div className="glass-card p-4">
          <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Celkem zaplaceno</h3>
          <p className={`text-2xl font-bold text-positive ${settings.privacyMode ? 'blur-amount' : ''}`}>
            {formatCurrency(totalPaid, settings.currency)}
          </p>
        </div>
      </motion.div>

      {topDebtors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Největší dlužníci (Dluží mi)</h3>
          <div className="space-y-4">
            {topDebtors.map((debtor, index) => (
              <div key={debtor.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </div>
                  <span className="text-sm font-medium text-text-primary">{debtor.name}</span>
                </div>
                <span className={`font-semibold text-positive ${settings.privacyMode ? 'blur-amount' : ''}`}>
                  {formatCurrency(debtor.value, settings.currency)}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {topCreditors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">Komu nejvíce dlužím</h3>
          <div className="space-y-4">
            {topCreditors.map((creditor, index) => (
              <div key={creditor.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-negative/20 text-negative flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </div>
                  <span className="text-sm font-medium text-text-primary">{creditor.name}</span>
                </div>
                <span className={`font-semibold text-negative ${settings.privacyMode ? 'blur-amount' : ''}`}>
                  {formatCurrency(creditor.value, settings.currency)}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <BottomSheet
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Exportovat výpis"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary mb-4">Vyberte formát pro export vašich aktivních dluhů.</p>
          
          <button 
            onClick={handleExportPDF}
            className="w-full glass-button p-4 flex items-center gap-4 hover:bg-surface-border transition-colors text-left"
          >
            <div className="w-12 h-12 rounded-full bg-negative/20 text-negative flex items-center justify-center flex-shrink-0">
              <File size={24} />
            </div>
            <div>
              <h4 className="font-semibold text-text-primary">PDF Dokument</h4>
              <p className="text-xs text-text-secondary">Přehledná tabulka vhodná pro tisk</p>
            </div>
          </button>

          <button 
            onClick={handleExportTXT}
            className="w-full glass-button p-4 flex items-center gap-4 hover:bg-surface-border transition-colors text-left"
          >
            <div className="w-12 h-12 rounded-full bg-primary/20 text-primary flex items-center justify-center flex-shrink-0">
              <FileText size={24} />
            </div>
            <div>
              <h4 className="font-semibold text-text-primary">Textový soubor (TXT)</h4>
              <p className="text-xs text-text-secondary">Jednoduchý textový formát</p>
            </div>
          </button>

          <button 
            onClick={handleExportCSV}
            className="w-full glass-button p-4 flex items-center gap-4 hover:bg-surface-border transition-colors text-left"
          >
            <div className="w-12 h-12 rounded-full bg-positive/20 text-positive flex items-center justify-center flex-shrink-0">
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <h4 className="font-semibold text-text-primary">Tabulka (CSV)</h4>
              <p className="text-xs text-text-secondary">Pro Excel nebo Google Sheets</p>
            </div>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
