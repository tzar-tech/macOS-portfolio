"use client";

import { create } from "zustand";

export const appIds = ["about", "projects", "resume", "terminal", "code", "browser", "notes", "gallery", "contact", "settings"] as const;
export type AppId = (typeof appIds)[number];

export type DesktopWindow = {
  id: AppId;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
};

type WindowState = {
  windows: DesktopWindow[];
  nextZ: number;
  activeId: AppId | null;
  selectedProjectId: string | null;
  open: (id: AppId) => void;
  close: (id: AppId) => void;
  minimize: (id: AppId) => void;
  maximize: (id: AppId) => void;
  focus: (id: AppId) => void;
  move: (id: AppId, x: number, y: number) => void;
  resize: (id: AppId, width: number, height: number) => void;
  selectProject: (id: string | null) => void;
  restoreAll: () => void;
};

const initialRect: Record<AppId, [number, number, number, number]> = {
  about: [75, 65, 660, 500],
  projects: [180, 90, 760, 540],
  resume: [235, 70, 650, 560],
  terminal: [280, 110, 620, 420],
  code: [150, 95, 690, 500],
  browser: [130, 75, 800, 570],
  notes: [225, 85, 680, 500],
  gallery: [170, 65, 760, 550],
  contact: [250, 100, 520, 510],
  settings: [210, 80, 600, 500],
};

export const useWindowStore = create<WindowState>((set, get) => ({
  windows: [],
  nextZ: 2,
  activeId: null,
  selectedProjectId: null,
  open: (id) => {
    const { windows, nextZ } = get();
    const existing = windows.find((item) => item.id === id);
    if (existing) {
      set({
        windows: windows.map((item) => item.id === id ? { ...item, minimized: false, z: nextZ } : item),
        nextZ: nextZ + 1,
        activeId: id,
      });
      return;
    }
    const [x, y, width, height] = initialRect[id];
    set({
      windows: [...windows, { id, x, y, width, height, z: nextZ, minimized: false, maximized: false }],
      nextZ: nextZ + 1,
      activeId: id,
    });
  },
  close: (id) => {
    const windows = get().windows.filter((item) => item.id !== id);
    const next = [...windows].filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0];
    set({ windows, activeId: next?.id ?? null });
  },
  minimize: (id) => {
    const windows = get().windows.map((item) => item.id === id ? { ...item, minimized: true } : item);
    const next = [...windows].filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0];
    set({ windows, activeId: next?.id ?? null });
  },
  maximize: (id) => set({
    windows: get().windows.map((item) => item.id === id ? { ...item, maximized: !item.maximized } : item),
    activeId: id,
  }),
  focus: (id) => {
    const { windows, nextZ } = get();
    if (windows.find((item) => item.id === id)?.z === nextZ - 1) return;
    set({
      windows: windows.map((item) => item.id === id ? { ...item, z: nextZ, minimized: false } : item),
      nextZ: nextZ + 1,
      activeId: id,
    });
  },
  move: (id, x, y) => set({ windows: get().windows.map((item) => item.id === id ? { ...item, x, y } : item) }),
  resize: (id, width, height) => set({ windows: get().windows.map((item) => item.id === id ? { ...item, width, height } : item) }),
  selectProject: (id) => set({ selectedProjectId: id }),
  restoreAll: () => set({ windows: [], activeId: null, nextZ: 2 }),
}));
