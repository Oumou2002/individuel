"""Validate Keycloak access tokens using its published signing keys."""
import os
from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

security = HTTPBearer(auto_error=False)


@lru_cache(maxsize=1)
def jwks_client():
    return jwt.PyJWKClient(os.environ["OIDC_JWKS_URL"], timeout=5)


def verify_jwt(credentials: HTTPAuthorizationCredentials | None = Depends(security)):
    unauthorized = HTTPException(401, "Jeton invalide ou expiré",
                                 headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise unauthorized
    try:
        token = credentials.credentials
        key = jwks_client().get_signing_key_from_jwt(token).key
        payload = jwt.decode(
            token, key, algorithms=["RS256"],
            issuer=os.environ["OIDC_ISSUER"],
            audience=os.environ.get("OIDC_AUDIENCE", "petite-maison-api"),
            options={"require": ["exp", "iss", "aud", "sub", "iat"]},
        )
        if not isinstance(payload["sub"], str) or not payload["sub"]:
            raise unauthorized
        return payload
    except (jwt.PyJWTError, KeyError) as exc:
        raise unauthorized from exc


def current_user(payload: dict = Depends(verify_jwt)) -> str:
    return payload["sub"]
