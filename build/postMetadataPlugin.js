import { resolve } from 'node:path';
import { loadPostRecords } from './postData.js';
import { normalizeSearchText } from '../src/utils/search.js';

const PUBLIC_ID = 'virtual:post-metadata';
const RESOLVED_ID = `\0${PUBLIC_ID}`;
const SEARCH_ID = 'virtual:post-search-index';
const RESOLVED_SEARCH_ID = `\0${SEARCH_ID}`;

export function postMetadataPlugin() {
  let contentDir;

  return {
    name: 'blog-post-metadata',
    configResolved(config) {
      contentDir = resolve(config.root, 'src/content');
    },
    resolveId(id) {
      if (id === SEARCH_ID) return RESOLVED_SEARCH_ID;
      return id === PUBLIC_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id === RESOLVED_SEARCH_ID) {
        const published = loadPostRecords(contentDir, { includeContent: true });
        const index = Object.fromEntries(published.map(({ slug, content }) => [slug, normalizeSearchText(content)]));
        return `export default ${JSON.stringify(index)};`;
      }
      if (id !== RESOLVED_ID) return null;
      return `export default ${JSON.stringify(loadPostRecords(contentDir))};`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(contentDir) || !file.endsWith('.md')) return;
      for (const id of [RESOLVED_ID, RESOLVED_SEARCH_ID]) {
        const module = server.moduleGraph.getModuleById(id);
        if (module) server.moduleGraph.invalidateModule(module);
      }
      server.ws.send({ type: 'full-reload' });
    },
  };
}
