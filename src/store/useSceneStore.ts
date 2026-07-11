import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { SceneObject, GridSettings, CanvasTransform, ProjectFile, SoundClip, ObsFrameSettings } from '@/types';

const STORAGE_KEY = 'scenedeck.project.v1';
const MAX_HISTORY = 100;

interface HistoryEntry {
  objects: SceneObject[];
}

interface SceneState {
  objects: SceneObject[];
  selectedIds: string[];
  grid: GridSettings;
  transform: CanvasTransform;
  past: HistoryEntry[];
  future: HistoryEntry[];
  clipboard: SceneObject[];
  sounds: SoundClip[];
  obsFrame: ObsFrameSettings;

  // Объекты
  addObject: (obj: SceneObject) => void;
  updateObject: (id: string, patch: Partial<SceneObject>) => void;
  updateObjects: (ids: string[], patch: Partial<SceneObject>) => void;
  removeObjects: (ids: string[]) => void;
  duplicateObjects: (ids: string[]) => void;
  reorderObject: (id: string, direction: 'front' | 'back' | 'up' | 'down') => void;

  // Звуки (отдельно от объектов холста — у звука нет позиции/визуала)
  addSound: (clip: Omit<SoundClip, 'id'>) => void;
  updateSound: (id: string, patch: Partial<SoundClip>) => void;
  removeSound: (id: string) => void;
  toggleSoundPlaying: (id: string) => void;

  // Рамка OBS (визуальный ориентир границ кадра в редакторе)
  setObsFrame: (patch: Partial<ObsFrameSettings>) => void;

  // Выделение
  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;

  // Буфер обмена
  copySelection: () => void;
  pasteClipboard: () => void;

  // История
  commit: () => void;
  undo: () => void;
  redo: () => void;

  // Сетка и вид
  setGrid: (patch: Partial<GridSettings>) => void;
  setTransform: (patch: Partial<CanvasTransform>) => void;
  resetView: () => void;

  // Сохранение
  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => void;
  exportProject: () => ProjectFile;
  importProject: (data: ProjectFile) => void;
  /**
   * "Мягкое" применение данных, пришедших от другого редактора (стримера/модератора)
   * через реалтайм-синхронизацию. В отличие от importProject НЕ сбрасывает выделение
   * и историю Undo/Redo — иначе рамка выделения слетала бы примерно раз в секунду,
   * когда собственные же изменения "эхом" возвращались из Firebase.
   */
  applyRemoteProject: (data: ProjectFile) => void;
  clearProject: () => void;
}

const defaultGrid: GridSettings = {
  visible: true,
  size: 40,
  opacity: 0.15,
  color: '#ffffff',
  snap: false,
};

const defaultObsFrame: ObsFrameSettings = {
  visible: true,
  width: 1920,
  height: 1080,
  x: 0,
  y: 0,
};

const defaultTransform: CanvasTransform = { x: 0, y: 0, scale: 1 };

function snapshot(objects: SceneObject[]): HistoryEntry {
  return { objects: JSON.parse(JSON.stringify(objects)) };
}

export const useSceneStore = create<SceneState>((set, get) => ({
  objects: [],
  selectedIds: [],
  grid: defaultGrid,
  transform: defaultTransform,
  past: [],
  future: [],
  clipboard: [],
  sounds: [],
  obsFrame: defaultObsFrame,

  addObject: (obj) => {
    set((s) => ({
      objects: [...s.objects, obj],
      selectedIds: [obj.id],
    }));
    get().commit();
  },

  updateObject: (id, patch) => {
    set((s) => ({
      objects: s.objects.map((o) => (o.id === id ? ({ ...o, ...patch } as SceneObject) : o)),
    }));
  },

  updateObjects: (ids, patch) => {
    set((s) => ({
      objects: s.objects.map((o) => (ids.includes(o.id) ? ({ ...o, ...patch } as SceneObject) : o)),
    }));
  },

  removeObjects: (ids) => {
    set((s) => ({
      objects: s.objects.filter((o) => !ids.includes(o.id)),
      selectedIds: s.selectedIds.filter((id) => !ids.includes(id)),
    }));
    get().commit();
  },

  duplicateObjects: (ids) => {
    const s = get();
    const maxLayer = Math.max(0, ...s.objects.map((o) => o.layer));
    const copies = s.objects
      .filter((o) => ids.includes(o.id))
      .map((o, i) => ({
        ...o,
        id: nanoid(10),
        name: `${o.name} (копия)`,
        x: o.x + 24,
        y: o.y + 24,
        layer: maxLayer + i + 1,
      }));
    set((st) => ({
      objects: [...st.objects, ...copies],
      selectedIds: copies.map((c) => c.id),
    }));
    get().commit();
  },

  reorderObject: (id, direction) => {
    const s = get();
    const sorted = [...s.objects].sort((a, b) => a.layer - b.layer);
    const idx = sorted.findIndex((o) => o.id === id);
    if (idx === -1) return;

    if (direction === 'front' || direction === 'back') {
      sorted.splice(idx, 1);
      direction === 'front' ? sorted.push(s.objects.find((o) => o.id === id)!) : sorted.unshift(s.objects.find((o) => o.id === id)!);
    } else {
      const swapWith = direction === 'up' ? idx + 1 : idx - 1;
      if (swapWith < 0 || swapWith >= sorted.length) return;
      [sorted[idx], sorted[swapWith]] = [sorted[swapWith], sorted[idx]];
    }

    const relayered = sorted.map((o, i) => ({ ...o, layer: i }));
    set({ objects: relayered });
    get().commit();
  },

  addSound: (clip) => {
    set((s) => ({ sounds: [...s.sounds, { ...clip, id: nanoid(10) }] }));
  },

  updateSound: (id, patch) => {
    set((s) => ({ sounds: s.sounds.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  },

  removeSound: (id) => {
    set((s) => ({ sounds: s.sounds.filter((c) => c.id !== id) }));
  },

  toggleSoundPlaying: (id) => {
    set((s) => ({ sounds: s.sounds.map((c) => (c.id === id ? { ...c, playing: !c.playing } : c)) }));
  },

  setObsFrame: (patch) => set((s) => ({ obsFrame: { ...s.obsFrame, ...patch } })),

  select: (ids) => set({ selectedIds: ids }),
  toggleSelect: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((x) => x !== id)
        : [...s.selectedIds, id],
    })),
  clearSelection: () => set({ selectedIds: [] }),

  copySelection: () => {
    const s = get();
    set({ clipboard: s.objects.filter((o) => s.selectedIds.includes(o.id)) });
  },

  pasteClipboard: () => {
    const s = get();
    if (s.clipboard.length === 0) return;
    const maxLayer = Math.max(0, ...s.objects.map((o) => o.layer));
    const copies = s.clipboard.map((o, i) => ({
      ...o,
      id: nanoid(10),
      x: o.x + 32,
      y: o.y + 32,
      layer: maxLayer + i + 1,
    }));
    set((st) => ({ objects: [...st.objects, ...copies], selectedIds: copies.map((c) => c.id) }));
    get().commit();
  },

  commit: () => {
    const s = get();
    const entry = snapshot(s.objects);
    const past = [...s.past, entry].slice(-MAX_HISTORY);
    set({ past, future: [] });
  },

  undo: () => {
    const s = get();
    if (s.past.length < 2) return;
    const newPast = s.past.slice(0, -1);
    const current = s.past[s.past.length - 1];
    const previous = newPast[newPast.length - 1];
    set({
      objects: JSON.parse(JSON.stringify(previous.objects)),
      past: newPast,
      future: [current, ...s.future],
    });
  },

  redo: () => {
    const s = get();
    if (s.future.length === 0) return;
    const [next, ...rest] = s.future;
    set({
      objects: JSON.parse(JSON.stringify(next.objects)),
      past: [...s.past, next],
      future: rest,
    });
  },

  setGrid: (patch) => set((s) => ({ grid: { ...s.grid, ...patch } })),
  setTransform: (patch) => set((s) => ({ transform: { ...s.transform, ...patch } })),
  resetView: () => set({ transform: defaultTransform }),

  saveToLocalStorage: () => {
    const project = get().exportProject();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  },

  loadFromLocalStorage: () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const project: ProjectFile = JSON.parse(raw);
      get().importProject(project);
    } catch (e) {
      console.error('Не удалось загрузить проект из localStorage', e);
    }
  },

  exportProject: () => {
    const s = get();
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      objects: s.objects,
      grid: s.grid,
      sounds: s.sounds,
      obsFrame: s.obsFrame,
    };
  },

  importProject: (data) => {
    set({
      objects: data.objects || [],
      grid: { ...defaultGrid, ...(data.grid || {}) },
      sounds: data.sounds || [],
      obsFrame: { ...defaultObsFrame, ...(data.obsFrame || {}) },
      selectedIds: [],
      past: [],
      future: [],
    });
    get().commit();
  },

  applyRemoteProject: (data) => {
    set({
      objects: data.objects || [],
      grid: { ...defaultGrid, ...(data.grid || {}) },
      sounds: data.sounds || [],
      obsFrame: { ...defaultObsFrame, ...(data.obsFrame || {}) },
      // Намеренно НЕ трогаем selectedIds/past/future — см. комментарий в интерфейсе выше.
    });
  },

  clearProject: () => {
    set({ objects: [], selectedIds: [], past: [], future: [] });
    get().commit();
  },
}));
