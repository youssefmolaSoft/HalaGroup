"use client";

import React, { useEffect, useRef, useState } from "react";
import { PublicHomeStatsSectionDto } from "@/lib/api/homeSections";

interface HomeStatsSectionProps {
  data: PublicHomeStatsSectionDto | null;
}

function AnimatedStatValue({
  target,
  suffix,
  shouldAnimate,
}: {
  target: number;
  suffix?: string | null;
  shouldAnimate: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!shouldAnimate || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || target <= 0) {
      setDisplayValue(target);
      return;
    }

    const durationMs = 1400;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldAnimate, target]);

  const formatted = new Intl.NumberFormat("en-US").format(displayValue);

  return (
    <div
      className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white tabular-nums"
      dir="ltr"
    >
      {formatted}
      {suffix || ""}
    </div>
  );
}

export const HomeStatsSection: React.FC<HomeStatsSectionProps> = ({ data }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  if (!data || !data.isVisible || !data.items || data.items.length === 0) {
    return null;
  }

  const colCount = Math.min(4, Math.max(1, data.items.length));
  const mdColsClass =
    colCount === 1
      ? "md:grid-cols-1"
      : colCount === 2
      ? "md:grid-cols-2"
      : colCount === 3
      ? "md:grid-cols-3"
      : "md:grid-cols-4";

  return (
    <section
      ref={sectionRef}
      data-testid="home-stats-section"
      className="border-y border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-[#101113]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div
          className={`grid grid-cols-2 ${mdColsClass} gap-6 text-center divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-gray-200 dark:divide-gray-800`}
        >
          {data.items.map((item) => (
            <div key={item.id} className="pt-4 md:pt-0">
              <AnimatedStatValue
                target={item.value}
                suffix={item.suffix}
                shouldAnimate={inView}
              />
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
