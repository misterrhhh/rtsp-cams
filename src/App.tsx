import { useEffect, useMemo, useState } from 'react';
import { CameraFrame } from './components/CameraFrame';
import type { CameraConfig } from './config/types';
import { mediaBaseUrl } from './lib/mediamtx';

const fallbackCameras: CameraConfig[] = Array.from({ length: 10 }, (_, index) => {
  const cameraNumber = String(index + 1).padStart(2, '0');

  return {
    id: `cam${cameraNumber}`,
    name: `Camera ${cameraNumber}`,
    group: 'Unassigned',
    path: `cam${cameraNumber}`,
  };
});

function App() {
  const [cameras, setCameras] = useState<CameraConfig[]>(fallbackCameras);
  const [selectedId, setSelectedId] = useState(fallbackCameras[0]?.id ?? '');
  const [isPageVisible, setIsPageVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  );
  const [showOverviewStreams, setShowOverviewStreams] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    fetch('/cameras.json')
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return (await response.json()) as CameraConfig[];
      })
      .then((data) => {
        if (!mounted || !Array.isArray(data) || data.length === 0) {
          return;
        }

        setCameras(data);
        setSelectedId((currentId) => {
          const stillExists = data.some((camera) => camera.id === currentId);
          return stillExists ? currentId : data[0].id;
        });
      })
      .catch((error: unknown) => {
        if (!mounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unknown error';
        setLoadError(`Using fallback camera list because /cameras.json could not be loaded (${message}).`);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const selectedCamera = useMemo(
    () => cameras.find((camera) => camera.id === selectedId) ?? cameras[0],
    [cameras, selectedId],
  );
  const activeStreamCount = isPageVisible ? (showOverviewStreams ? cameras.length : 1) : 0;

  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="hero__eyebrow">Low-latency dashboard</p>
          <h1>10-camera RTSP wall for React</h1>
          <p className="hero__copy">
            This UI uses MediaMTX&apos;s browser WebRTC player for sub-second playback. Each camera uses a
            single RTSP source, keeping the setup simple while still playing through WebRTC in the browser.
          </p>
        </div>

        <div className="hero__status">
          <div>
            <span className="status-label">Media server</span>
            <strong>{mediaBaseUrl}</strong>
          </div>
          <div>
            <span className="status-label">Feeds loaded</span>
            <strong>{cameras.length}</strong>
          </div>
          <div>
            <span className="status-label">Tab state</span>
            <strong>{isPageVisible ? 'Streaming' : 'Paused'}</strong>
          </div>
          <div>
            <span className="status-label">Stream mode</span>
            <strong>{showOverviewStreams ? 'All live' : 'Focus priority'}</strong>
          </div>
          <div>
            <span className="status-label">Active streams</span>
            <strong>{activeStreamCount}</strong>
          </div>
          <button
            type="button"
            className="status-toggle"
            onClick={() => setShowOverviewStreams((current) => !current)}
          >
            {showOverviewStreams ? 'Prioritize focused camera' : 'Show all cameras live'}
          </button>
        </div>
      </section>

      {loadError ? <p className="notice">{loadError}</p> : null}

      <section className="workspace">
        <div className="workspace__focus">
          <div className="panel-heading">
            <div>
              <p className="panel-heading__eyebrow">Focused view</p>
              <h2>{selectedCamera?.name ?? 'No camera selected'}</h2>
            </div>
            <p className="panel-heading__note">The selected camera uses the same stream as the grid.</p>
          </div>

          <CameraFrame
            key={`${selectedCamera?.id ?? 'none'}-${selectedCamera?.path ?? 'no-path'}`}
            path={selectedCamera?.path}
            title={selectedCamera?.name ?? 'No camera selected'}
            subtitle={selectedCamera?.group ?? 'Selected camera'}
            badge="Selected"
            active
            play={isPageVisible}
            pausedTitle="Paused"
            pausedMessage="The focused camera pauses when the browser tab is hidden."
          />
        </div>

        <div className="workspace__grid">
          <div className="panel-heading">
            <div>
              <p className="panel-heading__eyebrow">Overview grid</p>
              <h2>All cameras</h2>
            </div>
            <p className="panel-heading__note">
              {showOverviewStreams
                ? 'Every tile is streaming live. This uses more CPU and bandwidth.'
                : 'Focus priority is on. Click any tile to switch the live camera instantly.'}
            </p>
          </div>

          <div className="camera-grid">
            {cameras.map((camera) => {
              const isSelected = camera.id === selectedCamera?.id;

              return (
                <div
                  key={camera.id}
                  className={`camera-grid__item${isSelected ? ' is-selected' : ''}`}
                >
                  <CameraFrame
                    path={camera.path}
                    title={camera.name}
                    subtitle={camera.group}
                    badge={isSelected ? 'Selected' : showOverviewStreams ? 'Live' : 'Ready'}
                    active={isSelected}
                    play={isPageVisible && showOverviewStreams && !isSelected}
                    pausedTitle={isSelected ? 'Focused' : 'Preview paused'}
                    pausedMessage={
                      isSelected
                        ? 'This camera is already playing in the focused view.'
                        : 'Click to switch focus, or enable all-live mode.'
                    }
                  />
                  <button
                    type="button"
                    className="camera-grid__overlay"
                    aria-label={`Focus ${camera.name}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(camera.id)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

export default App;
