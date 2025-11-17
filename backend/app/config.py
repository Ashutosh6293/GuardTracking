import os
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(dotenv_path=Path(__file__).parents[1] / '.env')

APP_HOST = os.getenv('APP_HOST', '127.0.0.1')
APP_PORT = int(os.getenv('APP_PORT', 8000))

DB_HOST = os.getenv('DB_HOST', 'localhost')
DB_PORT = int(os.getenv('DB_PORT', 3306))
DB_USER = os.getenv('DB_USER', 'root')
DB_PASS = os.getenv('DB_PASS', '')
DB_NAME = os.getenv('DB_NAME', 'guard_patroling')

JWT_SECRET = os.getenv('JWT_SECRET', 'change_this_jwt_secret')
HMAC_SECRET = os.getenv('HMAC_SECRET', 'change_this_hmac_secret')

QR_OUTPUT_DIR = os.getenv('QR_OUTPUT_DIR', './app/static/qrcodes')
