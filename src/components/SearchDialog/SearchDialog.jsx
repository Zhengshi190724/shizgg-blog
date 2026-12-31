import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Clock3, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePosts } from '../../hooks/usePosts.js';
import { recordSearchQuery } from '../../utils/readingHistory.js';
import { searchPosts } from '../../utils/search.js';
import './SearchDialog.css';

const previewLimit = 8;

export default function SearchDialog({ open, onOpen, onClose }) {
  const { posts } = usePosts();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(null);
  const [indexError, setIndexError] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const results = useMemo(() => searchPosts(posts, query, index), [posts, query, index]);
  const visibleResults = expanded ? results : results.slice(0, previewLimit);
  const needsIndex = open && Boolean(query.trim()) && !index;
  const isIndexing = needsIndex && !indexError;

  useEffect(() => {
    if (!needsIndex) return undefined;
    let active = true;
    setIndexError(false);
    import('virtual:post-search-index')
      .then(({ default: content }) => {
        if (active) setIndex(content);
      })
      .catch(() => {
        if (active) setIndexError(true);
      });
    return () => { active = false; };
  }, [needsIndex]);

  useEffect(() => {
    if (!open || !query.trim() || !index) return undefined;
    const timer = window.setTimeout(() => {
      recordSearchQuery(query, results.length);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [index, open, query, results.length]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable;
      const commandK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);
      const slash = event.key === '/' && !isTyping;

      if (commandK || slash) {
        event.preventDefault();
        onOpen();
      } else if (event.key === 'Escape' && open) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpen, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const handleResultKeys = (event) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['Enter', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const links = Array.from(resultsRef.current.querySelectorAll('a'));
    if (!links.length) return;
    const fromInput = event.target === inputRef.current;
    if (event.key === 'Enter') {
      if (fromInput) {
        event.preventDefault();
        links[0].click();
      }
      return;
    }
    const current = links.indexOf(event.target);
    if (!fromInput && current < 0) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? current + 1 : fromInput ? links.length - 1 : current - 1;
    (links[next] || inputRef.current).focus();
  };

  return (
    <div className="search-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="search-dialog liquid-glass" role="dialog" aria-modal="true" aria-labelledby="search-title" onKeyDown={handleResultKeys}>
        <div className="search-dialog__header">
          <Search size={18} />
          <label id="search-title" className="sr-only" htmlFor="site-search">搜索文章</label>
          <input
            ref={inputRef}
            id="site-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setExpanded(false);
              resultsRef.current.scrollTop = 0;
            }}
            placeholder="搜索文章、标签或正文…"
            autoComplete="off"
          />
          <button type="button" onClick={onClose} aria-label="关闭搜索"><X size={17} /></button>
        </div>

        <div className="search-dialog__status">
          <span>{isIndexing ? '正在检索正文…' : query.trim() ? `${results.length} 条结果` : '最近文章'}</span>
          {needsIndex && indexError && <span role="alert">正文索引加载失败，仅匹配标题、标签和摘要</span>}
          {results.length > previewLimit && (
            <button type="button" aria-expanded={expanded} aria-controls="search-results" onClick={() => {
              setExpanded(!expanded);
              resultsRef.current.scrollTop = 0;
            }}>
              {expanded ? '收起' : '查看全部'}
            </button>
          )}
        </div>

        <div className="search-results" id="search-results" ref={resultsRef} aria-live="polite" aria-busy={isIndexing}>
          {!isIndexing && results.length === 0 ? (
            <div className="search-empty">
              <strong>没有匹配的文章</strong>
              <span>尝试更短的关键词或标签名称。</span>
            </div>
          ) : visibleResults.map((post) => (
            <Link key={post.slug} to={`/posts/${post.slug}/`} onClick={onClose}>
              <div>
                <span>{post.tags.slice(0, 2).map((tag) => `#${tag}`).join('  ')}</span>
                <strong>{post.title}</strong>
                <p>{post.excerpt}</p>
              </div>
              <span className="search-result__meta"><Clock3 size={13} /> {post.readingTime} 分钟</span>
              <ArrowUpRight className="search-result__arrow" size={18} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
