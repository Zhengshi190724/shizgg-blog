import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ListTree } from 'lucide-react';
import './TableOfContents.css';

function TocLinks({ headings, activeId }) {
  return (
    <ol className="toc-list">
      {headings.map((heading) => (
        <li key={heading.id} className={`toc-item toc-item--level-${heading.level}`}>
          <Link
            className={activeId === heading.id ? 'is-active' : ''}
            aria-current={activeId === heading.id ? 'location' : undefined}
            to={`#${heading.id}`}
            onClick={(event) => {
              const details = event.currentTarget.closest('details');
              if (details) details.open = false;
            }}
          >
            <span>{heading.text}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function TableOfContents({ headings, ready, mobile = false }) {
  const [activeId, setActiveId] = useState(headings[0]?.id || '');

  useEffect(() => {
    if (!ready) return undefined;
    const elements = headings
      .map(({ id }) => document.getElementById(id))
      .filter(Boolean);
    if (elements.length === 0) return undefined;

    const update = () => {
      const current = elements.findLast((el) => el.getBoundingClientRect().top <= 120);
      setActiveId((current || elements[0]).id);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headings, ready]);

  if (headings.length === 0) return null;

  if (mobile) {
    return (
      <details className="toc-mobile liquid-glass">
        <summary>
          <span><ListTree size={16} /> 文章目录</span>
          <ChevronDown size={16} />
        </summary>
        <TocLinks headings={headings} activeId={activeId} />
      </details>
    );
  }

  return (
    <aside className="toc-desktop" aria-label="文章目录">
      <div className="toc-heading"><ListTree size={15} /> ON THIS PAGE</div>
      <TocLinks headings={headings} activeId={activeId} />
    </aside>
  );
}
