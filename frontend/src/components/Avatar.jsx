import { useEffect, useMemo, useState } from 'react';

/**
 * Image with an ordered fallback chain. Tries each source in turn on load error and
 * finally renders initials, so the profile photo never appears broken or empty.
 */
export function Avatar({ sources = [], alt = '', initials = '?', className = '' }) {
  const key = sources.filter(Boolean).join('|');
  const list = useMemo(() => Array.from(new Set(key ? key.split('|') : [])), [key]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIndex(0);
    setLoaded(false);
  }, [key]);

  if (index >= list.length) {
    return (
      <span className={`avatar-fallback ${className}`} role="img" aria-label={alt}>
        {initials}
      </span>
    );
  }

  return (
    <img
      key={list[index]}
      src={list[index]}
      alt={alt}
      className={`avatar-img ${loaded ? 'is-loaded' : ''} ${className}`}
      referrerPolicy="no-referrer"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        setLoaded(false);
        setIndex((i) => i + 1);
      }}
    />
  );
}
