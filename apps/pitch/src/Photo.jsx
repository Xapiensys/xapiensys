import { memo, useEffect, useState } from 'react';
import { fallback, photos } from './data';

// Show local art immediately. Only replace it once the client's file is decoded.
const loaded = new Map();
const decoded = new Set();
function loadPhoto(url) {
  if (loaded.has(url)) return loaded.get(url);
  const promise = new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => finish(false), 4000);
    function finish(ok) {
      clearTimeout(timer);
      img.onerror = img.onload = null;
      if (!ok) img.removeAttribute('src');
      else decoded.add(url);
      resolve(ok);
    }
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => finish(false);
    img.onload = () =>
      img.decode().then(
        () => finish(true),
        () => finish(false),
      );
    img.src = url;
  });
  if (loaded.size >= 16) {
    const oldest = loaded.keys().next().value;
    loaded.delete(oldest);
    decoded.delete(oldest);
  }
  loaded.set(url, promise);
  return promise;
}
export function useClientPhotos(c) {
  useEffect(() => {
    for (const key of photos) if (c[key]) loadPhoto(c[key]);
  }, [c]);
}
export const Photo = memo(function Photo({ c, index = 0, preview = false, decorative = false }) {
  const src = c[photos[index]]?.trim();
  const [state, setState] = useState(() => (decoded.has(src) ? { src, ok: true } : null));
  useEffect(() => {
    if (!src || !/^https?:\/\//i.test(src)) return;
    let active = true;
    const timer = setTimeout(
      () =>
        loadPhoto(src).then((ok) => {
          if (active) setState({ src, ok });
        }),
      preview ? 250 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [src, preview]);
  const ready = state?.src === src && state?.ok;
  return (
    <>
      <img
        src={ready ? src : fallback(c, index)}
        referrerPolicy="no-referrer"
        alt={preview || decorative ? '' : c.negocio}
        decoding="async"
        onError={() => {
          if (ready) setState({ src, ok: false });
        }}
      />
      {preview && src && !ready && (
        <span className="photoStatus">{state?.src === src ? 'Muestra' : 'Cargando'}</span>
      )}
    </>
  );
});
