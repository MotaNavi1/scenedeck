import { useRef, useState } from 'react';
import { Image, Film, Sparkles, Youtube, Twitch, Globe, Type, Music, Box, Upload } from 'lucide-react';
import { useSceneStore } from '@/store/useSceneStore';
import { useToastStore } from '@/store/useToastStore';
import { createSceneObject } from '@/utils/createSceneObject';
import { detectObjectTypeFromFile, readFileAsDataURL } from '@/utils/fileType';
import { AddMediaModal } from '@/components/ui/AddMediaModal';
import type { SceneObjectType } from '@/types';

const FILE_TYPES: Record<string, string> = {
  image: 'image/png,image/jpeg,image/webp,image/svg+xml',
  gif: 'image/gif',
  video: 'video/mp4,video/webm,video/quicktime',
};

interface Props {
  onOpenSounds: () => void;
}

export function BottomToolbar({ onOpenSounds }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingType = useRef<SceneObjectType | 'any'>('any');
  const [modalType, setModalType] = useState<SceneObjectType | null>(null);

  const addObject = useSceneStore((s) => s.addObject);
  const objects = useSceneStore((s) => s.objects);
  const push = useToastStore((s) => s.push);

  function openFilePicker(accept: string, type: SceneObjectType | 'any') {
    if (!fileInputRef.current) return;
    fileInputRef.current.accept = accept;
    pendingType.current = type;
    fileInputRef.current.click();
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const maxLayer = Math.max(0, ...objects.map((o) => o.layer));
    const center = { x: window.innerWidth / 2 - 200, y: window.innerHeight / 2 - 150 };

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const detected = pendingType.current === 'any' ? detectObjectTypeFromFile(file) : (pendingType.current as SceneObjectType);
      if (!detected || detected === 'audio') {
        push(`Формат файла «${file.name}» не поддерживается здесь — для звука используйте панель «Звуки»`, 'error');
        continue;
      }
      const dataUrl = await readFileAsDataURL(file);
      const obj = createSceneObject(
        detected,
        { x: center.x + i * 24, y: center.y + i * 24, layer: maxLayer + i + 1 },
        { src: dataUrl }
      );
      obj.name = file.name;
      addObject(obj);
    }
    push('Файл добавлен на сцену', 'success');
  }

  const buttons: { icon: JSX.Element; label: string; onClick: () => void }[] = [
    { icon: <Image size={18} />, label: 'Изображение', onClick: () => openFilePicker(FILE_TYPES.image, 'image') },
    { icon: <Film size={18} />, label: 'Видео', onClick: () => openFilePicker(FILE_TYPES.video, 'video') },
    { icon: <Sparkles size={18} />, label: 'GIF', onClick: () => openFilePicker(FILE_TYPES.gif, 'gif') },
    { icon: <Youtube size={18} />, label: 'YouTube', onClick: () => setModalType('youtube') },
    { icon: <Twitch size={18} />, label: 'Twitch', onClick: () => setModalType('twitch') },
    { icon: <Globe size={18} />, label: 'Browser', onClick: () => setModalType('browser') },
    { icon: <Type size={18} />, label: 'Текст', onClick: () => setModalType('text') },
    { icon: <Music size={18} />, label: 'Звуки', onClick: onOpenSounds },
    { icon: <Box size={18} />, label: 'Виджет', onClick: () => setModalType('widget') },
    { icon: <Upload size={18} />, label: 'Файл', onClick: () => openFilePicker('*', 'any') },
  ];

  return (
    <>
      <div className="bottom-toolbar">
        {buttons.map((b, i) => (
          <div key={b.label} style={{ display: 'flex', alignItems: 'center' }}>
            <button className="toolbar-btn" onClick={b.onClick} title={b.label}>
              {b.icon}
              <span>{b.label}</span>
            </button>
            {(i === 2 || i === 5 || i === 7) && <div className="toolbar-divider" />}
          </div>
        ))}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => handleFiles(e.target.files)}
      />
      {modalType && <AddMediaModal type={modalType} onClose={() => setModalType(null)} />}
    </>
  );
}
