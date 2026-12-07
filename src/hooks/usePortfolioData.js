import { defaultProjects, defaultContent } from '@/data/defaults';

// The portfolio is intentionally static so it can run without Base44 or a database.
export function usePortfolioData() {
  return { projects: defaultProjects, content: defaultContent, loading: false };
}
