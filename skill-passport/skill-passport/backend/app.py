"""
app.py — Flask application factory for Skill Passport Platform
"""
import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import Config
from models import db


def create_app(config_class=None):
    # Pick config: explicit arg → env var → default dev
    if config_class is None:
        from config import config_map
        env = os.environ.get('FLASK_ENV', 'development')
        config_class = config_map.get(env, Config)

    app = Flask(__name__)
    app.config.from_object(config_class)

    # ── Ensure instance/ folder exists (SQLite needs it) ─────────────
    instance_path = os.path.join(os.path.dirname(__file__), 'instance')
    os.makedirs(instance_path, exist_ok=True)

    # ── Extensions ────────────────────────────────────────────────────
    db.init_app(app)
    JWTManager(app)

    # ── CORS ──────────────────────────────────────────────────────────
    CORS(app, resources={
        r"/api/*": {
            "origins": app.config.get('CORS_ORIGINS', ['*']),
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Authorization", "Content-Type"],
            "supports_credentials": False,
        }
    })

    # ── Blueprints ────────────────────────────────────────────────────
    from routes.auth     import auth_bp
    from routes.student  import student_bp
    from routes.college  import college_bp
    from routes.industry import industry_bp
    from routes.general  import general_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(college_bp)
    app.register_blueprint(industry_bp)
    app.register_blueprint(general_bp)

    # ── Root health check ─────────────────────────────────────────────
    @app.route('/')
    def root():
        return jsonify({
            'success': True,
            'message': '🚀 SkillPassport API v2.0 — Backend is live!',
            'docs': '/api/health',
        })

    @app.route('/api/health')
    def health():
        from datetime import datetime
        return jsonify({
            'success':   True,
            'status':    'ok',
            'message':   'SkillPassport API v2.0 is running 🚀',
            'timestamp': datetime.utcnow().isoformat(),
            'version':   '2.0.0',
        })

    # ── Error handlers ────────────────────────────────────────────────
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({'success': False, 'message': 'Route not found'}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({'success': False, 'message': 'Method not allowed'}), 405

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({'success': False, 'message': 'Internal server error'}), 500

    # ── Create tables & seed demo data ────────────────────────────────
    with app.app_context():
        db.create_all()
        import seed_data
        seed_data.seed_database(app, db)

    return app
