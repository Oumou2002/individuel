import time
from types import SimpleNamespace
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from app.routes import auth


@pytest.fixture
def signed_token(monkeypatch):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setenv("OIDC_ISSUER", "https://issuer.example/realms/test")
    monkeypatch.setenv("OIDC_AUDIENCE", "petite-maison-api")
    monkeypatch.setattr(auth, "jwks_client", lambda: SimpleNamespace(
        get_signing_key_from_jwt=lambda token: SimpleNamespace(key=key.public_key())
    ))
    def make(**changes):
        now = int(time.time())
        payload = dict(sub="alice", iss="https://issuer.example/realms/test",
                       aud="petite-maison-api", iat=now, exp=now+120)
        payload.update(changes)
        return HTTPAuthorizationCredentials(
            scheme="Bearer", credentials=jwt.encode(payload, key, algorithm="RS256"))
    return make


def test_valid_jwt(signed_token):
    assert auth.current_user(auth.verify_jwt(signed_token())) == "alice"


@pytest.mark.parametrize("changes", [
    {"aud": "another-api"}, {"iss": "https://wrong.example"},
    {"exp": 1}, {"sub": ""}, {"sub": 42}
])
def test_invalid_claims(signed_token, changes):
    with pytest.raises(HTTPException) as error:
        auth.verify_jwt(signed_token(**changes))
    assert error.value.status_code == 401
