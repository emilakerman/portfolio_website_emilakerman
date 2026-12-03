'use client';

import { useSyncExternalStore } from 'react';
import { LOOK_STORAGE_KEY } from './lookScript';

/*
 * The site has two looks: "aurora" (the original indigo design) and
 * "dystopia" (amber and red, to match the 2099 strip). See lookScript.ts for
 * how one is picked before the page paints; this file lets components read
 * the pick and lets the footer toggle change it.
 */

export type Look = 'aurora' | 'dystopia';
export type LookChoice = 'random' | Look;

/** Prefix for styles that only apply in the dystopia look. */
export const IN_DYSTOPIA = 'html[data-look="dystopia"] &';

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const readLook = (): Look =>
  document.documentElement.dataset.look === 'dystopia' ? 'dystopia' : 'aurora';

const readChoice = (): LookChoice => {
  const choice = document.documentElement.dataset.lookChoice;
  return choice === 'aurora' || choice === 'dystopia' ? choice : 'random';
};

const onServer = () => null;

/** The look this visit is showing; null while rendering on the server. */
export function useLook(): Look | null {
  return useSyncExternalStore<Look | null>(subscribe, readLook, onServer);
}

/** What the visitor chose; null while rendering on the server. */
export function useLookChoice(): LookChoice | null {
  return useSyncExternalStore<LookChoice | null>(subscribe, readChoice, onServer);
}

/**
 * Saves the visitor's choice and applies it straight away. Choosing "random"
 * keeps what is on screen and flips a coin from the next visit on.
 */
export function setLookChoice(choice: LookChoice) {
  try {
    localStorage.setItem(LOOK_STORAGE_KEY, choice);
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
  const root = document.documentElement;
  root.dataset.lookChoice = choice;
  if (choice !== 'random') root.dataset.look = choice;
  listeners.forEach((listener) => listener());
}
