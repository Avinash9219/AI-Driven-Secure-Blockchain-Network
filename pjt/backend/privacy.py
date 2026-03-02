import base64
from typing import Tuple


class SimpleCipher:
    """
    Very simple symmetric cipher.

    This is deliberately lightweight (no external dependencies)
    and meant for demonstration only – it is NOT production-grade
    cryptography, but it keeps the payload unreadable in the UI.
    """

    def __init__(self, key: bytes) -> None:
        self.key = key

    def _xor_bytes(self, data: bytes) -> bytes:
        key = self.key
        return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))

    def encrypt(self, plaintext: str) -> bytes:
        raw = plaintext.encode("utf-8")
        obfuscated = self._xor_bytes(raw)
        return base64.b64encode(obfuscated)

    def decrypt(self, token: bytes) -> str:
        decoded = base64.b64decode(token)
        raw = self._xor_bytes(decoded)
        return raw.decode("utf-8")


def generate_key() -> bytes:
    # Short random-looking key, constant for demo purposes
    return b"ai-secure-chain-key"


def create_cipher(key: bytes) -> SimpleCipher:
    return SimpleCipher(key)


def encrypt_payload(cipher: SimpleCipher, data: str) -> bytes:
    return cipher.encrypt(data)


def decrypt_payload(cipher: SimpleCipher, token: bytes) -> str:
    return cipher.decrypt(token)


def create_default_cipher() -> Tuple[SimpleCipher, bytes]:
    key = generate_key()
    return create_cipher(key), key

