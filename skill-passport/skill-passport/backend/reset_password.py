"""
reset_password.py — Utility script to reset any user's password
Usage:  python reset_password.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from app import create_app
from models import db, User
from werkzeug.security import generate_password_hash

app = create_app()

with app.app_context():
    print("\n=== SkillPassport Password Reset ===\n")
    print("All registered accounts:")
    users = User.query.all()
    for u in users:
        print(f"  [{u.id}] {u.email}  ({u.role})")

    print()
    email = input("Enter email to reset password: ").strip().lower()
    user = User.query.filter_by(email=email).first()

    if not user:
        print(f"ERROR: No account found with email '{email}'")
        sys.exit(1)

    new_pass = input(f"Enter new password for {email}: ").strip()
    if len(new_pass) < 6:
        print("ERROR: Password must be at least 6 characters")
        sys.exit(1)

    confirm = input("Confirm new password: ").strip()
    if new_pass != confirm:
        print("ERROR: Passwords do not match")
        sys.exit(1)

    user.password_hash = generate_password_hash(new_pass)
    db.session.commit()
    print(f"\nSUCCESS: Password updated for {email}")
    print(f"You can now login with: {email} / {new_pass}\n")
