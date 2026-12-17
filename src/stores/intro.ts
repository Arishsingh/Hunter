import { create } from "zustand";

type IntroState = {
  done: boolean;
  finish: () => void;
};

/** Set when the HUNTER intro has finished, so page animations can start after it. */
export const useIntro = create<IntroState>((set) => ({
  done: false,
  finish: () => set({ done: true }),
}));
