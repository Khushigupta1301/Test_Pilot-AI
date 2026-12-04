import { useEffect } from 'react';
import legacyStylesUrl from './styles.css?url';

export default function LegacySurface({ children }) {
  useEffect(() => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = legacyStylesUrl;
    document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  }, []);

  return children;
}
