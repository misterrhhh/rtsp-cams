import { useEffect, useMemo, useState } from 'react';
import { buildEmbedUrl } from '../lib/mediamtx';

type CameraFrameProps = {
  path?: string;
  title: string;
  subtitle?: string;
  active?: boolean;
  play?: boolean;
  muted?: boolean;
  badge?: string;
  pausedTitle?: string;
  pausedMessage?: string;
};

export function CameraFrame({
  path,
  title,
  subtitle,
  active = false,
  play = true,
  muted = true,
  badge,
  pausedTitle = 'Paused',
  pausedMessage = 'Stream playback is paused.',
}: CameraFrameProps) {
  const [loaded, setLoaded] = useState(false);
  const frameUrl = useMemo(() => (path ? buildEmbedUrl(path, { muted }) : ''), [muted, path]);

  useEffect(() => {
    setLoaded(false);
  }, [frameUrl, play]);

  return (
    <article className={`camera-card${active ? ' camera-card--active' : ''}`}>
      <header className="camera-card__header">
        <div>
          <p className="camera-card__eyebrow">{subtitle ?? 'Live'}</p>
          <h3>{title}</h3>
        </div>
        {badge ? <span className="camera-card__badge">{badge}</span> : null}
      </header>

      <div className="camera-card__frame">
        {!path ? (
          <div className="camera-card__empty">
            <strong>Missing stream path</strong>
            <span>Add a matching path in `public/cameras.json`.</span>
          </div>
        ) : !play ? (
          <div className="camera-card__empty">
            <strong>{pausedTitle}</strong>
            <span>{pausedMessage}</span>
          </div>
        ) : (
          <>
            {!loaded ? <div className="camera-card__loading">Connecting...</div> : null}
            <iframe
              key={frameUrl}
              className={`camera-card__iframe${loaded ? ' is-loaded' : ''}`}
              src={frameUrl}
              title={title}
              loading="lazy"
              allow="autoplay; fullscreen; picture-in-picture"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
            />
          </>
        )}
      </div>
    </article>
  );
}
