import { useEffect, useState } from 'react';
import { TopBar } from '@/components/panels/TopBar';
import { Canvas } from '@/components/canvas/Canvas';
import { BottomToolbar } from '@/components/panels/BottomToolbar';
import { LayersPanel } from '@/components/panels/LayersPanel';
import { SoundPanel } from '@/components/panels/SoundPanel';
import { PropertiesPanel } from '@/components/panels/PropertiesPanel';
import { ToastStack } from '@/components/ui/ToastStack';
import { SoundPlayer } from '@/components/audio/SoundPlayer';
import { useSceneStore } from '@/store/useSceneStore';
import { useSessionStore } from '@/store/useSessionStore';
import { useToastStore } from '@/store/useToastStore';
import { useHotkeys } from '@/hooks/useHotkeys';
import { useTwitchAuth } from '@/hooks/useTwitchAuth';
import { useAutoPublish } from '@/hooks/useAutoPublish';
import { useRemoteSceneSync } from '@/hooks/useRemoteSceneSync';

const AUTOSAVE_INTERVAL = 15000;

type SidePanelTab = 'layers' | 'sounds';

export default function App() {
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<SidePanelTab>('layers');
  const loadFromLocalStorage = useSceneStore((s) => s.loadFromLocalStorage);
  const saveToLocalStorage = useSceneStore((s) => s.saveToLocalStorage);
  const commit = useSceneStore((s) => s.commit);
  const sounds = useSceneStore((s) => s.sounds);
  const push = useToastStore((s) => s.push);
  const { user } = useTwitchAuth();
  const activeUid = useSessionStore((s) => s.activeUid);
  const setActiveScene = useSessionStore((s) => s.setActiveScene);

  // По умолчанию (после входа, или сразу после перезагрузки страницы) —
  // редактируем свою собственную панель. Явный выбор "работать как модератор"
  // делается через меню аккаунта → "Доступ к панели / модераторы", каждый раз
  // заново после обновления страницы — это осознанный выбор в пользу
  // безопасности (чтобы случайно не остаться в чужой панели после перезахода).
  useEffect(() => {
    if (user && !activeUid) {
      setActiveScene(user.id, null);
    }
    if (!user) {
      setActiveScene(null, null);
    }
  }, [user, activeUid, setActiveScene]);

  // Публикуем свои изменения в активную (свою или модерируемую) сцену...
  useAutoPublish(activeUid);
  // ...и получаем изменения от других редакторов той же сцены в реальном времени.
  useRemoteSceneSync(activeUid);

  // Загружаем проект из localStorage при старте (пока не пришли данные из Firebase)
  useEffect(() => {
    loadFromLocalStorage();
    commit();
  }, [loadFromLocalStorage, commit]);

  // Автосохранение каждые 15 секунд
  useEffect(() => {
    const id = setInterval(() => {
      saveToLocalStorage();
    }, AUTOSAVE_INTERVAL);
    return () => clearInterval(id);
  }, [saveToLocalStorage]);

  useHotkeys({
    onSave: () => {
      saveToLocalStorage();
      push('Проект сохранён локально', 'success');
    },
    onOpen: () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result as string);
            useSceneStore.getState().importProject(data);
            push('Проект импортирован', 'success');
          } catch {
            push('Не удалось прочитать файл проекта', 'error');
          }
        };
        reader.readAsText(file);
      };
      input.click();
    },
  });

  function openLayers() {
    if (panelOpen && panelTab === 'layers') {
      setPanelOpen(false);
    } else {
      setPanelTab('layers');
      setPanelOpen(true);
    }
  }

  function openSounds() {
    if (panelOpen && panelTab === 'sounds') {
      setPanelOpen(false);
    } else {
      setPanelTab('sounds');
      setPanelOpen(true);
    }
  }

  return (
    <div className="app-shell">
      <TopBar onOpenLayers={openLayers} layersOpen={panelOpen && panelTab === 'layers'} />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Canvas />
          <BottomToolbar onOpenSounds={openSounds} />
        </div>
        {panelOpen && panelTab === 'layers' && <LayersPanel />}
        {panelOpen && panelTab === 'sounds' && <SoundPanel />}
        <PropertiesPanel />
      </div>
      <ToastStack />
      <SoundPlayer sounds={sounds} />
    </div>
  );
}
