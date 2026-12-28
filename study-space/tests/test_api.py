import sys

from api.main import _import_engine


def test_import_engine_does_not_require_optional_agent(monkeypatch):
    monkeypatch.setitem(sys.modules, "agent", None)

    process_quiz_input, get_recommendations = _import_engine()

    assert callable(process_quiz_input)
    assert callable(get_recommendations)
