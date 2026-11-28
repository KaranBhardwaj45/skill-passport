# gunicorn.conf.py — Production server configuration
import os

# Workers = (2 × CPU cores) + 1, capped at 4 for free tier
workers    = int(os.environ.get('WEB_CONCURRENCY', 2))
threads    = 2
bind       = f"0.0.0.0:{os.environ.get('PORT', '5000')}"
worker_class = 'gthread'
timeout    = 120
keepalive  = 5
accesslog  = '-'
errorlog   = '-'
loglevel   = 'info'
