// Типы всех объектов, которые можно разместить на сцене.
export type SceneObjectType =
  | 'image'
  | 'video'
  | 'gif'
  | 'youtube'
  | 'twitch'
  | 'browser'
  | 'text'
  | 'audio'
  | 'widget';

// Базовые геометрические/визуальные свойства, общие для всех объектов.
export interface BaseObjectProps {
  id: string;
  type: SceneObjectType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // градусы
  opacity: number; // 0..1
  layer: number; // порядок отрисовки (z-index)
  locked: boolean;
  visible: boolean;
}

export interface ImageObjectProps extends BaseObjectProps {
  type: 'image' | 'gif';
  src: string;
}

export interface VideoObjectProps extends BaseObjectProps {
  type: 'video';
  src: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  volume: number; // 0..1
  playbackRate: number;
  poster?: string;
}

export interface AudioObjectProps extends BaseObjectProps {
  type: 'audio';
  src: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  volume: number;
}

export interface YouTubeObjectProps extends BaseObjectProps {
  type: 'youtube';
  videoId: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  controls: boolean;
  startSeconds: number;
}

export interface TwitchObjectProps extends BaseObjectProps {
  type: 'twitch';
  embedType: 'channel' | 'video' | 'clip';
  channel?: string;
  videoId?: string;
  clipSlug?: string;
  muted: boolean;
}

export interface BrowserObjectProps extends BaseObjectProps {
  type: 'browser';
  url: string;
  refreshInterval: number; // секунды, 0 = не обновлять
  scale: number; // масштаб контента iframe (zoom)
}

export interface TextObjectProps extends BaseObjectProps {
  type: 'text';
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  color: string;
  strokeColor: string;
  strokeWidth: number;
  shadow: boolean;
  letterSpacing: number;
}

export interface WidgetObjectProps extends BaseObjectProps {
  type: 'widget';
  html: string;
}

export type SceneObject =
  | ImageObjectProps
  | VideoObjectProps
  | AudioObjectProps
  | YouTubeObjectProps
  | TwitchObjectProps
  | BrowserObjectProps
  | TextObjectProps
  | WidgetObjectProps;

export interface GridSettings {
  visible: boolean;
  size: number;
  opacity: number;
  color: string;
  snap: boolean;
}

export interface CanvasTransform {
  x: number;
  y: number;
  scale: number;
}

/**
 * Звук — отдельная сущность, не привязанная к позиции на холсте (у звука
 * нет визуального представления, поэтому ему не место среди объектов сцены).
 * Управляется через отдельную звуковую панель.
 */
export interface SoundClip {
  id: string;
  name: string;
  src: string;
  playing: boolean;
  loop: boolean;
  volume: number; // 0..1
}

/** Рамка, показывающая в редакторе границы кадра OBS (только визуальный ориентир). */
export interface ObsFrameSettings {
  visible: boolean;
  width: number;
  height: number;
  x: number;
  y: number;
}

// Формат файла проекта, который экспортируется/импортируется как JSON.
export interface ProjectFile {
  version: number;
  createdAt: string;
  objects: SceneObject[];
  grid: GridSettings;
  sounds?: SoundClip[];
  obsFrame?: ObsFrameSettings;
}
