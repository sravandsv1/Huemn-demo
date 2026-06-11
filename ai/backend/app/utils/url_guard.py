"""
Outbound URL guard to prevent SSRF (Server-Side Request Forgery).

Used anywhere the server fetches a user-supplied URL (web crawler,
agent API-call nodes, document fetchers).
"""
import ipaddress
import os
import socket
from urllib.parse import urlparse


class SSRFBlockedError(ValueError):
    """Raised when an outbound URL targets a private/internal address."""


_BLOCKED_HOSTNAMES = {
    "localhost",
    "metadata.google.internal",
}

# Allow opting out for fully local development (e.g. crawling http://localhost docs)
_ALLOW_PRIVATE = os.getenv("ALLOW_PRIVATE_URL_FETCH", "0") == "1"


def _is_private_ip(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return True  # unparseable → treat as unsafe
    return (
        addr.is_private
        or addr.is_loopback
        or addr.is_link_local
        or addr.is_reserved
        or addr.is_multicast
        or addr.is_unspecified
    )


def validate_outbound_url(url: str) -> str:
    """
    Validate a user-supplied URL before the server fetches it.
    Returns the URL if safe; raises SSRFBlockedError otherwise.
    """
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFBlockedError(f"URL scheme '{parsed.scheme}' is not allowed")
    hostname = parsed.hostname
    if not hostname:
        raise SSRFBlockedError("URL has no hostname")

    if _ALLOW_PRIVATE:
        return url

    if hostname.lower() in _BLOCKED_HOSTNAMES:
        raise SSRFBlockedError(f"Host '{hostname}' is blocked")

    # Resolve and check every address (guards against DNS-based SSRF)
    try:
        infos = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror:
        raise SSRFBlockedError(f"Could not resolve host '{hostname}'")
    for info in infos:
        ip = info[4][0]
        if _is_private_ip(ip):
            raise SSRFBlockedError(
                f"Host '{hostname}' resolves to a private/internal address and is blocked"
            )
    return url
