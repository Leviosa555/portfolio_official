import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  applyThemeToDom,
  getStoredTheme,
  subscribeThemeChange,
  triggerLiquidThemeTransition,
  type ThemeMode,
} from '../../lib/liquidThemeTransition';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(() => getStoredTheme() === 'dark');
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const initial = getStoredTheme();
    setDark(initial === 'dark');
    applyThemeToDom(initial);
    return subscribeThemeChange((nextTheme) => setDark(nextTheme === 'dark'));
  }, []);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: ThemeMode = dark ? 'light' : 'dark';
    triggerLiquidThemeTransition(next, {
      event: e,
      originElement: buttonRef.current,
      onCommitState: (nextTheme) => setDark(nextTheme === 'dark'),
    });
  };

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.92 }}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`flex size-8 items-center justify-center rounded-full border border-border bg-card/90 text-foreground backdrop-blur ${className}`}
    >
      <motion.span
        key={dark ? 'moon' : 'sun'}
        initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="flex items-center justify-center"
      >
        {dark ? <Moon className="size-4" /> : <Sun className="size-4" />}
      </motion.span>
    </motion.button>
  );
}
