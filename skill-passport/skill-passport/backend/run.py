"""
run.py — Entry point to start the Flask backend server
"""
from app import create_app

app = create_app()

if __name__ == '__main__':
    print("Starting Skill Passport Backend on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
