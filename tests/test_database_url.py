"""Адрес базы из панели Timeweb должен открываться драйвером из requirements.txt."""
import os

os.environ.setdefault("DATABASE_URL", "sqlite://")

from sqlalchemy import create_engine  # noqa: E402

from app.main import _with_driver  # noqa: E402


def test_postgres_url_uses_installed_driver():
    for url in ("postgresql://u:p@h:5432/default_db?sslmode=require", "postgres://u:p@h:5432/default_db?sslmode=require"):
        fixed = _with_driver(url)
        assert fixed == "postgresql+psycopg2://u:p@h:5432/default_db?sslmode=require"
        assert create_engine(fixed).driver == "psycopg2"


def test_other_urls_are_untouched():
    for url in ("sqlite://", "sqlite:///./sozdatel.db", "postgresql+psycopg2://u:p@h/x"):
        assert _with_driver(url) == url
