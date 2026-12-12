import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ListFilter, Check, X } from 'lucide-react';

interface DobDatePickerProps {
  value: string;
  onChange: (nextDob: string) => void;
  className?: string;
  darkVariant?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parseIsoDate(val: string): { year: number; month: number; day: number } | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 0 || month > 11 || day < 1 || day > 31) {
    return null;
  }
  return { year, month, day };
}

function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const maxDay = getDaysInMonth(year, monthIndex);
  const safeDay = Math.min(Math.max(1, day), maxDay);
  const yyyy = String(year).padStart(4, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(safeDay).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const DobDatePicker: React.FC<DobDatePickerProps> = ({
  value,
  onChange,
  className = '',
  darkVariant = false
}) => {
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const parsed = useMemo(() => parseIsoDate(value), [value]);

  const [isOpen, setIsOpen] = useState(false);
  const [isYearMenuOpen, setIsYearMenuOpen] = useState(false);
  const [yearSearch, setYearSearch] = useState('');

  // Active calendar view state (defaults to parsed value or 2000-01-01)
  const [viewYear, setViewYear] = useState<number>(() => parsed?.year ?? 2000);
  const [viewMonth, setViewMonth] = useState<number>(() => parsed?.month ?? 0);
  const [selectedDay, setSelectedDay] = useState<number>(() => parsed?.day ?? 1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeYearBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
      setSelectedDay(parsed.day);
    }
  }, [parsed]);

  // Close popover when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsYearMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  // Auto-scroll to the active year when Year Menu opens
  useEffect(() => {
    if (isOpen && isYearMenuOpen && activeYearBtnRef.current) {
      activeYearBtnRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [isOpen, isYearMenuOpen]);

  const yearsList = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear; y >= 1920; y--) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const filteredYears = useMemo(() => {
    const q = yearSearch.trim();
    if (!q) return yearsList;
    return yearsList.filter((y) => String(y).includes(q));
  }, [yearsList, yearSearch]);

  const commitDate = (nextYear: number, nextMonth: number, nextDay: number) => {
    const maxDay = getDaysInMonth(nextYear, nextMonth);
    const clampedDay = Math.min(Math.max(1, nextDay), maxDay);
    setViewYear(nextYear);
    setViewMonth(nextMonth);
    setSelectedDay(clampedDay);
    onChange(formatIsoDate(nextYear, nextMonth, clampedDay));
  };

  const handlePrevMonth = () => {
    let nextMonth = viewMonth - 1;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear = Math.max(1920, viewYear - 1);
    }
    commitDate(nextYear, nextMonth, selectedDay);
  };

  const handleNextMonth = () => {
    let nextMonth = viewMonth + 1;
    let nextYear = viewYear;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear = Math.min(currentYear, viewYear + 1);
    }
    commitDate(nextYear, nextMonth, selectedDay);
  };

  const handleSelectYear = (year: number) => {
    commitDate(year, viewMonth, selectedDay);
    setIsYearMenuOpen(false);
    setYearSearch('');
  };

  const handleSelectDay = (day: number) => {
    commitDate(viewYear, viewMonth, day);
    setIsOpen(false);
    setIsYearMenuOpen(false);
  };

  const daysInCurrentMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const displayLabel = parsed
    ? `${String(parsed.day).padStart(2, '0')} ${SHORT_MONTH_NAMES[parsed.month]} ${parsed.year}`
    : 'Select DOB (Year 🔘 & < > Month)';

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Main Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setIsYearMenuOpen(false);
        }}
        className={
          className ||
          `w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
            darkVariant
              ? 'bg-slate-900 border-slate-700 text-white hover:border-indigo-500'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-indigo-500'
          } text-xs font-semibold`
        }
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className={`truncate ${parsed ? '' : 'text-slate-400 dark:text-slate-500 font-normal'}`}>
            {displayLabel}
          </span>
        </div>
        <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 text-[10px] font-black shrink-0">
          {parsed ? parsed.year : 'Year 🔘'}
        </span>
      </button>

      {/* Interactive DOB Picker Popover with =_ Year Menu 🔘 and < > Month Buttons */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-[95] w-72 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-500/70 shadow-2xl shadow-indigo-950/40 p-3 text-slate-900 dark:text-white animate-in fade-in zoom-in-95 duration-150">
          {/* Top Bar: =_ Year Menu 🔘 Button + Quick Year Dropdown + Close */}
          <div className="flex items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsYearMenuOpen((prev) => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-black text-xs transition cursor-pointer border ${
                isYearMenuOpen
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700 hover:bg-indigo-100'
              }`}
              title="Open Year Selection Menu"
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>=_ Year: {viewYear} 🔘</span>
            </button>

            {/* Direct Native Year Dropdown for 1-Tap Selection */}
            <select
              value={viewYear}
              onChange={(e) => handleSelectYear(Number(e.target.value))}
              aria-label="Select Birth Year"
              className="px-2 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-black text-slate-900 dark:text-white cursor-pointer outline-none focus:border-indigo-500"
            >
              {yearsList.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setIsYearMenuOpen(false);
              }}
              className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
              title="Close DOB Picker"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* =_ YEAR SELECTION MENU 🔘 (When Year Menu is toggled open) */}
          {isYearMenuOpen ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  =_ Select Birth Year Menu 🔘
                </span>
                <input
                  type="text"
                  value={yearSearch}
                  onChange={(e) => setYearSearch(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Type year (e.g. 1998)"
                  className="w-32 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-bold outline-none focus:border-indigo-500"
                />
              </div>

              <div className="max-h-52 overflow-y-auto grid grid-cols-3 gap-1.5 pr-1 py-1">
                {filteredYears.map((yr) => {
                  const isSelectedYear = yr === viewYear;
                  return (
                    <button
                      key={yr}
                      ref={isSelectedYear ? activeYearBtnRef : null}
                      type="button"
                      onClick={() => handleSelectYear(yr)}
                      className={`px-2 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition cursor-pointer border ${
                        isSelectedYear
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className="text-[10px]">{isSelectedYear ? '🔘' : '⚪'}</span>
                      <span>{yr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* MONTH BAR WITH < > PREVIOUS / NEXT BUTTONS */}
              <div className="flex items-center justify-between gap-1.5 mb-2.5 bg-slate-50 dark:bg-slate-800/70 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-indigo-600 hover:text-white border border-slate-200 dark:border-slate-700 font-black text-xs flex items-center gap-0.5 transition cursor-pointer shadow-2xs"
                  title="Previous Month (<)"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>&lt;</span>
                </button>

                <select
                  value={viewMonth}
                  onChange={(e) => commitDate(viewYear, Number(e.target.value), selectedDay)}
                  aria-label="Select Birth Month"
                  className="flex-1 text-center px-2 py-1 rounded-lg bg-transparent font-black text-xs text-slate-900 dark:text-white cursor-pointer outline-none"
                >
                  {MONTH_NAMES.map((mName, idx) => (
                    <option key={mName} value={idx} className="bg-white dark:bg-slate-900">
                      {mName} {viewYear}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-indigo-600 hover:text-white border border-slate-200 dark:border-slate-700 font-black text-xs flex items-center gap-0.5 transition cursor-pointer shadow-2xs"
                  title="Next Month (>)"
                >
                  <span>&gt;</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 py-0.5"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Calendar Day Grid */}
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-8" />
                ))}
                {Array.from({ length: daysInCurrentMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const isSelected =
                    parsed &&
                    parsed.year === viewYear &&
                    parsed.month === viewMonth &&
                    parsed.day === dayNum;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => handleSelectDay(dayNum)}
                      className={`h-8 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-400/50'
                          : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-600 hover:text-white text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Footer: Selected DOB Preview + Clear / Done */}
          <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {parsed ? (
                <span>
                  DOB: <strong className="text-indigo-600 dark:text-indigo-400">{value}</strong>
                </span>
              ) : (
                <span>Pick Year 🔘, Month &lt;&gt; &amp; Day</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setIsOpen(false);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-slate-600 dark:text-slate-300 hover:text-rose-600 text-[10px] font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!value) {
                    commitDate(viewYear, viewMonth, selectedDay);
                  }
                  setIsOpen(false);
                  setIsYearMenuOpen(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Check className="w-3 h-3" />
                <span>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
