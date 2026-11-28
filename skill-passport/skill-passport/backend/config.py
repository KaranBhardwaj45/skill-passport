"""
config.py — Application configuration
Development + Production (Render) support
"""
import os
from datetime import timedelta


class Config:
    # ── Security ────────────────────────────────────────────────────────
    SECRET_KEY     = os.environ.get('SECRET_KEY',     'sp-secret-key-skillpassport-2024-production')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'sp-jwt-secret-skillpassport-2024-production')

    # ── Database ─────────────────────────────────────────────────────────
    # On Render free tier: SQLite (persistent disk not included on free plan,
    # but fine for demo — data resets on redeploy which is acceptable)
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL',
        f"sqlite:///{os.path.join(BASE_DIR, 'instance', 'skillpassport.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
        'pool_recycle':  300,
    }

    # ── JWT ──────────────────────────────────────────────────────────────
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME    = 'Authorization'
    JWT_HEADER_TYPE    = 'Bearer'

    # ── CORS ─────────────────────────────────────────────────────────────
    # Allow all origins (Netlify URL added dynamically via env var)
    _frontend_url = os.environ.get('FRONTEND_URL', '')
    CORS_ORIGINS = [
        'http://localhost:8080', 'http://127.0.0.1:8080',
        'http://localhost:3000', 'http://127.0.0.1:3000',
        'http://localhost:5500', 'http://127.0.0.1:5500',
        'http://localhost:5173', 'http://127.0.0.1:5173',
        'null',  # file:// protocol
        '*',     # allow all (needed for Netlify — refine after deploy)
    ]
    if _frontend_url:
        CORS_ORIGINS.append(_frontend_url)

    # ── App ──────────────────────────────────────────────────────────────
    DEBUG            = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    JSON_SORT_KEYS   = False
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB max upload


class ProductionConfig(Config):
    DEBUG = False


class DevelopmentConfig(Config):
    DEBUG = True


# Pick config based on FLASK_ENV env var
config_map = {
    'production':  ProductionConfig,
    'development': DevelopmentConfig,
}
