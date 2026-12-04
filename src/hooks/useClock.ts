"use client";

import { useSyncExternalStore } from "react";
import { formatClockTime, formatLongDate } from "@/lib/dates";

export interface ClockSnapshot {
  timeText: string;
  dateText: string;
}

let currentSnapshot: ClockSnapshot | null = null;
const listeners = new Set<() => void>();
let timerId: ReturnType<typeof setInterval> | null = null;

function computeSnapshot(): ClockSnapshot {
  const now = new Date();
  return {
    timeText: formatClockTime(now),
    dateText: formatLongDate(now),
  };
}

function notifyListeners(): void {
  const next = computeSnapshot();
  if (
    currentSnapshot &&
    currentSnapshot.timeText === next.timeText &&
    currentSnapshot.dateText === next.dateText
  ) {
    return;
  }
  currentSnapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (currentSnapshot === null && typeof window !== "undefined") {
    currentSnapshot = computeSnapshot();
  }
  if (timerId === null && typeof window !== "undefined") {
    timerId = setInterval(notifyListeners, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  };
}

function getClientSnapshot(): ClockSnapshot | null {
  if (currentSnapshot === null && typeof window !== "undefined") {
    currentSnapshot = computeSnapshot();
  }
  return currentSnapshot;
}

function getServerSnapshot(): ClockSnapshot | null {
  return null;
}

export function useClock(): ClockSnapshot | null {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
