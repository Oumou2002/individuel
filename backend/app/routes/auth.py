from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt

security = HTTPBearer()

# URL publique des clés de ton Keycloak
KEYCLOAK_PUBLIC_KEY = "..." 

def verify_jwt(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        # FastAPI vérifie juste le token fourni par Keycloak
        payload = jwt.decode(token, KEYCLOAK_PUBLIC_KEY, algorithms=["RS256"], options={"verify_aud": False})
        return payload
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton invalide ou expiré"
        )