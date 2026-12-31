/**
 * Every page has its own address after the `#`, such as `#/attendance/1/A`, so
 * the phone's Back button moves between pages. The server never sees that part.
 */
import { useSyncExternalStore } from 'react';

/** Returns false to stay on the page, for one with unsaved edits. */
let mayLeave: () => boolean = () => true;
const listeners = new Set<() => void>();

const read = () => window.location.hash.replace(/^#\/?/, '');
/** How many pages back are still inside the app. */
const depth = (): number => window.history.state?.depth ?? 0;
const url = (path: string) => `${window.location.pathname}${path ? `#/${path}` : ''}`;

let shown = typeof window === 'undefined' ? '' : read();
let shownDepth = typeof window === 'undefined' ? 0 : depth();
/** Set while putting back a page the user chose not to leave. */
let restoring = false;

function show() {
  shown = read();
  shownDepth = depth();
  listeners.forEach((listener) => listener());
  window.scrollTo({ top: 0 });
}

if (typeof window !== 'undefined') {
  // The phone's Back and Forward buttons.
  window.addEventListener('popstate', () => {
    if (restoring) {
      restoring = false;
      return;
    }
    if (read() === shown) return;
    if (!mayLeave()) {
      restoring = true;
      window.history.go(shownDepth - depth());
      return;
    }
    show();
  });
}

export function setLeaveGuard(guard: (() => boolean) | null) {
  mayLeave = guard ?? (() => true);
}

export function go(path: string, { replace = false } = {}) {
  if (path === read()) return;
  if (!mayLeave()) return;
  if (replace) window.history.replaceState({ depth: depth() }, '', url(path));
  else window.history.pushState({ depth: depth() + 1 }, '', url(path));
  show();
}

/** To the page before; on a page opened directly, to the one above it. */
export function back() {
  if (depth() > 0) window.history.back();
  else go(read().split('/').slice(0, -1).join('/'), { replace: true });
}

/** For sign-in and sign-out, where an unsaved-edits question makes no sense. */
export function reset(path = '') {
  mayLeave = () => true;
  window.history.replaceState({ depth: 0 }, '', url(path));
  show();
}

export function useRoute(): string {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => shown
  );
}
