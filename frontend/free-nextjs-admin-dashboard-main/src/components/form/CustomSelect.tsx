"use client";

import React, { useState, useRef, useEffect, useId, useCallback } from "react";
import { matchesSearch, searchTokens } from "@/lib/utils/search";

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  options: CustomSelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  multiple?: boolean;
  selectedValues?: string[];
  onMultiChange?: (values: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  ariaLabel?: string;
  direction?: "down" | "up";
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value = "",
  onChange,
  multiple = false,
  selectedValues = [],
  onMultiChange,
  placeholder = "Select an option",
  disabled = false,
  className = "",
  searchable = false,
  searchPlaceholder = "Search...",
  emptyText = "—",
  ariaLabel,
  direction = "down",
}) => {
  const autoId = useId();
  const listboxId = `${autoId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedOption = !multiple
    ? options.find((opt) => opt.value === value)
    : undefined;

  const selectedSet = new Set(selectedValues);
  const selectedOptions = multiple
    ? options.filter((opt) => selectedSet.has(opt.value))
    : [];

  const tokens = searchable ? searchTokens(searchTerm) : [];
  const filteredOptions =
    searchable && searchTerm.trim()
      ? options.filter((opt) => matchesSearch(tokens, opt.label, opt.description))
      : options;

  const isOptionSelected = useCallback(
    (optValue: string) =>
      multiple ? selectedSet.has(optValue) : optValue === value,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [multiple, value, selectedValues]
  );

  const isOptionBlocked = useCallback(
    (opt: CustomSelectOption) => Boolean(opt.disabled && !isOptionSelected(opt.value)),
    [isOptionSelected]
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const initialIdx = filteredOptions.findIndex(
        (opt) => isOptionSelected(opt.value) || !isOptionBlocked(opt)
      );
      setActiveIndex(initialIdx >= 0 ? initialIdx : 0);
      if (searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    } else {
      setSearchTerm("");
      setActiveIndex(-1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, searchable]);

  // Keep active option scrolled into view on keyboard navigation
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !listRef.current) return;
    const itemEl = listRef.current.children[activeIndex] as HTMLElement | undefined;
    itemEl?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  const handleSelect = useCallback(
    (option: CustomSelectOption) => {
      if (isOptionBlocked(option)) return;

      if (multiple) {
        const next = selectedSet.has(option.value)
          ? selectedValues.filter((v) => v !== option.value)
          : [...selectedValues, option.value];
        onMultiChange?.(next);
      } else {
        onChange?.(option.value);
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [multiple, selectedValues, onMultiChange, onChange, isOptionBlocked]
  );

  const removeChip = (e: React.MouseEvent, optValue: string) => {
    e.stopPropagation();
    if (disabled) return;
    onMultiChange?.(selectedValues.filter((v) => v !== optValue));
  };

  const moveFocus = (delta: number) => {
    if (filteredOptions.length === 0) return;
    let next = activeIndex;
    for (let step = 0; step < filteredOptions.length; step++) {
      next = (next + delta + filteredOptions.length) % filteredOptions.length;
      if (!isOptionBlocked(filteredOptions[next])) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    const targetIsSearch = e.target === searchInputRef.current;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveFocus(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        moveFocus(-1);
        break;
      case "Home":
        e.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        e.preventDefault();
        setActiveIndex(Math.max(0, filteredOptions.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
          handleSelect(filteredOptions[activeIndex]);
        }
        break;
      case " ":
        if (!targetIsSearch) {
          e.preventDefault();
          if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
            handleSelect(filteredOptions[activeIndex]);
          }
        }
        break;
      case "Escape":
      case "Tab":
        setIsOpen(false);
        if (e.key === "Escape") {
          e.preventDefault();
          triggerRef.current?.focus();
        }
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={`relative w-full ${className}`}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between w-full min-h-[42px] px-3.5 py-2 rounded-xl border text-sm text-start transition-all duration-150 cursor-pointer ${
          disabled
            ? "bg-gray-100 dark:bg-gray-800 cursor-not-allowed opacity-60 border-gray-200 dark:border-gray-700"
            : isOpen
            ? "border-brand-500 ring-2 ring-brand-500/20 bg-white dark:bg-gray-800"
            : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-brand-400 dark:hover:border-brand-500/50"
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {multiple ? (
            selectedOptions.length > 0 ? (
              selectedOptions.map((opt) => (
                <span
                  key={opt.value}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold border ${
                    opt.disabled
                      ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60"
                      : "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-800/60"
                  }`}
                >
                  <span className="truncate max-w-[160px]">{opt.label}</span>
                  {opt.badge && (
                    <span className="text-[10px] px-1 py-0.2 rounded bg-amber-200/70 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200">
                      {opt.badge}
                    </span>
                  )}
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Remove ${opt.label}`}
                    onClick={(e) => removeChip(e, opt.value)}
                    className="ms-0.5 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer px-0.5"
                  >
                    ×
                  </span>
                </span>
              ))
            ) : (
              <span className="text-gray-400 dark:text-gray-500 truncate">
                {placeholder}
              </span>
            )
          ) : (
            <span
              className={`truncate ${
                selectedOption
                  ? "text-gray-900 dark:text-white font-medium"
                  : "text-gray-400 dark:text-gray-500"
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          )}
        </div>

        <svg
          className={`w-4 h-4 shrink-0 ms-2 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-brand-500" : ""
          }`}
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          className={`absolute z-50 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl overflow-hidden ${
            direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {searchable && (
            <div className="p-2 border-b border-gray-100 dark:border-gray-700">
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder={searchPlaceholder}
                className="w-full px-3 py-2 text-sm sm:text-[15px] rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:border-brand-400"
              />
            </div>
          )}

          <ul
            ref={listRef}
            className="max-h-60 overflow-y-auto py-1.5 divide-y divide-gray-50 dark:divide-gray-700/40"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-4 py-3 text-sm text-center text-gray-400">
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = isOptionSelected(option.value);
                const isBlocked = isOptionBlocked(option);
                const isHighlighted = idx === activeIndex;

                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      disabled={isBlocked}
                      aria-selected={isSelected}
                      onMouseEnter={() => !isBlocked && setActiveIndex(idx)}
                      onClick={() => handleSelect(option)}
                      className={`flex items-center justify-between w-full px-3.5 py-2.5 text-sm sm:text-[15px] text-start transition-colors ${
                        isBlocked
                          ? "opacity-50 cursor-not-allowed text-gray-400"
                          : isSelected
                          ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 font-semibold"
                          : isHighlighted
                          ? "bg-gray-100 dark:bg-gray-700/80 text-gray-900 dark:text-white"
                          : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/60"
                      }`}
                    >
                      <div className="flex flex-col min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{option.label}</span>
                          {option.badge && (
                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold">
                              {option.badge}
                            </span>
                          )}
                        </div>
                        {option.description && (
                          <span className="text-xs text-gray-400 dark:text-gray-400 truncate mt-0.5">
                            {option.description}
                          </span>
                        )}
                      </div>

                      {multiple ? (
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ms-2 ${
                            isSelected
                              ? "bg-brand-600 border-brand-600 text-white"
                              : "border-gray-300 dark:border-gray-600"
                          }`}
                        >
                          {isSelected && (
                            <svg className="w-3 h-3" viewBox="0 0 20 20" fill="none">
                              <path
                                d="M16.6667 5L7.50004 14.1667L3.33337 10"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                      ) : (
                        isSelected && (
                          <svg
                            className="w-4 h-4 shrink-0 ms-2 text-brand-600 dark:text-brand-400"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M16.6667 5L7.50004 14.1667L3.33337 10"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )
                      )}
                    </button>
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

export default CustomSelect;
