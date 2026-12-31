import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { articleHeadingId } from '../../utils/markdownHtml.js';

function findTarget(hash) {
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // A malformed escape can still be a literal fragment.
  }
  return document.getElementById(id) || document.getElementById(articleHeadingId(id));
}

export default function RouteScroll() {
  const { key, hash } = useLocation();
  const navigation = useNavigationType();
  const positions = useRef(new Map());

  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => { history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const saved = navigation === 'POP' ? positions.current.get(key) : undefined;
    const main = document.querySelector('main');
    let observer;
    let restored = false;

    function restore() {
      // Routes are lazy, and the article body arrives in a separate chunk.
      if ((hash || saved) && main.querySelector('.post-content-state[role="status"]')) {
        observer ??= new MutationObserver(restore);
        observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['role'] });
        return;
      }
      observer?.disconnect();
      const target = saved == null && hash && findTarget(hash);
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo({ top: saved ?? 0, behavior: 'instant' });
      restored = true;
    }

    const frame = requestAnimationFrame(restore);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      if (restored) positions.current.set(key, window.scrollY);
    };
  }, [key, hash, navigation]);

  return null;
}
