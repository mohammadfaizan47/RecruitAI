import jwt

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from jwt.exceptions import PyJWKClientError, PyJWTError

from app.core.config import (
    COGNITO_CLIENT_ID,
    COGNITO_ISSUER,
    COGNITO_JWKS_URL,
)


# Read Bearer tokens from the Authorization header.
bearer_scheme = HTTPBearer(auto_error=False)

# Cognito publishes its public signing keys through this JWKS endpoint.
jwks_client = PyJWKClient(COGNITO_JWKS_URL)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> dict:
    """Verify a Cognito access token and return its trusted claims."""

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    try:
        # Find the public key matching the token's key ID.
        signing_key = jwks_client.get_signing_key_from_jwt(token)

        # Verify signature, algorithm, issuer and expiration.
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=COGNITO_ISSUER,
            options={
                "require": ["exp", "iat", "iss", "sub"],
            },
        )

        # Cognito access tokens must have token_use=access.
        if payload.get("token_use") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type.",
            )

        # Cognito access tokens identify the app client using client_id.
        if payload.get("client_id") != COGNITO_CLIENT_ID:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid application client.",
            )

        if not payload.get("sub"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid user identity.",
            )

        return payload

    except HTTPException:
        raise

    except (PyJWTError, PyJWKClientError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is temporarily unavailable.",
        )
