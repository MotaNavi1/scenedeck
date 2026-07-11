import { useEffect } from 'react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';

interface Options {
  onSave: () => void;
  onOpen: () => void;
}

/** Регистрирует все горячие клавиши редактора (Ctrl+C/V/D/Z/Y, Delete, Ctrl+A, Ctrl+S/O). */
export function useHotkeys({ onSave, onOpen }: Options) {
  const push = useToastStore((s) => s.push);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isEditingField =
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if (isEditingField) return;

      const mod = e.ctrlKey || e.metaKey;
      const store = useSceneStore.getState();

      if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        store.copySelection();
        push('Скопировано', 'info');
      } else if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        store.pasteClipboard();
        push('Вставлено', 'success');
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (store.selectedIds.length) store.duplicateObjects(store.selectedIds);
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        store.redo();
      } else if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        store.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
      } else if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        store.select(store.objects.map((o) => o.id));
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSave();
      } else if (mod && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        onOpen();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedIds.length) {
          e.preventDefault();
          store.removeObjects(store.selectedIds);
        }
      } else if (e.key === 'Escape') {
        store.clearSelection();
      }
    }

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onSave, onOpen, push]);
}
