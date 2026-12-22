import { useEffect, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'hb-theme';
const THEME_EVENT = 'hb-theme-change';

function readTheme() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(nextTheme) {
  document.documentElement.dataset.theme = nextTheme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', nextTheme === 'dark' ? '#071410' : '#14332a');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    return;
  }
}

export default function ThemeToggle({ variant = 'icon', className = '' }) {
  const [theme, setTheme] = useState(readTheme);
  const prefersReducedMotion = useReducedMotion();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    const handleStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        const stored = event.newValue === 'dark' ? 'dark' : 'light';
        document.documentElement.dataset.theme = stored;
        sync();
      }
    };

    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleToggle = () => {
    applyTheme(nextTheme);
    setTheme(nextTheme);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: nextTheme }));
  };

  const label =
    nextTheme === 'dark' ? 'Switch to dark theme' : 'Switch to light theme';
  const classes = [
    'hb-theme-toggle',
    variant === 'pill' ? 'hb-theme-toggle--pill' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={handleToggle}
      aria-label={label}
      aria-pressed={theme === 'dark'}
      title={label}
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={nextTheme}
          className="hb-theme-toggle__icon"
          aria-hidden="true"
          initial={
            prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: -30, scale: 0.8 }
          }
          animate={
            prefersReducedMotion ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }
          }
          exit={
            prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotate: 30, scale: 0.8 }
          }
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
        >
          {nextTheme === 'light' ? (
            <Sun size={16} strokeWidth={1.75} />
          ) : (
            <Moon size={16} strokeWidth={1.75} />
          )}
        </m.span>
      </AnimatePresence>
      {variant === 'pill' ? (
        <span>{nextTheme === 'light' ? 'Light Mode' : 'Dark Mode'}</span>
      ) : null}
    </button>
  );
}
