import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from pathlib import Path
from typing import Optional

SECRET_FILE = Path(__file__).resolve().parent / '.jwt_secret'


def _load_or_create_secret() -> str:
  env_secret = os.getenv('JWT_SECRET', '').strip()
  if env_secret:
    return env_secret
  if SECRET_FILE.exists():
    return SECRET_FILE.read_text(encoding='utf-8').strip()
  generated = secrets.token_hex(32)
  SECRET_FILE.write_text(generated, encoding='utf-8')
  return generated


JWT_SECRET = _load_or_create_secret()
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days


def hash_password(password: str) -> str:
  """Hash a password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
  salt = secrets.token_bytes(16)
  dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 200_000)
  return f'{salt.hex()}${dk.hex()}'


def verify_password(password: str, stored_hash: str) -> bool:
  """Verify a plaintext password against a stored PBKDF2 salt$hash string."""
  try:
    salt_hex, expected_hex = stored_hash.split('$', 1)
    salt = bytes.fromhex(salt_hex)
    actual = hashlib.pbkdf2_hmac(
        'sha256', password.encode('utf-8'), salt, 200_000
    )
    return hmac.compare_digest(actual.hex(), expected_hex)
  except Exception:
    return False


def hash_otp(phone: str, code: str) -> str:
  """Hash a 6-digit OTP bound to phone and server secret."""
  return hmac.new(
      JWT_SECRET.encode('utf-8'),
      f'{phone}:{code}'.encode('utf-8'),
      hashlib.sha256,
  ).hexdigest()


def _b64url_encode(data: bytes) -> str:
  return base64.urlsafe_b64encode(data).rstrip(b'=').decode('ascii')


def _b64url_decode(data: str) -> bytes:
  padding = '=' * (-len(data) % 4)
  return base64.urlsafe_b64decode(data + padding)


def create_access_token(user_key: str, provider: str) -> str:
  """Create an HMAC-SHA256 signed JWT access token."""
  header = _b64url_encode(
      json.dumps({'alg': 'HS256', 'typ': 'JWT'}, separators=(',', ':')).encode(
          'utf-8'
      )
  )
  now = int(time.time())
  payload = _b64url_encode(
      json.dumps(
          {
              'sub': user_key,
              'provider': provider,
              'iat': now,
              'exp': now + TOKEN_TTL_SECONDS,
          },
          separators=(',', ':'),
      ).encode('utf-8')
  )
  signing_input = f'{header}.{payload}'.encode('ascii')
  sig = _b64url_encode(
      hmac.new(JWT_SECRET.encode('utf-8'), signing_input, hashlib.sha256).digest()
  )
  return f'{header}.{payload}.{sig}'


def decode_access_token(token: str) -> Optional[dict]:
  """Verify signature and expiration of a JWT access token."""
  try:
    parts = token.split('.')
    if len(parts) != 3:
      return None
    header_b64, payload_b64, sig_b64 = parts
    signing_input = f'{header_b64}.{payload_b64}'.encode('ascii')
    expected_sig = _b64url_encode(
        hmac.new(
            JWT_SECRET.encode('utf-8'), signing_input, hashlib.sha256
        ).digest()
    )
    if not hmac.compare_digest(sig_b64, expected_sig):
      return None
    payload = json.loads(_b64url_decode(payload_b64).decode('utf-8'))
    if int(payload.get('exp', 0)) < int(time.time()):
      return None
    return payload
  except Exception:
    return None
