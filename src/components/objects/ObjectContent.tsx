import { memo } from 'react';
import type { SceneObject } from '@/types';

interface Props {
  object: SceneObject;
}

/**
 * Рендерит внутреннее содержимое объекта в зависимости от его типа.
 * Обёрнут в React.memo — перерисовывается только при изменении своих props,
 * что важно для производительности при большом количестве объектов на сцене.
 */
export const ObjectContent = memo(function ObjectContent({ object }: Props) {
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    opacity: object.opacity,
    pointerEvents: 'none',
  };

  switch (object.type) {
    case 'image':
    case 'gif':
      return object.src ? (
        // object-fit: fill — картинка растягивается ровно под размер рамки
        // (в том числе непропорционально), а не масштабируется "с полями"
        // при изменении только ширины или только высоты (свободная трансформация).
        <img src={object.src} alt={object.name} style={{ ...style, objectFit: 'fill' }} draggable={false} />
      ) : (
        <EmptyPlaceholder label="Нет изображения" />
      );

    case 'video':
      return object.src ? (
        <video
          src={object.src}
          style={{ ...style, objectFit: 'fill' }}
          autoPlay={object.autoplay}
          loop={object.loop}
          muted={object.muted}
          poster={object.poster}
          playsInline
        />
      ) : (
        <EmptyPlaceholder label="Нет видео" />
      );

    case 'audio':
      return (
        <div style={{ ...style, display: 'flex', alignItems: 'center', background: 'var(--card)', borderRadius: 8, padding: '0 10px' }}>
          {object.src ? (
            <audio src={object.src} autoPlay={object.autoplay} loop={object.loop} muted={object.muted} controls style={{ width: '100%', height: 32 }} />
          ) : (
            <EmptyPlaceholder label="Нет аудио" />
          )}
        </div>
      );

    case 'youtube':
      return object.videoId ? (
        <iframe
          style={style}
          src={`https://www.youtube.com/embed/${object.videoId}?autoplay=${object.autoplay ? 1 : 0}&loop=${object.loop ? 1 : 0}&mute=${object.muted ? 1 : 0}&controls=${object.controls ? 1 : 0}&start=${object.startSeconds}&playlist=${object.videoId}`}
          title={object.name}
          allow="autoplay; encrypted-media"
          frameBorder={0}
        />
      ) : (
        <EmptyPlaceholder label="Укажите ссылку YouTube" />
      );

    case 'twitch': {
      const parentParam = `parent=${window.location.hostname}`;
      let src = '';
      if (object.embedType === 'channel' && object.channel) {
        src = `https://player.twitch.tv/?channel=${object.channel}&${parentParam}&muted=${object.muted}`;
      } else if (object.embedType === 'video' && object.videoId) {
        src = `https://player.twitch.tv/?video=${object.videoId}&${parentParam}&muted=${object.muted}`;
      } else if (object.embedType === 'clip' && object.clipSlug) {
        src = `https://clips.twitch.tv/embed?clip=${object.clipSlug}&${parentParam}&muted=${object.muted}`;
      }
      return src ? (
        <iframe style={style} src={src} title={object.name} allow="autoplay" frameBorder={0} />
      ) : (
        <EmptyPlaceholder label="Укажите канал/видео/клип Twitch" />
      );
    }

    case 'browser':
      return object.url ? (
        <iframe
          style={{ ...style, transform: `scale(${object.scale})`, transformOrigin: 'top left' }}
          src={object.url}
          title={object.name}
          frameBorder={0}
        />
      ) : (
        <EmptyPlaceholder label="Укажите URL" />
      );

    case 'text':
      return (
        <div
          style={{
            ...style,
            fontFamily: object.fontFamily,
            fontSize: object.fontSize,
            fontWeight: object.fontWeight,
            fontStyle: object.italic ? 'italic' : 'normal',
            textDecoration: object.underline ? 'underline' : 'none',
            textAlign: object.align,
            color: object.color,
            letterSpacing: object.letterSpacing,
            WebkitTextStroke: object.strokeWidth > 0 ? `${object.strokeWidth}px ${object.strokeColor}` : undefined,
            textShadow: object.shadow ? '0 2px 10px rgba(0,0,0,0.5)' : 'none',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: object.align === 'center' ? 'center' : object.align === 'right' ? 'flex-end' : 'flex-start',
          }}
        >
          {object.content}
        </div>
      );

    case 'widget':
      return <div style={style} dangerouslySetInnerHTML={{ __html: object.html }} />;

    default:
      return null;
  }
});

function EmptyPlaceholder({ label }: { label: string }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--card)',
        border: '1px dashed var(--border)',
        borderRadius: 8,
        color: 'var(--text-faint)',
        fontSize: 12,
        textAlign: 'center',
        padding: 8,
      }}
    >
      {label}
    </div>
  );
}
