import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { getAppIcon } from '../utils/ui.js';

function cleanHost(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/**
 * Renders a modern browser window mockup displaying a live website screenshot
 * with multi-provider fallback and a stylized gradient fallback if offline.
 */
export function LivePreview({
  url,
  title,
  accent = '#10b981',
  iconName = 'globe',
  compact = false,
  onInspect = null,
}) {
  const sources = useMemo(() => {
    if (!url) return [];
    const encoded = encodeURIComponent(url);
    return [
      `https://s0.wp.com/mshots/v1/${encoded}?w=1080`,
      `https://image.thum.io/get/width/1080/crop/675/noanimate/${url}`,
    ];
  }, [url]);

  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIdx(0);
    setLoaded(false);
  }, [url]);

  const Icon = getAppIcon(iconName);
  const host = cleanHost(url);
  const showFallback = idx >= sources.length;

  return (
    <div
      className={`browser-frame ${compact ? 'is-compact' : ''}`}
      style={{ '--accent': accent }}
    >
      <div className="browser-bar">
        <div className="browser-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="browser-url"
          title={`Open ${url}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Globe size={11} />
          <span>{host}</span>
          <ExternalLink size={10} />
        </a>

        <span className="live-tag">
          <span className="pulse-dot" style={{ width: 6, height: 6 }} />
          Live
        </span>
      </div>

      <div
        className="browser-viewport"
        role={onInspect ? 'button' : undefined}
        tabIndex={onInspect ? 0 : undefined}
        aria-label={onInspect ? `Inspect ${title}` : undefined}
        style={onInspect ? { cursor: 'pointer' } : undefined}
        onClick={onInspect || undefined}
        onKeyDown={
          onInspect
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onInspect();
                }
              }
            : undefined
        }
      >
        {!showFallback ? (
          <>
            {!loaded && <div className="skeleton browser-skeleton" aria-hidden="true" />}
            <img
              key={sources[idx]}
              src={sources[idx]}
              alt={`Live preview of ${title}`}
              className={`browser-img ${loaded ? 'is-loaded' : ''}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
              onError={() => {
                setLoaded(false);
                setIdx((i) => i + 1);
              }}
            />
          </>
        ) : (
          <div className="browser-fallback">
            <div className="app-cover-icon">
              <Icon size={24} />
            </div>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {host}
            </span>
          </div>
        )}
        <div className="browser-vignette" aria-hidden="true" />
      </div>
    </div>
  );
}
