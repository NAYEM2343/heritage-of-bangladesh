import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  Landmark,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Shield,
  ShoppingBag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import './CommandQuickJump.css';

const QUICK_JUMP_ITEMS = [
  {
    id: 'explore',
    label: 'Explore Archive',
    path: '/explore',
    keywords: 'archive records heritage search filter categories',
    Icon: Compass,
  },
  {
    id: 'destinations',
    label: 'Destinations & Map',
    path: '/destinations',
    keywords: 'atlas map districts divisions travel tourism',
    Icon: MapPin,
  },
  {
    id: 'guides',
    label: 'Local Guides',
    path: '/guides',
    keywords: 'tours verified guide experts',
    Icon: Users,
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    path: '/marketplace',
    keywords: 'shop products crafts jamdani nakshi kantha sellers',
    Icon: ShoppingBag,
  },
  {
    id: 'community',
    label: 'Community',
    path: '/community',
    keywords: 'forum posts discussions comments members',
    Icon: MessageSquare,
  },
  {
    id: 'profile',
    label: 'Profile',
    path: '/profile',
    keywords: 'visited districts tracker account profile orders',
    Icon: UserCheck,
  },
];

const ADMIN_QUICK_JUMP_ITEMS = [
  {
    id: 'admin-overview',
    label: 'Admin Overview',
    path: '/admin',
    keywords: 'admin dashboard overview metrics',
    Icon: Shield,
  },
  {
    id: 'admin-heritage',
    label: 'Admin Heritage',
    path: '/admin/heritage',
    keywords: 'admin heritage records manage',
    Icon: Landmark,
  },
  {
    id: 'admin-destinations',
    label: 'Admin Destinations',
    path: '/admin/destinations',
    keywords: 'admin destinations atlas manage',
    Icon: MapPin,
  },
  {
    id: 'admin-products',
    label: 'Admin Products',
    path: '/admin/products',
    keywords: 'admin marketplace products moderate',
    Icon: Package,
  },
  {
    id: 'admin-orders',
    label: 'Admin Orders',
    path: '/admin/orders',
    keywords: 'admin orders fulfillment',
    Icon: ShoppingBag,
  },
  {
    id: 'admin-guides',
    label: 'Admin Guides',
    path: '/admin/guides',
    keywords: 'admin guides bookings review',
    Icon: Users,
  },
  {
    id: 'admin-users',
    label: 'Admin Users',
    path: '/admin/users',
    keywords: 'admin users roles suspend',
    Icon: UserCheck,
  },
];

const PANEL_EASE = [0.22, 1, 0.36, 1];

export default function CommandQuickJump({
  isOpen,
  onClose,
  returnFocusRef,
}) {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const optionRefs = useRef([]);
  const lastFocusedRef = useRef(null);
  const shouldRestoreFocusRef = useRef(true);
  const wasOpenRef = useRef(false);

  const trimmedQuery = query.trim();

  const availableItems = useMemo(
    () => (isAdmin ? [...QUICK_JUMP_ITEMS, ...ADMIN_QUICK_JUMP_ITEMS] : QUICK_JUMP_ITEMS),
    [isAdmin]
  );

  const options = useMemo(() => {
    const normalized = trimmedQuery.toLowerCase();
    const matched = normalized
      ? availableItems.filter((item) => {
          const haystack = `${item.label} ${item.path} ${item.keywords}`.toLowerCase();
          return haystack.includes(normalized);
        })
      : availableItems;

    if (!trimmedQuery) return matched;

    return [
      {
        id: 'search-archive',
        label: `Search “${trimmedQuery}”`,
        path: `/explore?q=${encodeURIComponent(trimmedQuery)}`,
        Icon: Search,
        isSearch: true,
      },
      ...matched,
    ];
  }, [trimmedQuery, availableItems]);

  const safeActiveIndex =
    options.length > 0 ? Math.min(activeIndex, options.length - 1) : 0;

  const executeOption = (option) => {
    if (!option) return;
    shouldRestoreFocusRef.current = false;
    onClose();
    navigate(option.path);
  };

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      shouldRestoreFocusRef.current = true;
      lastFocusedRef.current = returnFocusRef?.current || document.activeElement;
      setQuery('');
      setActiveIndex(0);

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const frameId = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });

      const handleGlobalKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
          return;
        }

        if (event.key === 'Tab' && dialogRef.current) {
          const focusables = Array.from(
            dialogRef.current.querySelectorAll(
              'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
            )
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      document.addEventListener('keydown', handleGlobalKeyDown);

      return () => {
        cancelAnimationFrame(frameId);
        document.body.style.overflow = previousOverflow;
        document.removeEventListener('keydown', handleGlobalKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      if (shouldRestoreFocusRef.current) {
        const target = returnFocusRef?.current || lastFocusedRef.current;
        if (target && typeof target.focus === 'function') {
          target.focus();
        }
      }
    }

    return undefined;
  }, [isOpen, onClose, returnFocusRef]);

  useEffect(() => {
    if (!isOpen) return;
    optionRefs.current[safeActiveIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, safeActiveIndex]);

  const handleInputKeyDown = (event) => {
    if (options.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      executeOption(options[safeActiveIndex]);
    }
  };

  const activeOption = options[safeActiveIndex];
  const backdropTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.16, ease: PANEL_EASE };
  const panelTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.2, ease: PANEL_EASE };

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="hb-cmd-overlay">
          <m.div
            className="hb-cmd-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={backdropTransition}
            onClick={onClose}
          />

          <m.div
            ref={dialogRef}
            className="hb-cmd-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation and search"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={panelTransition}
          >
            <div className="hb-cmd-input-row">
              <Search
                size={17}
                strokeWidth={1.8}
                className="hb-cmd-search-icon"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                className="hb-cmd-input"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search..."
                aria-label="Search"
                role="combobox"
                aria-expanded="true"
                aria-controls="hb-cmd-listbox"
                aria-autocomplete="list"
                aria-activedescendant={
                  activeOption ? `hb-cmd-opt-${activeOption.id}` : undefined
                }
                autoComplete="off"
                spellCheck="false"
              />
              <button
                type="button"
                className="hb-cmd-close-btn"
                onClick={onClose}
                aria-label="Close search"
              >
                <X size={15} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <div className="hb-cmd-body">
              <ul
                id="hb-cmd-listbox"
                className="hb-cmd-list"
                role="listbox"
                aria-label="Navigation destinations"
              >
                {options.map((option, index) => {
                  const Icon = option.Icon;
                  const isActive = index === safeActiveIndex;
                  const itemClasses = [
                    'hb-cmd-item',
                    option.isSearch ? 'hb-cmd-item--search' : '',
                    isActive ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <li key={option.id} role="presentation">
                      <button
                        ref={(el) => {
                          optionRefs.current[index] = el;
                        }}
                        id={`hb-cmd-opt-${option.id}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={isActive}
                        className={itemClasses}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => executeOption(option)}
                      >
                        <span className="hb-cmd-item__icon" aria-hidden="true">
                          <Icon size={15} strokeWidth={1.75} />
                        </span>
                        <span className="hb-cmd-item__label">{option.label}</span>
                        <span className="hb-cmd-item__arrow" aria-hidden="true">
                          <ArrowRight size={15} strokeWidth={1.75} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
