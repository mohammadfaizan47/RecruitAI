
import os

from dotenv import load_dotenv

load_dotenv()

# Gemini configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is missing from backend/.env")


# AWS Cognito configuration
AWS_REGION = os.getenv("AWS_REGION", "ap-south-1")
COGNITO_USER_POOL_ID = os.getenv("COGNITO_USER_POOL_ID")
COGNITO_CLIENT_ID = os.getenv("COGNITO_CLIENT_ID")

if not COGNITO_USER_POOL_ID:
    raise ValueError("COGNITO_USER_POOL_ID is missing from backend/.env")

if not COGNITO_CLIENT_ID:
    raise ValueError("COGNITO_CLIENT_ID is missing from backend/.env")


# Cognito JWT issuer
COGNITO_ISSUER = (
    f"https://cognito-idp.{AWS_REGION}.amazonaws.com/"
    f"{COGNITO_USER_POOL_ID}"
)

# Cognito public signing keys
COGNITO_JWKS_URL = f"{COGNITO_ISSUER}/.well-known/jwks.json"