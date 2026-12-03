"use client";

import { create } from "zustand";
import {
  EXAMPLE_CHARACTERS,
  type Character,
} from "@/features/content-library/characters-data";

interface CharactersState {
  characters: Character[];
  add: (character: Character) => void;
  update: (id: string, patch: Partial<Character>) => void;
  setArchived: (id: string, archived: boolean) => void;
  /** Characters belong to a workspace; the others wait here. */
  stash: Record<string, Character[]>;
  switchWorkspace: (from: string, to: string) => void;
}

/**
 * A real store rather than the seeded array, for the same reason the Product
 * Library has one: a character you just generated has to appear in the grid,
 * be editable, and survive moving between tabs — not flash a toast and vanish.
 *
 * Not persisted. A reload puts the workspace back to the four examples, which
 * is what every other mock here does.
 */
export const useCharactersStore = create<CharactersState>((set) => ({
  characters: EXAMPLE_CHARACTERS,
  /* Anything this workspace made goes in front of the examples. */
  add: (character) => set((state) => ({ characters: [character, ...state.characters] })),
  /* Any change stamps the date the tile shows. Archiving does not: putting
     something away is not a change to the thing. */
  update: (id, patch) =>
    set((state) => ({
      characters: state.characters.map((c) =>
        c.id === id ? { ...c, ...patch, updatedOn: patch.updatedOn ?? "Just now" } : c
      ),
    })),
  setArchived: (id, archived) =>
    set((state) => ({
      characters: state.characters.map((c) => (c.id === id ? { ...c, archived } : c)),
    })),
  stash: {},
  /* Every workspace, on every plan, starts with the example characters to
     cast; a new one is never an empty shelf. (Free can use them but not add
     its own: see add-own-upgrade.tsx.) */
  switchWorkspace: (from, to) =>
    set((state) => {
      const stash = { ...state.stash, [from]: state.characters };
      const characters = stash[to] ?? EXAMPLE_CHARACTERS;
      delete stash[to];
      return { stash, characters };
    }),
}));
