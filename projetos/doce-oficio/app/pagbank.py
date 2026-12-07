"""Integração PagBank exclusivamente Sandbox. A PRODUÇÃO ESTÁ BLOQUEADA.
Nenhuma credencial é versionada e nenhum pagamento é confirmado pelo navegador.
"""
from __future__ import annotations
import base64
import os
import re
from urllib.parse import urlsplit
import httpx
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec

LIVE_RELEASE_APPROVED = False
SANDBOX_ROOT = "https://sandbox.api.pagseguro.com"
_CHECKOUT = re.compile(r"^CHEC_[A-Za-z0-9-]{5,100}$")
_ORDER = re.compile(r"^ORDE_[A-Za-z0-9-]{5,100}$")

class PagBankError(Exception):
    pass

def sandbox_status():
    """Somente indica que a configuração existe; não certifica sua validade."""
    configured = bool(os.getenv("PAGBANK_SANDBOX_TOKEN") and
                      os.getenv("PAGBANK_SANDBOX_WEBHOOK_PUBLIC_KEY"))
    opted_in = os.getenv("PAGBANK_SANDBOX_ENABLED") == "true"
    return {
        "provider": "pagbank",
        "mode": "sandbox",
        "enabled": bool(opted_in and configured),
        "production_enabled": False,
        "live_release_approved": LIVE_RELEASE_APPROVED,
    }

def public_url():
    value = os.getenv("PUBLIC_BASE_URL", "").strip().rstrip("/")
    if not value:
        hostname = os.getenv("RENDER_EXTERNAL_HOSTNAME", "").strip()
        if hostname:
            value = "https://" + hostname
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise PagBankError("Endereço HTTPS público não configurado para webhooks.")
    if parsed.query or parsed.fragment or parsed.path not in ("", "/"):
        raise PagBankError("PUBLIC_BASE_URL deve conter apenas a origem HTTPS.")
    return value

def checkout_payload(order):
    if not order.items or order.total_cents <= 0:
        raise PagBankError("Pedido inválido para checkout.")
    origin = public_url()
    items = [{
        "reference_id": str(item.product_id),
        "name": item.product_name[:100],
        "quantity": item.quantity,
        "unit_amount": item.unit_price_cents,
    } for item in order.items]
    if any(x["quantity"] <= 0 or x["unit_amount"] <= 0 for x in items):
        raise PagBankError("Item inválido no pedido.")
    if sum(x["quantity"] * x["unit_amount"] for x in items) + order.delivery_cents != order.total_cents:
        raise PagBankError("Total do pedido divergente.")
    return {
        "reference_id": f"DO-{order.id}",
        "items": items,
        "additional_amount": order.delivery_cents,
        "payment_methods": [{"type": "PIX"}, {"type": "CREDIT_CARD"}],
        "customer_modifiable": True,
        "redirect_url": origin + "/?retorno=sandbox",
        "return_url": origin + "/",
        "notification_urls": [origin + "/api/pagbank/sandbox/webhook"],
        "payment_notification_urls": [origin + "/api/pagbank/sandbox/webhook"],
        "soft_descriptor": "DOCE OFICIO",
    }

def checkout_pay_url(data):
    identifier = str(data.get("id", ""))
    if not _CHECKOUT.fullmatch(identifier):
        raise PagBankError("Identificador do checkout inválido.")
    for link in data.get("links", []):
        if link.get("rel") != "PAY" or link.get("method") != "GET":
            continue
        href = link.get("href", "")
        parsed = urlsplit(href)
        host = parsed.hostname or ""
        valid_host = any(host == suffix or host.endswith("." + suffix)
                         for suffix in ("pagbank.com.br", "pagseguro.uol.com.br"))
        if parsed.scheme == "https" and valid_host and not parsed.username and not parsed.password:
            return href
    raise PagBankError("PagBank não retornou um link de pagamento confiável.")

async def pagbank_request(method, path, payload=None):
    """Somente para Sandbox. Nenhuma URL de produção é aceita."""
    if not sandbox_status()["enabled"]:
        raise PagBankError("PagBank Sandbox não está habilitado.")
    if not re.fullmatch(r"/(?:checkouts|orders)(?:/[A-Za-z0-9_-]{5,110})?", path):
        raise PagBankError("Rota PagBank inválida.")
    token = os.environ["PAGBANK_SANDBOX_TOKEN"]
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            response = await client.request(
                method, SANDBOX_ROOT + path,
                headers={"Authorization": "Bearer " + token, "Accept": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        # Nunca exibir token, corpo de resposta nem dados do cliente no log.
        raise PagBankError("Falha ao consultar PagBank Sandbox.") from exc

def verify_webhook_signature(raw: bytes, header: str | None, key_b64: str | None) -> bool:
    if not raw or not header or not key_b64 or len(raw) > 256_000:
        return False
    try:
        key_der = base64.b64decode(key_b64, validate=True)
        public_key = serialization.load_der_public_key(key_der)
        if not isinstance(public_key, ec.EllipticCurvePublicKey):
            return False
        for signature in header.split(","):
            try:
                decoded = base64.b64decode(signature.strip(), validate=True)
                public_key.verify(decoded, raw, ec.ECDSA(hashes.SHA256()))
                return True
            except (InvalidSignature, ValueError):
                pass
        return False
    except (ValueError, TypeError):
        return False

def confirmed_payment(remote: dict, order) -> bool:
    """Fonte de verdade: GET /orders pelo servidor após assinatura válida."""
    if not _ORDER.fullmatch(str(remote.get("id", ""))):
        return False
    if remote.get("reference_id") != f"DO-{order.id}":
        return False
    charges = [c for c in remote.get("charges", []) if c.get("status") == "PAID"]
    if not charges:
        return False
    total = 0
    for charge in charges:
        amount = charge.get("amount") or {}
        method = charge.get("payment_method") or {}
        value = amount.get("value")
        if (amount.get("currency") != "BRL" or type(value) is not int or value <= 0
                or method.get("type") not in ("PIX", "CREDIT_CARD")):
            return False
        total += value
    return total == order.total_cents
