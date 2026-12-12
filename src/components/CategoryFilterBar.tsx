import React, { useState, useRef, useEffect } from 'react';
import { CATEGORIES, matchesProductCategoryFilter } from '../data/mockProducts';
import { Product } from '../types/shopping';
import { ChevronDown, Check, X, ListFilter } from 'lucide-react';

interface CategoryFilterBarProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  products: Product[];
  compact?: boolean;
}

export const CategoryFilterBar: React.FC<CategoryFilterBarProps> = ({
  selectedCategory,
  onSelectCategory,
  products,
  compact = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeCategoryObj =
    CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];

  const getCategoryCount = (categoryId: string): number => {
    if (categoryId === 'all') return products.length;
    return products.filter((p) => matchesProductCategoryFilter(p, categoryId)).length;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative inline-flex items-center gap-2 z-30">
      {/* Compact Menu-Style All Categories Selecting Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`inline-flex items-center justify-between gap-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50/60 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-700 shadow-sm transition active:scale-95 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-sm'
        }`}
      >
        <span className="flex items-center gap-2 font-black tracking-tight">
          <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <ListFilter className="w-3.5 h-3.5" />
          </span>
          <span>{activeCategoryObj.emoji}</span>
          <span>{activeCategoryObj.name}</span>
          <span className="text-xs" aria-hidden="true">
            ✅
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800 text-[10px] font-extrabold">
            {getCategoryCount(activeCategoryObj.id)}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-indigo-600' : ''
          }`}
        />
      </button>

      {/* Quick Reset Button when a specific category is active */}
      {selectedCategory !== 'all' && (
        <button
          type="button"
          onClick={() => {
            onSelectCategory('all');
            setIsOpen(false);
          }}
          className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 font-bold text-xs flex items-center gap-1 transition cursor-pointer shrink-0 shadow-2xs"
          title="Reset to All Categories"
        >
          <X className="w-3.5 h-3.5" />
          <span>All</span>
        </button>
      )}

      {/* Dropdown Categories Menu */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-2 w-72 sm:w-80 max-h-80 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 space-y-1 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <span>Select Category to Filter</span>
            <span>{products.length} Total</span>
          </div>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const count = getCategoryCount(cat.id);

            return (
              <button
                key={cat.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectCategory(cat.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-sm shrink-0">{cat.emoji}</span>
                  <span className="truncate">{cat.name}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                  {isSelected && (
                    <span className="flex items-center text-xs" aria-hidden="true">
                      ✅
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
