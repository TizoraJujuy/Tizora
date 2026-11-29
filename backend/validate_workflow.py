"""Valida el flujo de Tizora por API y comprueba la integridad de la rendición."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
import urllib.error
import urllib.request
import uuid


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(opener, base, path, *, method="GET", user=None, payload=None, headers=None, raw=False):
    headers = dict(headers or {})
    if user:
        headers["Authorization"] = f"Bearer {user}"
    data = None
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(base + path, method=method, data=data, headers=headers)
    try:
        with opener.open(req, timeout=35) as response:
            body = response.read()
            return body if raw else json.loads(body)
    except urllib.error.HTTPError as error:
        try:
            body = json.load(error)
            detail = f"{body['code']} · {body['message']} · requestId {body['requestId']}"
        except (ValueError, TypeError, KeyError):
            detail = error.reason
        raise ValueError(f"{method} {path} → HTTP {error.code}. {detail}") from None


def credentials(role, default):
    username = os.environ.get(f"TIZORA_DEMO_{role}_USERNAME", default)
    password = os.environ.get(f"TIZORA_DEMO_{role}_PASSWORD", os.environ.get(f"DEMO_{role}_PASSWORD", ""))
    if role == "SCHOOL":
        username = os.environ.get("TIZORA_DEMO_SCHOOL1_USERNAME", username)
        password = os.environ.get("TIZORA_DEMO_SCHOOL1_PASSWORD", password)
    prefix = "TIZORA_DEMO_SCHOOL1" if role == "SCHOOL" else f"TIZORA_DEMO_{role}"
    if not username.strip():
        raise ValueError(f"Definí {prefix}_USERNAME en esta terminal.")
    if not password.strip():
        raise ValueError(f"Definí {prefix}_PASSWORD en esta terminal.")
    return username, password


def login(opener, base, role, default):
    email, password = credentials(role, default)
    return request(opener, base, "/auth/login", method="POST",
                   payload={"email": email, "password": password})["token"]


def run(args):
    opener = urllib.request.build_opener(NoRedirect())
    base = args.api.rstrip("/")
    if request(opener, base, "/health")["status"] != "UP":
        raise ValueError("El backend todavía no está listo.")
    campaign = f"/campaigns/{uuid.UUID(args.campaign)}"
    report = campaign + "/reports/1"
    current = request(opener, base, campaign)
    state = current["status"]
    dollars, cents = divmod(int(current["creditedMinor"]), 100)
    print(f"Campaña {current['id']} · {state} · USD {dollars},{cents:02} acreditados")
    admin = login(opener, base, "ADMIN", "admin")

    if args.signature:
        if state not in ("DELIVERED", "REPORTED"):
            raise ValueError("La campaña debe tener una rendición generada antes de confirmar la firma.")
        metadata = request(opener, base, report + "/confirm", method="POST", user=admin,
                           payload={"signature": args.signature})
        state = request(opener, base, campaign)["status"]
        if metadata["status"] != "PUBLISHED" or state != "REPORTED":
            raise ValueError("La API todavía no publica la rendición.")
    else:
        if state == "OPEN":
            donor = login(opener, base, "DONOR", "")
            donation = {"fiatCurrency": "USD", "netUsdMinor": "5000"}
            if current["creditedMinor"] != "45000" or current["goalMinor"] != "50000":
                raise ValueError("La evaluación requiere una campaña inicial con USD 450 acreditados de USD 500.")
            quote = request(opener, base, campaign + "/donations/quote", method="POST", payload=donation)
            if quote["totalMinor"] != "5350" or quote["mode"] != "SIMULATED":
                raise ValueError("Se esperaba una cotización simulada de USD 53,50.")
            payload = {**donation, "acceptedTotalMinor": quote["totalMinor"]}
            headers = {"Idempotency-Key": "ensayo-backend-v1"}
            credited = request(opener, base, campaign + "/donations", method="POST", user=donor, payload=payload, headers=headers)
            replay = request(opener, base, campaign + "/donations", method="POST", user=donor, payload=payload, headers=headers)
            if replay != credited or credited["creditedMinor"] != "50000":
                raise ValueError("El aporte o su reintento no coincide con el guion.")
            state = credited["campaignStatus"]
            print("Aporte simulado de USD 50 · total USD 53,50 · reintento con un solo crédito")
        if state == "FUNDED":
            receipt = os.environ.get("DEMO_RECEIPT_REFS", "DEMO-001").split(",")[0].strip()
            expense = {"description": "Adquisición de 30 libros", "amountUsdMinor": "50000", "receiptRef": receipt}
            state = request(opener, base, campaign + "/expenses", method="POST", user=admin, payload=expense)["status"]
            print(f"Compra registrada por ADMIN · {state}")
        if state == "PURCHASED":
            school = login(opener, base, "SCHOOL", "")
            state = request(opener, base, campaign + "/delivery", method="POST", user=school)["status"]
            print(f"Entrega confirmada por SCHOOL · {state}")
        if state not in ("DELIVERED", "REPORTED"):
            raise ValueError(f"Estado inesperado para generar la rendición: {state}")
        metadata = request(opener, base, campaign + "/reports", method="POST", user=admin)

    published = metadata["status"] == "PUBLISHED"
    access = None if published else admin
    if published and request(opener, base, report) != metadata:
        raise ValueError("La metadata pública difiere de la confirmación.")
    content = request(opener, base, report + "/document", user=access, raw=True)
    digest = hashlib.sha256(content).hexdigest()
    if digest != metadata["hashHex"]:
        raise ValueError("Los bytes descargados no coinciden con el SHA-256 informado.")
    args.output.write_bytes(content)
    print(f'Rendición {metadata["status"]} · SHA-256 {digest}')
    print(f"Archivo exacto: {args.output.resolve()}")
    if published:
        print(f'https://explorer.solana.com/tx/{metadata["signature"]}?cluster=devnet')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", default="http://localhost:8080/api/v1")
    parser.add_argument("--campaign", default=os.environ.get("TIZORA_DEMO_CAMPAIGN_ID",
                                                            "22222222-2222-4222-8222-222222222222"))
    parser.add_argument("--output", type=Path, required=True, help="Ruta para el JSON exacto de la rendición")
    parser.add_argument("--signature", help="Firma pública de la rendición en Devnet")
    try:
        run(parser.parse_args())
    except (OSError, ValueError, KeyError) as error:
        print(f"Validación interrumpida. {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
