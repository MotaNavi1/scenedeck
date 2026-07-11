import { nanoid } from 'nanoid';
import type { SceneObject, SceneObjectType } from '@/types';

interface CreateOptions {
  x: number;
  y: number;
  layer: number;
  [key: string]: unknown;
}

/**
 * Создаёт объект сцены заданного типа с разумными значениями по умолчанию.
 * Дополнительные поля (src, videoId, content и т.д.) передаются через extra.
 */
export function createSceneObject(
  type: SceneObjectType,
  opts: CreateOptions,
  extra: Record<string, unknown> = {}
): SceneObject {
  const base = {
    id: nanoid(10),
    name: defaultName(type),
    x: opts.x,
    y: opts.y,
    rotation: 0,
    opacity: 1,
    layer: opts.layer,
    locked: false,
    visible: true,
  };

  switch (type) {
    case 'image':
    case 'gif':
      return {
        ...base,
        type,
        width: 320,
        height: 240,
        src: (extra.src as string) || '',
      };
    case 'video':
      return {
        ...base,
        type: 'video',
        width: 480,
        height: 270,
        src: (extra.src as string) || '',
        autoplay: true,
        loop: true,
        muted: true,
        volume: 1,
        playbackRate: 1,
      };
    case 'audio':
      return {
        ...base,
        type: 'audio',
        width: 280,
        height: 60,
        src: (extra.src as string) || '',
        autoplay: false,
        loop: true,
        muted: false,
        volume: 1,
      };
    case 'youtube':
      return {
        ...base,
        type: 'youtube',
        width: 480,
        height: 270,
        videoId: (extra.videoId as string) || '',
        autoplay: true,
        loop: true,
        muted: true,
        controls: false,
        startSeconds: 0,
      };
    case 'twitch':
      return {
        ...base,
        type: 'twitch',
        width: 480,
        height: 270,
        embedType: (extra.embedType as 'channel' | 'video' | 'clip') || 'channel',
        channel: extra.channel as string | undefined,
        videoId: extra.videoId as string | undefined,
        clipSlug: extra.clipSlug as string | undefined,
        muted: true,
      };
    case 'browser':
      return {
        ...base,
        type: 'browser',
        width: 480,
        height: 320,
        url: (extra.url as string) || 'https://example.com',
        refreshInterval: 0,
        scale: 1,
      };
    case 'text':
      return {
        ...base,
        type: 'text',
        width: 320,
        height: 80,
        content: (extra.content as string) || 'Новый текст',
        fontFamily: 'Inter, sans-serif',
        fontSize: 32,
        fontWeight: 600,
        italic: false,
        underline: false,
        align: 'left',
        color: '#ffffff',
        strokeColor: '#000000',
        strokeWidth: 0,
        shadow: true,
        letterSpacing: 0,
      };
    case 'widget':
      return {
        ...base,
        type: 'widget',
        width: 320,
        height: 200,
        html: (extra.html as string) || '<div style="color:white">Новый виджет</div>',
      };
    default:
      throw new Error(`Неизвестный тип объекта: ${type}`);
  }
}

function defaultName(type: SceneObjectType): string {
  const names: Record<SceneObjectType, string> = {
    image: 'Изображение',
    gif: 'GIF',
    video: 'Видео',
    audio: 'Аудио',
    youtube: 'YouTube',
    twitch: 'Twitch',
    browser: 'Browser Source',
    text: 'Текст',
    widget: 'Виджет',
  };
  return names[type];
}
