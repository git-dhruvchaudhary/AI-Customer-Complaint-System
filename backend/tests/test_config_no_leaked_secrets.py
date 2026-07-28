"""
Regression test: config.py must never ship a real API key or JWT secret
as a hardcoded default. This repo previously had a live Groq key committed
directly in Settings() defaults -- this test exists so that regression
can't silently reappear.
"""

import importlib


def test_groq_api_key_default_is_blank(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    from app.utils import config as config_module
    importlib.reload(config_module)

    assert config_module.settings.GROQ_API_KEY == "", (
        "GROQ_API_KEY must default to empty -- never hardcode a real key "
        "in source. Set it via a git-ignored .env file instead."
    )
    assert not config_module.settings.GROQ_API_KEY.startswith("gsk_"), (
        "A real-looking Groq key must not be committed as a default value."
    )
    assert "CHANGE-ME" in config_module.settings.JWT_SECRET_KEY, (
        "JWT_SECRET_KEY default should be an obvious placeholder, not a "
        "usable-looking secret."
    )
