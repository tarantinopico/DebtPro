import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Users, History, BarChart3, Settings } from 'lucide-react';
import { useDrag } from '@use-gesture/react';

const TABS = [
  { id: 'dashboard', label: 'Nástěnka', icon: Home },
  { id: 'people', label: 'Lidé', icon: Users },
  { id: 'history', label: 'Historie', icon: History },
  { id: 'stats', label: 'Statistiky', icon: BarChart3 },
  { id: 'settings', label: 'Nastavení', icon: Settings },
];

export function Layout({ children, activeTab, setActiveTab }: { children: React.ReactNode, activeTab: string, setActiveTab: (t: string) => void }) {
  const activeIndex = TABS.findIndex(t => t.id === activeTab);

  const bind = useDrag(({ swipe: [swipeX], direction: [dirX], distance: [distX], cancel }) => {
    if (distX > 50 && swipeX !== 0) {
      if (swipeX === -1 && activeIndex < TABS.length - 1) {
        setActiveTab(TABS[activeIndex + 1].id);
        cancel();
      } else if (swipeX === 1 && activeIndex > 0) {
        setActiveTab(TABS[activeIndex - 1].id);
        cancel();
      }
    }
  }, { axis: 'x' });

  return (
    <div className="flex flex-col h-screen bg-background text-text-primary overflow-hidden relative" {...bind()}>
      <main className="flex-1 overflow-y-auto hide-scrollbar pb-24 relative">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 glass-card rounded-b-none rounded-t-[28px] border-b-0 pb-safe pt-2 px-4 z-50">
        <div className="flex justify-around items-center h-16">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center justify-center w-16 h-full relative"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-primary/20 rounded-2xl"
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon
                  size={24}
                  className={`relative z-10 transition-colors duration-300 ${
                    isActive ? 'text-primary' : 'text-text-secondary'
                  }`}
                />
                <span className={`text-[10px] mt-1 relative z-10 font-medium transition-colors duration-300 ${
                  isActive ? 'text-primary' : 'text-text-secondary'
                }`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
