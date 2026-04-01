import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useDrag } from '@use-gesture/react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title: string;
}

export function BottomSheet({ isOpen, onClose, children, title }: BottomSheetProps) {
  const [isDragging, setIsDragging] = useState(false);

  const bind = useDrag(({ down, movement: [, my], velocity: [, vy], cancel }) => {
    setIsDragging(down);
    if (my > 100 || (vy > 0.5 && my > 20)) {
      cancel();
      onClose();
    }
  }, { axis: 'y', filterTaps: true, rubberband: true });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div
            {...bind()}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 glass-card rounded-t-[32px] rounded-b-none z-[101] max-h-[90vh] flex flex-col"
            style={{ touchAction: 'none' }}
          >
            <div className="w-full flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing">
              <div className="w-12 h-1.5 bg-surface-border rounded-full" />
            </div>
            
            <div className="px-6 pb-4 flex items-center justify-between border-b border-surface-border/50">
              <h2 className="text-xl font-bold text-text-primary">{title}</h2>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-surface-border flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto hide-scrollbar" style={{ touchAction: 'pan-y' }}>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
