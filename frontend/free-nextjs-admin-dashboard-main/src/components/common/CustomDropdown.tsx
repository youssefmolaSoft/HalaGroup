"use client";

import { normalizeSearchText } from "@/lib/utils/search";

import React, {
  useState,
  useRef,
  useEffect,
  useId,
  useCallback,
  useMemo,
} from "react";

export interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface CustomDropdownProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  emptyMessage?: string;
  dir?: "rtl" | "ltr";
  className?: string;
  id?: string;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  isLoading = false,
  emptyMessage = "لا توجد خيارات",
  dir = "rtl",
  className = "",
  id: customId,
}) => {
  const autoId = useId();
  const dropdownId = customId || autoId;
  const listboxId = `${dropdownId}-listbox`;
  const labelId = `${dropdownId}-label`;

  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchQueryRef = useRef<string>("");

  // Find currently selected option
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  // Sync activeIndex with selected option when opening
  useEffect(() => {
    if (isOpen) {
      const idx = options.findIndex((opt) => opt.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, options, value]);

  // Determine auto-flip placement (top or bottom) on open
  const updatePlacement = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const requiredSpace = 260; // Approximate max-height of panel + padding
    if (spaceBelow < requiredSpace && rect.top > requiredSpace) {
      setPlacement("top");
    } else {
      setPlacement("bottom");
    }
  }, []);

  const openDropdown = useCallback(() => {
    if (disabled || isLoading) return;
    updatePlacement();
    setIsOpen(true);
  }, [disabled, isLoading, updatePlacement]);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus();
  }, []);

  const selectOption = useCallback(
    (optValue: string) => {
      onChange(optValue);
      setIsOpen(false);
      triggerRef.current?.focus();
    },
    [onChange]
  );

  // Click Outside Listener
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Scroll active item into view
  useEffect(() => {
    if (isOpen && listboxRef.current && activeIndex >= 0) {
      const activeElement = listboxRef.current.children[activeIndex] as HTMLElement;
      if (activeElement) {
        activeElement.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }, [isOpen, activeIndex]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
    if (disabled || isLoading) return;

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        if (!isOpen) {
          openDropdown();
        } else {
          setActiveIndex((prev) => {
            for (let step = 1; step <= options.length; step++) {
              const candidate = (prev + step) % options.length;
              if (!options[candidate]?.disabled) return candidate;
            }
            return prev;
          });
        }
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        if (!isOpen) {
          openDropdown();
        } else {
          setActiveIndex((prev) => {
            for (let step = 1; step <= options.length; step++) {
              const candidate = (prev - step + options.length) % options.length;
              if (!options[candidate]?.disabled) return candidate;
            }
            return prev;
          });
        }
        break;
      }
      case "Home": {
        if (isOpen) {
          e.preventDefault();
          const firstEnabled = options.findIndex((o) => !o.disabled);
          if (firstEnabled >= 0) setActiveIndex(firstEnabled);
        }
        break;
      }
      case "End": {
        if (isOpen) {
          e.preventDefault();
          for (let i = options.length - 1; i >= 0; i--) {
            if (!options[i]?.disabled) {
              setActiveIndex(i);
              break;
            }
          }
        }
        break;
      }
      case "Enter":
      case " ": {
        e.preventDefault();
        if (isOpen) {
          if (
            activeIndex >= 0 &&
            activeIndex < options.length &&
            !options[activeIndex]?.disabled
          ) {
            selectOption(options[activeIndex].value);
          }
        } else {
          openDropdown();
        }
        break;
      }
      case "Escape": {
        if (isOpen) {
          e.preventDefault();
          e.stopPropagation();
          closeDropdown();
        }
        break;
      }
      case "Tab": {
        if (isOpen) {
          setIsOpen(false);
        }
        break;
      }
      default: {
        // Type-ahead search for single characters
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (!isOpen) openDropdown();
          if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
          searchQueryRef.current += e.key;
          searchTimeoutRef.current = setTimeout(() => {
            searchQueryRef.current = "";
          }, 500);

          const prefix = normalizeSearchText(searchQueryRef.current);
          const matchingIndex = options.findIndex((opt) =>
            prefix && !opt.disabled && normalizeSearchText(opt.label).startsWith(prefix)
          );
          if (matchingIndex !== -1) {
            setActiveIndex(matchingIndex);
          }
        }
        break;
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      dir={dir}
    >
      {/* TRIGGER BUTTON */}
      <button
        ref={triggerRef}
        type="button"
        id={dropdownId}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={`${labelId} ${dropdownId}`}
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openDropdown())}
        onKeyDown={handleKeyDown}
        className={`w-full px-3 py-2 bg-gray-50 hover:bg-gray-100/90 dark:bg-[#1a1b1e] dark:hover:bg-[#202226] rounded-xl flex items-center justify-between gap-2 border border-gray-100 dark:border-gray-800/80 transition-all text-start cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:border-brand-500 ${
          isOpen ? "ring-2 ring-brand-500/20 border-brand-500/60 dark:border-brand-500/60" : ""
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <div className="flex flex-col min-w-0 flex-1">
          {/* Label */}
          <span
            id={labelId}
            className="text-[10px] text-gray-400 font-medium leading-tight truncate select-none"
          >
            {label}
          </span>
          {/* Selected Value */}
          <span className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate mt-0.5 leading-snug">
            {isLoading ? (
              <span className="text-gray-400 inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></span>
                <span>جاري التحميل...</span>
              </span>
            ) : selectedOption ? (
              selectedOption.label
            ) : (
              placeholder || label
            )}
          </span>
        </div>

        {/* Rotating Chevron Icon */}
        <div className="shrink-0 text-gray-400 dark:text-gray-500 transition-transform duration-200">
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-brand-500" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {/* DROPDOWN PANEL */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-50 min-w-[200px] bg-white dark:bg-[#18191c] rounded-xl border border-gray-200/90 dark:border-gray-800 shadow-2xl shadow-gray-300/40 dark:shadow-black/70 overflow-hidden transition-all duration-150 animate-in fade-in-50 zoom-in-95 ${
            placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          <ul
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={labelId}
            aria-activedescendant={
              activeIndex >= 0 ? `${dropdownId}-opt-${activeIndex}` : undefined
            }
            onKeyDown={handleKeyDown}
            className="max-h-60 overflow-y-auto py-1.5 focus:outline-none scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700"
          >
            {isLoading ? (
              <li className="px-4 py-3 text-xs text-gray-400 text-center flex items-center justify-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></span>
                <span>جاري التحميل...</span>
              </li>
            ) : options.length === 0 ? (
              <li className="px-4 py-3 text-xs text-gray-400 text-center select-none">
                {emptyMessage}
              </li>
            ) : (
              options.map((option, index) => {
                const isSelected = option.value === value;
                const isActive = index === activeIndex;

                return (
                  <li
                    key={option.value || `empty-${index}`}
                    id={`${dropdownId}-opt-${index}`}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onClick={() => !option.disabled && selectOption(option.value)}
                    onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                    className={`px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 transition-colors select-none ${
                      option.disabled
                        ? "opacity-40 cursor-not-allowed text-gray-400 dark:text-gray-600"
                        : isSelected
                        ? "bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 font-bold cursor-pointer"
                        : isActive
                        ? "bg-gray-100 dark:bg-[#22242a] text-gray-900 dark:text-gray-100 cursor-pointer"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1f2126] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {option.icon && <span className="shrink-0">{option.icon}</span>}
                      <span className="truncate">{option.label}</span>
                    </div>

                    {isSelected && (
                      <svg
                        className="w-3.5 h-3.5 text-brand-500 shrink-0"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
