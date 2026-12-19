import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode } from '@shared/types';

export type PromptPack = 'english' | 'hinglish';

interface SettingsState {
  theme: ThemeMode;
  muted: boolean;
  promptPack: PromptPack;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleMute: () => void;
  setPromptPack: (pack: PromptPack) => void;
}

export function applyThemeClass(theme: ThemeMode) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      muted: false,
      promptPack: 'english',
      setTheme: (theme) => {
        applyThemeClass(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
        applyThemeClass(next);
        set({ theme: next });
      },
      toggleMute: () => set({ muted: !get().muted }),
      setPromptPack: (promptPack) => set({ promptPack }),
    }),
    {
      name: 'just-saying-settings',
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeClass(state.theme);
      },
    }
  )
);
