import { useEffect, useMemo } from 'react';
import { getAnalyses, getAnalysis } from '../api';
import { useApp } from '../context/AppContext';
import { normalizeAnalysis, normalizeAnalysisList } from '../utils/normalize';
import { useAsync } from './useAsync';

// Resolves which analysis an analysis-scoped page should show:
// route param -> last selected -> most recent in the backend list.
export function useSelectedAnalysis(paramId) {
  const { selectedId, setSelectedId, lastCompare } = useApp();

  const list = useAsync(async () => normalizeAnalysisList(await getAnalyses()), []);
  const items = list.data ?? [];

  const effectiveId = useMemo(() => {
    if (paramId) return paramId;
    if (selectedId) return selectedId;
    return items[0]?.id ?? null;
  }, [paramId, selectedId, items]);

  useEffect(() => {
    if (paramId && paramId !== selectedId && paramId !== 'latest') setSelectedId(paramId);
  }, [paramId, selectedId, setSelectedId]);

  const useInline = effectiveId === 'latest' && lastCompare;

  const detail = useAsync(async () => {
    if (useInline) return normalizeAnalysis(lastCompare);
    if (!effectiveId || effectiveId === 'latest') return null;
    return normalizeAnalysis(await getAnalysis(effectiveId));
  }, [effectiveId, useInline]);

  return {
    id: effectiveId,
    analysis: detail.data,
    loading: detail.loading || (!effectiveId && list.loading),
    error: detail.error || (!effectiveId ? list.error : null),
    reload: () => {
      list.reload();
      detail.reload();
    },
    items,
    listLoading: list.loading,
    listError: list.error,
    hasAny: items.length > 0 || Boolean(useInline),
  };
}
