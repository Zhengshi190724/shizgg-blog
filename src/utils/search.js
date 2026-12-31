export function normalizeSearchText(value) {
  return value.toLocaleLowerCase('zh-CN').replace(/\s+/g, ' ').trim();
}

export function searchPosts(posts, query, index) {
  const terms = normalizeSearchText(query).split(' ');
  if (!terms[0]) return posts.slice(0, 5);

  return posts.map((post) => {
    const title = normalizeSearchText(post.title);
    const tags = normalizeSearchText(post.tags.join(' '));
    const excerpt = normalizeSearchText(post.excerpt);
    const body = index?.[post.slug] || '';
    let score = 0;
    for (const term of terms) {
      let match = 0;
      if (title === term) match += 20;
      if (title.startsWith(term)) match += 12;
      if (title.includes(term)) match += 8;
      if (tags.includes(term)) match += 6;
      if (excerpt.includes(term)) match += 3;
      if (body.includes(term)) match += 1;
      if (!match) return null;
      score += match;
    }
    return { post, score };
  })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || new Date(b.post.date) - new Date(a.post.date))
    .map(({ post }) => post);
}
