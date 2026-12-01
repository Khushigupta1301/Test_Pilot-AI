from app.algorithms import ochiai_score, localize, prioritize_tests

def test_ochiai_known_values():
    assert ochiai_score(3, 1, 2) > 0

def test_localization_sorted_descending():
    ranked = localize([
        {"location": "a", "ef": 1, "ep": 4, "nf": 3},
        {"location": "b", "ef": 3, "ep": 1, "nf": 2},
    ])
    assert ranked[0]["location"] == "b"
    assert ranked[0]["rank"] == 1

def test_missing_coverage_falls_back_conservatively():
    ranked = prioritize_tests([{"test_name": "A"}, {"test_name": "B"}], coverage_available=False)
    assert all(x["priority_score"] == 1.0 for x in ranked)
