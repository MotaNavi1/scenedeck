import { Image, Film, Sparkles, Youtube, Twitch, Globe, Type, Music, Box } from 'lucide-react';
import type { SceneObjectType } from '@/types';

export function iconForType(type: SceneObjectType) {
  const map = {
    image: Image,
    gif: Sparkles,
    video: Film,
    youtube: Youtube,
    twitch: Twitch,
    browser: Globe,
    text: Type,
    audio: Music,
    widget: Box,
  } as const;
  return map[type];
}
