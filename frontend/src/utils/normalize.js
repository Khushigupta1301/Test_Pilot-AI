// The backend contract is flexible on purpose: these helpers read the most common
// field names and never invent data. Anything missing stays null / [] and the UI
// shows "—" or an empty state instead of a made-up value.
import { levelFromScore, normalizeLevel } from './format';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function pick(obj, paths) {
  if (!obj) return undefined;
  for (const p of paths) {
    const v = p.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

export const toNum = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

const countOf = (v) => (Array.isArray(v) ? v.length : toNum(v));

function normalizeScore(v) {
  const n = toNum(v);
  if (n === null) return null;
  // some APIs return 0..1 fractions; the UI always shows 0..100
  return n > 0 && n <= 1 && !Number.isInteger(n) ? Math.round(n * 1000) / 10 : n;
}

export function normalizeFile(item, kind = null) {
  if (typeof item === 'string') return { path: item, kind, linesAdded: null, linesRemoved: null, risk: null, riskScore: null, reason: null };
  if (!isObj(item)) return { path: '(unknown)', kind, linesAdded: null, linesRemoved: null, risk: null, riskScore: null, reason: null };
  const riskRaw = pick(item, ['risk_level', 'risk', 'severity']);
  return {
    path: pick(item, ['path', 'file', 'file_path', 'filename', 'name']) ?? '(unknown)',
    kind: pick(item, ['change_type', 'status', 'kind', 'type']) ?? kind,
    linesAdded: toNum(pick(item, ['lines_added', 'added_lines', 'added', 'additions'])),
    linesRemoved: toNum(pick(item, ['lines_removed', 'deleted_lines', 'removed', 'deletions'])),
    risk: normalizeLevel(riskRaw),
    riskScore: normalizeScore(pick(item, ['risk_score', 'score'])),
    reason: pick(item, ['reason', 'description', 'summary']) ?? null,
  };
}

function fileList(v, kind) {
  return Array.isArray(v) ? v.map((x) => normalizeFile(x, kind)) : [];
}

function normalizeFactors(v) {
  if (!v) return [];
  if (Array.isArray(v)) {
    return v.map((f) => {
      if (typeof f === 'string') return { name: f, score: null, description: null };
      return {
        name: pick(f, ['name', 'factor', 'title', 'type']) ?? 'Factor',
        score: toNum(pick(f, ['score', 'weight', 'impact', 'value', 'contribution'])),
        description: pick(f, ['description', 'reason', 'details', 'message']) ?? null,
      };
    });
  }
  if (isObj(v)) {
    return Object.entries(v).map(([name, val]) => {
      if (isObj(val)) {
        return {
          name,
          score: toNum(pick(val, ['score', 'weight', 'impact', 'value'])),
          description: pick(val, ['description', 'reason', 'details']) ?? null,
        };
      }
      const n = toNum(val);
      return { name, score: n, description: n === null && typeof val === 'string' ? val : null };
    });
  }
  return [];
}

function normalizeLocations(v) {
  if (!Array.isArray(v)) return [];
  return v.map((l) => {
    if (typeof l === 'string') return { file: null, line: null, reason: l, snippet: null, severity: null };
    const location = pick(l, ['location']);
    const locationMatch = typeof location === 'string' ? location.match(/^(.*):(\d+)$/) : null;
    const line = pick(l, ['line', 'line_number', 'lines', 'line_range', 'start_line']);
    return {
      file: pick(l, ['file', 'path', 'file_path', 'filename']) ?? locationMatch?.[1] ?? null,
      line: Array.isArray(line) ? line.join('–') : line ?? locationMatch?.[2] ?? null,
      reason: pick(l, ['reason', 'description', 'message', 'summary', 'evidence']) ?? null,
      snippet: pick(l, ['snippet', 'code', 'code_snippet']) ?? null,
      severity: normalizeLevel(pick(l, ['severity', 'risk_level', 'risk', 'priority'])),
    };
  });
}

function normalizeRecommendations(v) {
  if (!Array.isArray(v)) return [];
  return v.map((t, i) => {
    if (typeof t === 'string') {
      return { id: i, testCase: t, priority: null, score: null, reason: null, file: null, action: null };
    }
    return {
      id: i,
      testCase: pick(t, ['test_case', 'name', 'test', 'title', 'test_name']) ?? '(unnamed test)',
      priority: normalizeLevel(pick(t, ['priority', 'severity', 'risk_level'])),
      score: toNum(pick(t, ['priority_score', 'score'])),
      reason: pick(t, ['reason', 'rationale', 'description', 'selection_note']) ?? null,
      file: pick(t, ['related_file', 'file', 'path', 'file_path', 'target_file', 'source_file']) ?? null,
      action: pick(t, ['suggested_action', 'action', 'recommendation', 'next_step']) ?? null,
    };
  });
}

export function normalizeAnalysis(rawIn) {
  if (!isObj(rawIn)) return null;
  const inner = [rawIn.analysis, rawIn.result, rawIn.data].find(isObj);
  const src = inner ? { ...rawIn, ...inner } : rawIn;

  const addedRaw = pick(src, ['added_files', 'files.added', 'summary.added_files', 'changes.added', 'diff.added']);
  const deletedRaw = pick(src, ['deleted_files', 'files.deleted', 'summary.deleted_files', 'changes.deleted', 'diff.deleted']);
  const modifiedRaw = pick(src, ['modified_files', 'files.modified', 'summary.modified_files', 'changes.modified', 'diff.modified']);
  const changedRaw = pick(src, ['changed_files', 'files.changed', 'summary.changed_files', 'changes.changed', 'total_changed_files']);

  const changed = Array.isArray(changedRaw) ? fileList(changedRaw) : [];
  const byKind = (kind) => changed.filter((file) => String(file.kind ?? '').toLowerCase().startsWith(kind));
  const added = Array.isArray(addedRaw) ? fileList(addedRaw, 'added') : byKind('add');
  const deleted = Array.isArray(deletedRaw) ? fileList(deletedRaw, 'deleted') : byKind('del');
  const modified = Array.isArray(modifiedRaw) ? fileList(modifiedRaw, 'modified') : byKind('mod');
  if (!changed.length) changed.push(...added, ...modified, ...deleted);

  const addedCount = countOf(addedRaw);
  const deletedCount = countOf(deletedRaw);
  const modifiedCount = countOf(modifiedRaw);
  let changedCount = countOf(changedRaw);
  if (changedCount === null && [addedCount, deletedCount, modifiedCount].some((n) => n !== null)) {
    changedCount = (addedCount ?? 0) + (deletedCount ?? 0) + (modifiedCount ?? 0);
  }

  const riskScore = normalizeScore(pick(src, ['risk_score', 'risk.score', 'summary.risk_score', 'score']));
  const riskLevel =
    normalizeLevel(pick(src, ['risk_level', 'risk.level', 'risk.band', 'summary.risk_level', 'level'])) ?? levelFromScore(riskScore);

  const recs = normalizeRecommendations(
    pick(src, ['test_recommendations', 'recommended_tests', 'recommendations', 'tests']),
  );

  return {
    id: pick(src, ['analysis_id', 'id', '_id']) ?? null,
    name: pick(src, ['project_name', 'name', 'project', 'title']) ?? null,
    originalName: pick(src, ['original_project_name', 'original_filename', 'original_name']) ?? null,
    modifiedName: pick(src, ['modified_project_name', 'modified_filename', 'modified_name']) ?? null,
    createdAt: pick(src, ['created_at', 'analysis_date', 'analyzed_at', 'timestamp', 'date']) ?? null,
    status: pick(src, ['status', 'state']) ?? null,
    counts: {
      changed: changedCount,
      added: addedCount ?? (Array.isArray(changedRaw) ? added.length : null),
      deleted: deletedCount ?? (Array.isArray(changedRaw) ? deleted.length : null),
      modified: modifiedCount ?? (Array.isArray(changedRaw) ? modified.length : null),
      linesAdded: toNum(pick(src, ['lines_added', 'summary.lines_added', 'stats.lines_added', 'total_lines_added', 'lines.added', 'additions']))
        ?? (changed.length && changed.every((file) => file.linesAdded !== null) ? changed.reduce((total, file) => total + file.linesAdded, 0) : null),
      linesRemoved: toNum(pick(src, ['lines_removed', 'summary.lines_removed', 'stats.lines_removed', 'total_lines_removed', 'lines.removed', 'deletions']))
        ?? (changed.length && changed.every((file) => file.linesRemoved !== null) ? changed.reduce((total, file) => total + file.linesRemoved, 0) : null),
    },
    files: { changed, added, deleted, modified },
    riskScore,
    riskLevel,
    riskFactors: normalizeFactors(pick(src, ['risk_factors', 'risk.factors', 'factors'])),
    affectedFiles: fileList(pick(src, ['affected_files', 'risk.affected_files', 'high_risk_files']) ?? changedRaw),
    suspicious: normalizeLocations(
      pick(src, ['suspicious_code_locations', 'suspicious_locations', 'suspicious_code', 'suspicious', 'hotspots', 'bug_locations', 'localization']),
    ),
    recommendations: recs,
    testsCount: recs.length || toNum(pick(src, ['tests_recommended', 'recommended_tests_count'])),
    raw: rawIn,
  };
}

export function normalizeAnalysisList(raw) {
  const list = Array.isArray(raw) ? raw : pick(raw, ['analyses', 'items', 'results', 'data', 'history']);
  return Array.isArray(list) ? list.map(normalizeAnalysis).filter(Boolean) : [];
}

function normalizeDistribution(v) {
  if (!v) return null;
  const out = { Low: 0, Medium: 0, High: 0 };
  let found = false;
  const add = (label, count) => {
    const lvl = normalizeLevel(String(label));
    const n = toNum(count);
    if (lvl && n !== null) {
      out[lvl] += n;
      found = true;
    }
  };
  if (Array.isArray(v)) {
    v.forEach((d) => add(pick(d, ['level', 'risk_level', 'name', 'label']), pick(d, ['count', 'value', 'total'])));
  } else if (isObj(v)) {
    Object.entries(v).forEach(([k, val]) => add(k, val));
  }
  return found ? out : null;
}

export function distributionFromAnalyses(list) {
  const out = { Low: 0, Medium: 0, High: 0 };
  let found = false;
  list.forEach((a) => {
    if (a.riskLevel) {
      out[a.riskLevel] += 1;
      found = true;
    }
  });
  return found ? out : null;
}

export function normalizeDashboard(rawIn) {
  if (!isObj(rawIn)) return null;
  const src = isObj(rawIn.data) ? { ...rawIn, ...rawIn.data } : rawIn;
  const recentRaw = pick(src, ['recent_analyses', 'recent', 'latest_analyses', 'analyses']);
  const recent = Array.isArray(recentRaw) ? recentRaw.map(normalizeAnalysis).filter(Boolean) : [];
  const backendDist = normalizeDistribution(pick(src, ['risk_distribution', 'distribution', 'risk_levels']));

  return {
    totals: {
      analyses: toNum(pick(src, ['total_analyses', 'totals.total_analyses', 'stats.total_analyses', 'analyses_total'])),
      highRisk: toNum(pick(src, ['high_risk_changes', 'high_risk_analyses', 'high_risk_count', 'high_risk'])),
      files: toNum(pick(src, ['files_analyzed', 'total_files_analyzed', 'total_files'])),
      tests: toNum(pick(src, ['tests_recommended', 'total_tests_recommended', 'recommended_tests'])),
    },
    recent,
    distribution: backendDist ?? distributionFromAnalyses(recent),
    distributionDerived: !backendDist,
  };
}
