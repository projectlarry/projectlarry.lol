import { useEffect, useState } from 'react';
import { defaultProjects, defaultContent } from '@/data/defaults';
import { supabase } from '@/lib/supabase';

export function usePortfolioData() {
  const [projects, setProjects] = useState(defaultProjects);
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }

      const [projectResult, contentResult] = await Promise.all([
        supabase.from('projects').select('*').order('position'),
        supabase.from('site_content').select('data').eq('id', 1).maybeSingle()
      ]);

      if (!active) return;

      if (!projectResult.error && projectResult.data?.length) {
        setProjects(projectResult.data);
      }

      if (!contentResult.error && contentResult.data?.data) {
        setContent({ ...defaultContent, ...contentResult.data.data });
      }

      setLoading(false);
    }

    load();
    return () => { active = false; };
  }, []);

  return { projects, content, loading };
}
