import { useEffect, useRef, useState } from 'react';
import { Save, Download, Upload, Trash2, Grid3x3, Info, MonitorPlay, Frame } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';
import { GridSettingsModal } from '@/components/ui/GridSettingsModal';
import { ObsHelpModal } from '@/components/ui/ObsHelpModal';
import { ObsFrameModal } from '@/components/ui/ObsFrameModal';

interface Props {
  onClose: () => void;
}

export function MainMenu({ onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [gridModalOpen, setGridModalOpen] = useState(false);
  const [obsModalOpen, setObsModalOpen] = useState(false);
  const [obsFrameModalOpen, setObsFrameModalOpen] = useState(false);

  const saveToLocalStorage = useSceneStore((s) => s.saveToLocalStorage);
  const exportProject = useSceneStore((s) => s.exportProject);
  const importProject = useSceneStore((s) => s.importProject);
  const clearProject = useSceneStore((s) => s.clearProject);
  const push = useToastStore((s) => s.push);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  function handleSave() {
    saveToLocalStorage();
    push('Проект сохранён локально', 'success');
    onClose();
  }

  function handleExport() {
    const project = exportProject();
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scenedeck-project-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    push('Проект экспортирован в JSON', 'success');
    onClose();
  }

  function handleImportClick() {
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
          importProject(data);
          push('Проект импортирован', 'success');
        } catch {
          push('Не удалось прочитать файл проекта', 'error');
        }
      };
      reader.readAsText(file);
    };
    input.click();
    onClose();
  }

  function handleClear() {
    if (confirm('Удалить все объекты со сцены? Это действие можно отменить через Undo.')) {
      clearProject();
      push('Сцена очищена', 'info');
    }
    onClose();
  }

  return (
    <>
      <div ref={ref} className="menu" style={{ top: 42, right: 0, left: 'auto' }}>
        <div className="menu-item" onClick={handleSave}>
          <Save size={14} /> Сохранить (Ctrl+S)
        </div>
        <div className="menu-item" onClick={handleExport}>
          <Download size={14} /> Экспорт в JSON
        </div>
        <div className="menu-item" onClick={handleImportClick}>
          <Upload size={14} /> Импорт из JSON (Ctrl+O)
        </div>
        <div className="menu-separator" />
        <div className="menu-item" onClick={() => setObsFrameModalOpen(true)}>
          <Frame size={14} /> Область OBS
        </div>
        <div className="menu-item" onClick={() => setGridModalOpen(true)}>
          <Grid3x3 size={14} /> Настройки сетки
        </div>
        <div className="menu-item" onClick={() => setObsModalOpen(true)}>
          <MonitorPlay size={14} /> Как открыть в OBS
        </div>
        <div className="menu-separator" />
        <div className="menu-item danger" onClick={handleClear}>
          <Trash2 size={14} /> Очистить сцену
        </div>
        <div className="menu-separator" />
        <div
          className="menu-item"
          onClick={() => {
            push('SceneDeck — бесплатная панель для стрима, без рекламы и подписок', 'info');
            onClose();
          }}
        >
          <Info size={14} /> О приложении
        </div>
      </div>
      {gridModalOpen && <GridSettingsModal onClose={() => setGridModalOpen(false)} />}
      {obsModalOpen && <ObsHelpModal onClose={() => setObsModalOpen(false)} />}
      {obsFrameModalOpen && <ObsFrameModal onClose={() => setObsFrameModalOpen(false)} />}
    </>
  );
}
