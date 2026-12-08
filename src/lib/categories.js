// Featured first, then each category together (in the order they first appear), then the rest.
export function groupProjects(projects, categories = {}, featuredId) {
  const names = [...new Set(projects.map((p) => categories[p.id]).filter(Boolean))];
  const label = (p) => {
    if (!names.length) return null;
    if (p.id === featuredId) return 'Featured';
    return categories[p.id] || 'Other';
  };
  const rank = (p) => {
    if (p.id === featuredId) return -1;
    const i = names.indexOf(categories[p.id]);
    return i < 0 ? names.length : i;
  };
  return [...projects].sort((a, b) => rank(a) - rank(b)).map((p) => ({ ...p, group: label(p) }));
}
