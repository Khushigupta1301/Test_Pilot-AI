"""Transparent baseline algorithms used by the TestPilot AI demo."""
from math import sqrt
from typing import Any

def risk_features_to_score(features: dict[str, float]) -> tuple[float, str, str]:
    """Return a demo risk score. It is not calibrated production probability."""
    try:
        from sklearn.ensemble import RandomForestClassifier
        import numpy as np
        # Tiny synthetic teaching set: useful for demonstrating an ML pipeline,
        # not suitable for scientific conclusions or real-world deployment.
        X = np.array([
            [2, 1, 1, 0.02, 0.01],
            [8, 2, 2, 0.05, 0.02],
            [25, 5, 4, 0.15, 0.08],
            [70, 12, 9, 0.35, 0.20],
            [120, 20, 15, 0.50, 0.30],
            [4, 1, 1, 0.01, 0.00],
            [45, 8, 6, 0.25, 0.12],
            [15, 3, 2, 0.10, 0.05],
            [90, 16, 11, 0.42, 0.25],
            [30, 4, 3, 0.18, 0.10],
        ], dtype=float)
        y = np.array([0,0,1,1,1,0,1,0,1,1])
        model = RandomForestClassifier(n_estimators=80, random_state=42, class_weight="balanced")
        model.fit(X, y)
        row = np.array([[features.get("changed_lines", 0), features.get("changed_methods", 0),
                         features.get("complexity", 0), features.get("historical_failure_rate", 0),
                         features.get("dependency_impact", 0)]], dtype=float)
        score = float(model.predict_proba(row)[0][1])
        source = "RandomForest demo model (synthetic training data)"
    except Exception:
        score = min(0.98, max(0.03,
            0.12 + features.get("changed_lines", 0) / 220
            + features.get("changed_methods", 0) * 0.025
            + features.get("complexity", 0) * 0.012
            + features.get("historical_failure_rate", 0) * 0.45
            + features.get("dependency_impact", 0) * 0.25))
        source = "Deterministic fallback score"
    band = "High" if score >= 0.67 else "Medium" if score >= 0.35 else "Low"
    return round(score, 3), band, source

def prioritize_tests(tests: list[dict[str, Any]], coverage_available: bool = True) -> list[dict[str, Any]]:
    """Rank tests by changed-code coverage, past failures and duration-aware utility."""
    ranked = []
    for test in tests:
        coverage = float(test.get("changed_code_coverage", 0))
        failures = float(test.get("historical_failures", 0))
        duration = max(float(test.get("duration_seconds", 1)), 0.1)
        score = 0.0 if not coverage_available else (coverage * 0.65 + min(failures / 5, 1) * 0.25 + (1 / duration) * 0.10)
        ranked.append({**test, "priority_score": round(score, 3),
                       "selection_note": ("Coverage, history and duration" if coverage_available else "Coverage unavailable: conservative full-suite fallback")})
    ranked.sort(key=lambda x: x["priority_score"], reverse=True)
    if not coverage_available:
        for item in ranked:
            item["priority_score"] = 1.0
    return ranked

def ochiai_score(ef: int, ep: int, nf: int) -> float:
    """Ochiai suspiciousness: ef / sqrt((ef + ep) * (ef + nf))."""
    denominator = sqrt((ef + ep) * (ef + nf))
    return round(ef / denominator, 4) if denominator else 0.0

def localize(locations: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result = []
    for loc in locations:
        score = ochiai_score(int(loc.get("ef", 0)), int(loc.get("ep", 0)), int(loc.get("nf", 0)))
        result.append({**loc, "suspiciousness": score})
    result.sort(key=lambda x: x["suspiciousness"], reverse=True)
    for idx, item in enumerate(result, 1):
        item["rank"] = idx
    return result
