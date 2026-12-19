'use client';

import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number | null;
  decimals?: number;
  suffix?: string;
  fallback?: string;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  fallback = '-',
  durationMs = 500,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number | null>(value);
  const prevRef = useRef<number | null>(value);

  useEffect(() => {
    if (value === null || Number.isNaN(value)) {
      prevRef.current = null;
      const frame = requestAnimationFrame(() => setDisplay(null));
      return () => cancelAnimationFrame(frame);
    }

    const from = prevRef.current ?? value;
    prevRef.current = value;

    if (from === value) {
      const frame = requestAnimationFrame(() => setDisplay(value));
      return () => cancelAnimationFrame(frame);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (value - from) * eased;
      setDisplay(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  if (display === null || Number.isNaN(display)) {
    return <span className={className}>{fallback}</span>;
  }

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace(/\.?0+$/, '')
      : String(Math.round(display));

  return (
    <span className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
}

