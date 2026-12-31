"""Подключается к любому FastAPI-приложению:

    from gifts import create_router
    app.include_router(create_router(), prefix="/gifts")
"""
import hmac
import os
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel

from .game import Game, GameError

STATIC = Path(__file__).parent / "static"
FILES = {p.name for p in STATIC.iterdir() if p.suffix in (".js", ".woff2")}


class Join(BaseModel):
    name: str
    code: str = ""
    host: str = ""


class Act(BaseModel):
    token: str
    kind: str
    value: dict | str | int | None = None


def create_router(host_key=None, game=None):
    key = host_key or os.environ.get("GIFTS_HOST_KEY", "")
    if len(key) < 6:
        raise RuntimeError("Задайте переменную GIFTS_HOST_KEY (от 6 символов): это ключ ведущих")
    game = game or Game(path=os.environ.get("GIFTS_STATE_FILE", "/tmp/gifts-state.json"))
    api = APIRouter()

    def is_host(value):
        return hmac.compare_digest(value.encode(), key.encode())

    @api.get("")
    def bare(request: Request):
        query = f"?{request.url.query}" if request.url.query else ""
        return RedirectResponse(request.url.path + "/" + query)

    @api.get("/")
    def page():
        return FileResponse(STATIC / "index.html", headers={"Cache-Control": "no-cache"})

    @api.get("/static/{name}")
    def static(name: str):
        if name not in FILES:
            raise HTTPException(404)
        return FileResponse(STATIC / name, headers={"Cache-Control": "public, max-age=86400"})

    @api.post("/api/join")
    def join(body: Join):
        if body.host and not is_host(body.host):
            raise HTTPException(403, "Неверный ключ ведущего")
        try:
            return {"token": game.join(body.name, body.code, bool(body.host))}
        except GameError as e:
            raise HTTPException(400, str(e))

    @api.get("/api/state")
    def state(request: Request):
        return game.view(request.headers.get("x-token"), request.headers.get("x-code", ""))

    @api.post("/api/act")
    def act(body: Act):
        try:
            game.act(body.token, body.kind, body.value)
        except GameError as e:
            raise HTTPException(409, str(e))
        return game.view(body.token)

    @api.get("/api/invites")
    def invites(request: Request):
        """Коды семей видит только ведущий."""
        if not is_host(request.headers.get("x-host", "")):
            raise HTTPException(403, "Неверный ключ ведущего")
        return [{"id": g["id"], "name": g["name"], "code": g["code"]} for g in game.cfg.GROUPS]

    return api
