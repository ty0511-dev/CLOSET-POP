"use client";
import { useSyncExternalStore } from "react";

// 간격별 공유 시계. 서버 렌더링·하이드레이션 중에는 0을 돌려준다.
interface Clock {
  subscribe: (l: () => void) => () => void;
  get: () => number;
}

const clocks = new Map<number, Clock>();

function createClock(interval: number): Clock {
  let value = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  const listeners = new Set<() => void>();
  return {
    subscribe(l) {
      listeners.add(l);
      timer ??= setInterval(() => {
        value = Date.now();
        listeners.forEach((fn) => fn());
      }, interval);
      return () => {
        listeners.delete(l);
        if (!listeners.size && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    get: () => (value ||= Date.now()),
  };
}

const serverSnapshot = () => 0;

export function useClock(interval: number): number {
  let c = clocks.get(interval);
  if (!c) {
    c = createClock(interval);
    clocks.set(interval, c);
  }
  return useSyncExternalStore(c.subscribe, c.get, serverSnapshot);
}
