"""
routes/general.py — Public routes (no auth required)
"""
from flask import Blueprint, jsonify
from datetime import datetime
from collections import Counter

from models import Internship, Skill, StudentProfile

general_bp = Blueprint('general', __name__, url_prefix='/api')


def ok(data=None, message='Success', code=200):
    return jsonify({'success': True, 'data': data, 'message': message}), code


def err(message='Error', code=400):
    return jsonify({'success': False, 'message': message}), code


# ── GET /api/internships ──────────────────────────────────────────────
@general_bp.route('/internships', methods=['GET'])
def all_internships():
    try:
        internships = Internship.query.filter_by(status='active').all()
        return ok([i.to_dict() for i in internships])
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/skills/catalog ───────────────────────────────────────────
@general_bp.route('/skills/catalog', methods=['GET'])
def skills_catalog():
    return ok({
        'technical': [
            'Python', 'JavaScript', 'TypeScript', 'Java', 'C Programming', 'C++',
            'React.js', 'Vue.js', 'Node.js', 'HTML/CSS', 'SQL', 'R Programming',
            'Machine Learning', 'TensorFlow', 'PyTorch', 'Data Analysis',
            'Arduino', 'MATLAB', 'Figma', 'Tableau', 'Power BI',
            'Docker', 'Kubernetes', 'Git', 'REST APIs', 'MongoDB',
            'PostgreSQL', 'Flutter', 'Swift', 'Kotlin',
        ],
        'soft': [
            'Communication', 'Team Leadership', 'Problem Solving',
            'Creative Thinking', 'Time Management', 'Critical Thinking',
            'Adaptability', 'Presentation Skills', 'Collaboration',
            'Emotional Intelligence', 'Negotiation',
        ],
        'domain': [
            'UI/UX Design', 'Data Science', 'Statistics', 'Finance',
            'Marketing', 'IoT', 'Cybersecurity', 'Cloud Computing',
            'Business Analytics', 'Project Management',
            'Entrepreneurship', 'Digital Marketing', 'Embedded Systems',
        ]
    })


# ── GET /api/verify/<passport_id> ────────────────────────────────────
@general_bp.route('/verify/<passport_id>', methods=['GET'])
def verify_passport(passport_id):
    """Public passport verification endpoint for QR code scanning"""
    try:
        # Extract numeric ID from format SP-XXXXX
        raw = passport_id.replace('SP-', '').lstrip('0')
        if not raw:
            return err('Invalid passport ID', 400)

        user_id = int(raw)
        student = StudentProfile.query.filter_by(user_id=user_id).first()
        if not student:
            return err('Passport not found', 404)

        verified_skills = [s.name for s in student.skills if s.verified]
        return ok({
            'valid': True,
            'passport_id': passport_id,
            'name': student.name,
            'college': student.college,
            'branch': student.branch,
            'semester': student.semester,
            'verified_skills': verified_skills,
            'verified_count': len(verified_skills),
            'passport_score': student.passport_completeness,
            'issued_at': datetime.utcnow().isoformat(),
            'nep_compliant': True,
        })
    except Exception as e:
        return err(f'Verification failed: {str(e)}', 500)


# ── GET /api/stats ────────────────────────────────────────────────────
@general_bp.route('/stats', methods=['GET'])
def platform_stats():
    """Public platform statistics for landing page"""
    try:
        from models import User, Application
        students_count     = StudentProfile.query.count()
        internships_count  = Internship.query.filter_by(status='active').count()
        skills_count       = Skill.query.filter_by(verified=True).count()
        applications_count = Application.query.count()
        return ok({
            'total_students':    students_count,
            'active_internships': internships_count,
            'verified_skills':   skills_count,
            'total_applications': applications_count,
        })
    except Exception as e:
        return err(str(e), 500)


# ── GET /api/health ───────────────────────────────────────────────────
@general_bp.route('/health', methods=['GET'])
def health():
    return ok({
        'status':    'ok',
        'timestamp': datetime.utcnow().isoformat(),
        'service':   'Skill Passport API v2.0',
        'version':   '2.0.0',
    }, 'API is running 🚀')
