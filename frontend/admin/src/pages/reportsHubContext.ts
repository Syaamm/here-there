import { createContext } from 'react';

/**
 * What the Reports and Appeals tabs share (see ReportsHub): the words in the search bar, and the place in the filter row where
 * each tab puts its own filters. The search bar and the row stay on screen when the tab changes; only what is under them is swapped.
 */
export const HubContext = createContext<{ term: string; slot: HTMLElement | null }>({ term: '', slot: null });
