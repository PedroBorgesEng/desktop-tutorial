"""Testes locais sem requisições financeiras e sem revelar credenciais."""
import base64
from types import SimpleNamespace
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes, serialization
from app.pagbank import (
    LIVE_RELEASE_APPROVED, sandbox_status, checkout_payload, checkout_pay_url,
    verify_webhook_signature, confirmed_payment, PagBankError,
)
import pytest

def demo_order():
    item=SimpleNamespace(product_id=1,product_name="Cupcake",quantity=2,unit_price_cents=1500)
    return SimpleNamespace(id=7,items=[item],delivery_cents=990,total_cents=3990)

def test_pagbank_live_locked(monkeypatch):
    monkeypatch.setenv("PAGBANK_LIVE_ENABLED","true")
    assert LIVE_RELEASE_APPROVED is False
    assert sandbox_status()["production_enabled"] is False

def test_sandbox_disabled_without_explicit_flag(monkeypatch):
    monkeypatch.delenv("PAGBANK_SANDBOX_ENABLED",raising=False)
    monkeypatch.setenv("PAGBANK_SANDBOX_TOKEN","EXEMPLO_NAO_REAL")
    monkeypatch.setenv("PAGBANK_SANDBOX_WEBHOOK_PUBLIC_KEY","EXEMPLO_NAO_REAL")
    assert sandbox_status()["enabled"] is False

def test_payload_matches_persisted_order(monkeypatch):
    monkeypatch.setenv("PUBLIC_BASE_URL","https://example.org")
    order=demo_order()
    body=checkout_payload(order)
    assert body["reference_id"]=="DO-7"
    assert sum(i["unit_amount"]*i["quantity"] for i in body["items"])+body["additional_amount"]==3990
    assert body["notification_urls"]==["https://example.org/api/pagbank/sandbox/webhook"]

def test_https_checkout_domain_validation():
    assert checkout_pay_url({"id":"CHEC_123456789","links":[{"rel":"PAY","method":"GET","href":"https://sandbox.pagbank.com.br/pagar"}]})=="https://sandbox.pagbank.com.br/pagar"
    with pytest.raises(PagBankError):
        checkout_pay_url({"id":"CHEC_123456789","links":[{"rel":"PAY","method":"GET","href":"https://pagbank.com.br.evil.example/"}]})

def test_webhook_ecdsa_valid_modified_and_invalid():
    priv=ec.generate_private_key(ec.SECP256R1())
    pub=priv.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)
    encoded=base64.b64encode(pub).decode()
    raw=b'{"id":"ORDE_123456789"}'
    sig=base64.b64encode(priv.sign(raw,ec.ECDSA(hashes.SHA256()))).decode()
    assert verify_webhook_signature(raw,sig,encoded)
    assert not verify_webhook_signature(raw+b" ",sig,encoded)
    assert not verify_webhook_signature(raw,"invalida",encoded)

def test_order_paid_only_with_reference_amount_and_currency():
    order=demo_order()
    charge={"status":"PAID","amount":{"currency":"BRL","value":3990},"payment_method":{"type":"PIX"}}
    remote={"id":"ORDE_123456789","reference_id":"DO-7","charges":[charge]}
    assert confirmed_payment(remote,order)
    assert not confirmed_payment({**remote,"reference_id":"DO-8"},order)
    assert not confirmed_payment({**remote,"charges":[{**charge,"status":"WAITING"}]},order)
    assert not confirmed_payment({**remote,"charges":[{**charge,"amount":{"currency":"USD","value":3990}}]},order)
    assert not confirmed_payment({**remote,"charges":[{**charge,"amount":{"currency":"BRL","value":3900}}]},order)

def test_sandbox_checkout_blocked_without_credentials(client):
    h=client.post("/api/auth/login",json={"email":"admin@cupcake.test","password":"SenhaForte123!"})
    assert h.status_code==200
    token=h.json()["access_token"]
    from app.pagbank import sandbox_status
    assert client.get("/api/pagbank/status").json()["production_enabled"] is False
    result=client.post("/api/pagbank/sandbox/checkout",json={"order_id":1},headers={"Authorization":"Bearer "+token})
    assert result.status_code==503

def test_sandbox_auth_and_signature_fail_closed(client,monkeypatch):
    # Mesmo sem credenciais, acesso anônimo não chega à API financeira.
    assert client.post("/api/pagbank/sandbox/checkout",json={"order_id":1}).status_code==401
    # Mesmo configurado por engano, webhook sem assinatura não confirma pagamento.
    monkeypatch.setenv("PAGBANK_SANDBOX_ENABLED","true")
    monkeypatch.setenv("PAGBANK_SANDBOX_TOKEN","valor-ficticio")
    monkeypatch.setenv("PAGBANK_SANDBOX_WEBHOOK_PUBLIC_KEY","chave-ficticia")
    response=client.post("/api/pagbank/sandbox/webhook",content=b'{"id":"ORDE_123456789"}')
    assert response.status_code==401
