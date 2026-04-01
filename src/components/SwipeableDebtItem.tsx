import React, { useRef } from 'react';
import { motion, useAnimation, PanInfo, useMotionValue, useTransform } from 'motion/react';
import { CheckCircle2, Trash2 } from 'lucide-react';

interface SwipeableDebtItemProps {
  children: React.ReactNode;
  onMarkPaid: () => void;
  onDelete: () => void;
  key?: React.Key;
}

export function SwipeableDebtItem({ children, onMarkPaid, onDelete }: SwipeableDebtItemProps) {
  const x = useMotionValue(0);
  const controls = useAnimation();
  const containerRef = useRef<HTMLDivElement>(null);

  // Visual feedback based on drag distance
  const bgOpacityRight = useTransform(x, [0, 100], [0, 1]);
  const bgOpacityLeft = useTransform(x, [0, -100], [0, 1]);
  const iconScaleRight = useTransform(x, [0, 100], [0.5, 1]);
  const iconScaleLeft = useTransform(x, [0, -100], [0.5, 1]);

  const handleDragEnd = async (event: any, info: PanInfo) => {
    const threshold = 100;
    if (info.offset.x > threshold) {
      // Swiped right (Mark Paid)
      await controls.start({ x: window.innerWidth, transition: { duration: 0.2 } });
      onMarkPaid();
    } else if (info.offset.x < -threshold) {
      // Swiped left (Delete)
      await controls.start({ x: -window.innerWidth, transition: { duration: 0.2 } });
      onDelete();
    } else {
      // Reset
      controls.start({ x: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } });
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="relative overflow-hidden rounded-[28px] mb-3 bg-surface-border/20" 
      ref={containerRef}
    >
      {/* Background Actions */}
      <div className="absolute inset-0 flex justify-between items-center px-6">
        <motion.div 
          className="flex items-center gap-2 text-positive"
          style={{ opacity: bgOpacityRight, scale: iconScaleRight }}
        >
          <CheckCircle2 size={24} />
          <span className="font-semibold">Zaplatit</span>
        </motion.div>
        
        <motion.div 
          className="flex items-center gap-2 text-negative"
          style={{ opacity: bgOpacityLeft, scale: iconScaleLeft }}
        >
          <span className="font-semibold">Smazat</span>
          <Trash2 size={24} />
        </motion.div>
      </div>

      {/* Foreground Content */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.8}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{ x, touchAction: 'pan-y' }}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
