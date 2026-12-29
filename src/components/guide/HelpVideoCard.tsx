import { Play } from 'lucide-react';

/**
 * Configura aquí la URL del video introductorio cuando esté disponible.
 * Admite enlaces embed de YouTube (https://www.youtube.com/embed/...) o archivos MP4/WebM directos.
 * Mientras permanezca vacía no se carga ningún iframe ni script externo.
 */
export const HELP_VIDEO_URL = 'https://www.youtube.com/embed/8pZXYEk59Bo?playsinline=1&rel=0';

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function HelpVideoCard() {
  const url = HELP_VIDEO_URL.trim();

  if (url) {
    return (
      <div className="help-video-frame">
        {isDirectVideoFile(url) ? (
          <video className="help-video-media" controls preload="metadata" src={url} />
        ) : (
          <iframe
            className="help-video-media"
            src={url}
            width="100%"
            height="100%"
            title="Recorrido en 90 segundos de Mis Finanzas"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        )}
      </div>
    );
  }

  return (
    <div className="help-video-card" role="region" aria-label="Video introductorio próximamente">
      <div className="help-video-grid" aria-hidden="true" />
      <div className="help-video-glow" aria-hidden="true" />
      <div className="help-video-inner">
        <div className="help-video-play" aria-hidden="true">
          <Play size={22} fill="currentColor" strokeWidth={1.8} />
        </div>
        <div className="help-video-title">Recorrido en 90 segundos</div>
        <div className="help-video-sub">Próximamente video explicativo</div>
        <span className="help-video-tag num">16:9 · Guía visual</span>
      </div>
    </div>
  );
}
