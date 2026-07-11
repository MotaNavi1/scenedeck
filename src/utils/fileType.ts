import type { SceneObjectType } from '@/types';

const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'svg'];
const GIF_EXT = ['gif'];
const VIDEO_EXT = ['mp4', 'webm', 'mov'];
const AUDIO_EXT = ['mp3', 'wav', 'ogg'];

export function getExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

/** Определяет тип объекта сцены по файлу (для drag&drop и загрузки). */
export function detectObjectTypeFromFile(file: File): SceneObjectType | null {
  const ext = getExtension(file.name);
  if (GIF_EXT.includes(ext)) return 'gif';
  if (IMAGE_EXT.includes(ext)) return 'image';
  if (VIDEO_EXT.includes(ext)) return 'video';
  if (AUDIO_EXT.includes(ext)) return 'audio';
  return null;
}

/** Достаёт videoId из произвольной ссылки на YouTube. */
export function parseYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([^&\s]+)/,
    /(?:youtu\.be\/)([^?&\s]+)/,
    /(?:youtube\.com\/embed\/)([^?&\s]+)/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  // Если пользователь уже вставил чистый ID
  if (/^[a-zA-Z0-9_-]{6,15}$/.test(url.trim())) return url.trim();
  return null;
}

export interface ParsedTwitch {
  embedType: 'channel' | 'video' | 'clip';
  channel?: string;
  videoId?: string;
  clipSlug?: string;
}

/** Разбирает ссылку на Twitch: канал, VOD или клип. */
export function parseTwitchUrl(url: string): ParsedTwitch {
  const clip = url.match(/clips\.twitch\.tv\/([A-Za-z0-9_-]+)/) || url.match(/twitch\.tv\/[^/]+\/clip\/([A-Za-z0-9_-]+)/);
  if (clip) return { embedType: 'clip', clipSlug: clip[1] };

  const video = url.match(/twitch\.tv\/videos\/(\d+)/);
  if (video) return { embedType: 'video', videoId: video[1] };

  const channel = url.match(/twitch\.tv\/([A-Za-z0-9_]+)/);
  if (channel) return { embedType: 'channel', channel: channel[1] };

  // Если это просто имя канала без ссылки
  return { embedType: 'channel', channel: url.trim() };
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
