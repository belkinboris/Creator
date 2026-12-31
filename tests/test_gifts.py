import json
import random

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from gifts import config, create_router  # тексты упакованы в gifts/config.py
from gifts.game import Game, GameError


class Clock:
    t = 1000.0

    def __call__(self):
        return self.t


@pytest.fixture
def g():
    game = Game(clock=Clock(), rng=random.Random(1))
    game.host = game.join("Боря", host=True)
    game.guests = [game.join(f"Гость {i}", c["code"]) for i, c in enumerate(config.GROUPS)]
    return game


def beat(g):
    for t in [g.host, *g.guests]:
        g.view(t)


def to_answer(g):
    g.act(g.host, "spin")
    g.clock.t += config.SPIN_SECONDS
    beat(g)


def play_round(g):
    to_answer(g)
    for i, t in enumerate(g.guests):
        g.act(t, "answer", {"text": f"ответ {i}", "done": True})
    assert g.view()["phase"] == "read"
    g.act(g.host, "box")
    g.act(g.host, "open")


def test_full_game_visits_everyone_once(g):
    g.act(g.host, "start")
    seen = []
    for _ in config.GROUPS:
        play_round(g)
        seen.append(g.view()["round"]["group"])
        g.act(g.host, "next")
    assert sorted(seen) == sorted(x["id"] for x in config.GROUPS)
    assert g.view()["phase"] == "final"


def test_gift_never_leaks_before_reveal(g):
    g.act(g.host, "start")

    def clean():
        for t in [None, g.host, *g.guests]:
            blob = json.dumps(g.view(t), ensure_ascii=False)
            for x in config.GROUPS:
                assert x["gift"]["title"] not in blob and x["gift"]["note"] not in blob
    clean()
    g.act(g.host, "spin")
    assert "group" not in g.view()["round"]
    clean()
    g.clock.t += config.SPIN_SECONDS
    clean()
    g.act(g.host, "read"); clean()
    g.act(g.host, "box"); clean()
    g.act(g.host, "open")
    assert g.view()["round"]["gift"]


def test_hand_lands_in_chosen_sector(g):
    g.act(g.host, "start")
    ids = [x["id"] for x in config.GROUPS]
    for _ in ids:
        to_answer(g)
        r = g.view()["round"]
        assert ids[int(r["to"] % 360 // (360 / len(ids)))] == r["group"]
        g.act(g.host, "read"); g.act(g.host, "box"); g.act(g.host, "open"); g.act(g.host, "next")


def test_timer_ends_with_draft(g):
    g.act(g.host, "start"); to_answer(g)
    g.act(g.guests[0], "answer", {"text": "недописан"})
    g.clock.t += 29
    assert g.view()["phase"] == "answer"
    g.clock.t += 3
    v = g.view()
    assert v["phase"] == "read"
    assert [a["text"] for a in v["round"]["answers"]] == ["недописан"]
    assert "author" not in v["round"]["answers"][0]


def split(g):
    """Кто получает подарок в этом раунде и кто угадывает."""
    i = [x["id"] for x in config.GROUPS].index(g.s["round"]["group"])
    return g.guests[i], [t for t in g.guests if t != g.guests[i]]


def test_hints_are_personal_ordered_and_cost_points(g):
    g.act(g.host, "start"); to_answer(g)
    owner, (a, b, *_) = split(g)
    clues = g.groups[g.s["round"]["group"]]["clues"]
    assert g.view(a)["round"]["clues"] == []
    with pytest.raises(GameError):
        g.act(a, "hint", 3)
    g.act(a, "hint", 1); g.act(a, "hint", 1)
    assert g.view(a)["me"]["score"] == -1  # второе нажатие бесплатно
    g.act(a, "hint", 2)
    assert g.view(a)["round"]["clues"] == clues[:2] and g.view(a)["me"]["score"] == -2
    for other in (b, owner, g.host, None):
        assert g.view(other)["round"]["clues"] == []
    for t in (owner, g.host):
        with pytest.raises(GameError):
            g.act(t, "hint", 1)
    with pytest.raises(GameError):
        g.act(b, "hint", "x")


def test_points_and_winner(g):
    g.act(g.host, "start"); to_answer(g)
    owner, (a, b, *rest) = split(g)
    g.act(b, "hint", 1)
    for t in g.guests:
        g.act(t, "answer", {"text": "x", "done": True})
    aid = {x["token"]: x["id"] for x in g.s["round"]["shown"]}
    with pytest.raises(GameError):
        g.act(a, "vote", aid[a])
    g.act(b, "vote", aid[a]); g.act(b, "vote", aid[a]); g.act(owner, "vote", aid[a]); g.act(a, "vote", aid[b])
    assert g.view(a)["me"]["score"] == 0  # до конца голосования очки не видны
    g.act(g.host, "box")
    assert g.view(a)["me"]["score"] == 2 and g.view(b)["me"]["score"] == 0
    assert g.view()["round"]["funny"][0]["laughs"] == 2
    need = g.view()["round"]["need"]
    while g.view()["phase"] == "box":
        g.act(rest[0], "tap", 99)
        assert g.s["round"]["taps"] <= need + 15
    g.act(g.host, "star", aid[b]); g.act(g.host, "star", aid[b]); g.act(g.host, "star", aid[b])
    assert g.view(b)["me"]["score"] == 3
    assert g._winners() == [g.s["players"][b]["name"]]
    with pytest.raises(GameError):
        g.act(g.host, "star", aid[owner])


def test_tie_goes_to_better_guesser(g):
    g._score(g.guests[0]).update(votes=3)
    g._score(g.guests[1]).update(stars=1)
    assert g._winners() == ["Гость 1"]
    g._score(g.guests[2]).update(stars=1)
    assert g._winners() == ["Гость 1", "Гость 2"]


def test_rights(g):
    for kind in ("start", "reset"):
        with pytest.raises(GameError):
            g.act(g.guests[0], kind)
    g.act(g.host, "start")
    with pytest.raises(GameError):
        g.act(g.guests[0], "spin")
    play_round(g); last = g.view()["round"]["group"]; g.act(g.host, "next")
    i = [x["id"] for x in config.GROUPS].index(last)
    g.act(g.guests[i], "spin")  # следующего крутит тот, кто только что получил подарок


def test_rejoin_keeps_person_and_restart_keeps_game(tmp_path):
    path = str(tmp_path / "s.json")
    a = Game(path=path); h = a.join("Лиза", host=True)
    p = a.join("Александра", "bl-9tw3")
    assert a.join(" александра ", "bl-9tw3") == p
    assert a.join("Лиза") != h  # без ключа ведущим не станешь
    a.act(h, "start")
    b = Game(path=path)
    assert b.view(p)["phase"] == "wheel" and b.view(p)["me"]["name"] == "Александра"


def test_http():
    app = FastAPI(); app.include_router(create_router("secret-key", Game()), prefix="/gifts")
    c = TestClient(app)
    assert "куранты" in c.get("/gifts?g=x").text
    html = c.get("/gifts/").text
    assert all(x["gift"]["title"] not in html and x["code"] not in html for x in config.GROUPS)
    assert c.post("/gifts/api/join", json={"name": "Я", "host": "wrong"}).status_code == 403
    assert c.get("/gifts/api/invites").status_code == 403
    assert len(c.get("/gifts/api/invites", headers={"x-host": "secret-key"}).json()) == len(config.GROUPS)
    t = c.post("/gifts/api/join", json={"name": "Я", "host": "secret-key"}).json()["token"]
    assert c.post("/gifts/api/act", json={"token": t, "kind": "start"}).json()["phase"] == "wheel"
    assert c.post("/gifts/api/act", json={"token": "no", "kind": "spin"}).status_code == 409
    assert c.get("/gifts/static/qrcode.js").status_code == 200
    assert c.get("/gifts/static/..%2Fconfig.py").status_code == 404


def test_config_is_complete():
    assert len({x["code"] for x in config.GROUPS}) == len({x["id"] for x in config.GROUPS}) == len(config.GROUPS)
    for x in config.GROUPS:
        assert x["name"] and x["dative"] and x["question"].endswith("?") and len(x["clues"]) == 3
        assert x["gift"]["title"] and x["gift"]["note"]


def to_final(g):
    g.act(g.host, "start")
    for _ in config.GROUPS:
        play_round(g)
        g.act(g.host, "next")


def test_extra_round(g):
    x = config.BONUS
    star = g.join(x["name"] + "нька", host=True)
    words = [x["gift"]["title"], x["gift"]["note"], x["question"], x["own_question"], x["heading"], *x["clues"]]

    def clean(*tokens):
        for t in tokens or (None, g.host, star, *g.guests):
            blob = json.dumps(g.view(t), ensure_ascii=False)
            assert not any(w in blob for w in words)
    clean()
    to_final(g)
    clean()
    assert g.view(g.host)["canBonus"] and not any(g.view(t)["canBonus"] for t in (star, *g.guests, None))
    for t in (star, g.guests[0]):
        with pytest.raises(GameError):
            g.act(t, "bonus")
    before = {t: g._points(t) for t in g.guests}
    winners = g._winners()
    g.act(g.host, "bonus")
    beat(g); g.view(star)
    assert g.view(star)["canSpin"] and not g.view(g.host)["canSpin"]
    with pytest.raises(GameError):
        g.act(g.host, "spin")
    g.act(star, "spin")
    g.clock.t += config.SPIN_SECONDS
    beat(g)
    assert g.view(star)["round"]["question"] == x["own_question"]
    assert g.view(g.guests[0])["round"]["question"] == x["question"]
    g.act(g.guests[0], "hint", 1)
    with pytest.raises(GameError):
        g.act(g.host, "answer", {"text": "знаю"})
    for t in (star, *g.guests):
        g.act(t, "answer", {"text": "ваза", "done": True})
    assert g.view()["phase"] == "read"
    first = g.s["round"]["shown"][0]
    voter = next(t for t in g.guests if t != first["token"])
    g.act(voter, "vote", first["id"])
    g.act(g.host, "box")
    assert x["gift"]["title"] not in json.dumps(g.view(star), ensure_ascii=False)
    g.act(g.guests[0], "tap", 15)
    assert g.view()["phase"] == "box"  # открывает только получатель
    g.act(star, "tap", 15)
    assert g.view()["round"]["gift"]["title"] == x["gift"]["title"]
    g.act(g.host, "next")
    v = g.view(g.host)
    assert v["phase"] == "final" and not v["canBonus"] and v["groups"][-1]["title"] == x["gift"]["title"]
    assert {t: g._points(t) for t in g.guests} == before and g._winners() == winners


def test_extra_round_works_if_recipient_is_not_online(g):
    to_final(g)
    g.act(g.host, "bonus")
    assert g.view(g.host)["canSpin"]
    g.act(g.host, "spin")
    g.clock.t += config.SPIN_SECONDS
    beat(g)
    g.act(g.host, "read"); g.act(g.host, "box"); g.act(g.guests[0], "tap", 15)
    assert g.s["round"]["taps"] == 15
    g.act(g.host, "open"); g.act(g.host, "next")
    assert g.view()["phase"] == "final"
