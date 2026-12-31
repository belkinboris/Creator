"""Логика игры без веб-слоя. Состояние: обычный dict, его можно сохранить в JSON."""
import json
import os
import random
import secrets
import threading
import time

from . import config as default_config

ONLINE_SECONDS = 10
SAVE_GRACE = 1.2  # сек. после нуля, чтобы долетели последние буквы
MAX_PLAYERS = 60


class GameError(Exception):
    pass


class Game:
    def __init__(self, cfg=default_config, path=None, clock=time.time, rng=None):
        self.cfg, self.path, self.clock = cfg, path, clock
        self.rng = rng or random.Random()
        self.lock = threading.RLock()
        self.groups = {g["id"]: g for g in cfg.GROUPS}
        self.extra = getattr(cfg, "BONUS", None)
        self.s = self._load() or self._fresh()

    # ---------- хранение ----------
    def _fresh(self, players=None):
        return {"ver": 3, "phase": "lobby", "players": players or {}, "done": [], "round": None,
                "angle": 60.0, "score": {}, "bonus": None, "game": secrets.token_hex(4)}

    def _load(self):
        if not self.path or not os.path.exists(self.path):
            return None
        try:
            with open(self.path, encoding="utf-8") as f:
                s = json.load(f)
            return s if s.get("ver") == 3 and set(s.get("done", [])) <= set(self.groups) else None
        except (OSError, ValueError):
            return None

    def _save(self):
        if not self.path:
            return
        tmp = self.path + ".tmp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.s, f, ensure_ascii=False)
            os.replace(tmp, self.path)
        except OSError:
            pass  # игра живет в памяти, файл нужен только на случай перезапуска

    # ---------- вход ----------
    def join(self, name, code="", host=False):
        name = " ".join(str(name).split())[:24]
        if not name:
            raise GameError("Напишите свое имя")
        group = next((g["id"] for g in self.cfg.GROUPS if g["code"] == code), None)
        with self.lock:
            players = self.s["players"]
            for token, p in players.items():  # тот же человек с другого браузера
                if (p["name"].casefold(), p["group"], p["host"]) == (name.casefold(), group, host):
                    p["seen"] = self.clock()
                    return token
            if len(players) >= MAX_PLAYERS:
                raise GameError("Мест больше нет")
            token = secrets.token_urlsafe(12)
            players[token] = {"id": secrets.token_hex(4), "name": name, "group": group,
                              "host": host, "seen": self.clock()}
            self._save()
            return token

    # ---------- действия ----------
    def act(self, token, kind, value=None):
        with self.lock:
            self._tick()
            me = self.s["players"].get(token)
            if not me:
                raise GameError("Войдите еще раз")
            me["seen"] = self.clock()
            handler = getattr(self, "_do_" + str(kind), None)
            if not handler:
                raise GameError("Неизвестное действие")
            handler(token, me, value)
            self._save()

    def _need(self, *phases):
        if self.s["phase"] not in phases:
            raise GameError("Этот этап уже закончился")
        return self.s["round"]

    @staticmethod
    def _host(me):
        if not me["host"]:
            raise GameError("Это может только ведущий")

    def _do_start(self, token, me, _):
        self._host(me)
        self._need("lobby")
        self.s["phase"] = "wheel"

    # ---------- дополнительный раунд: без очков, открывает получатель ----------
    def _on(self):
        return self.s["bonus"] == "on"

    def _star(self, p):
        """Получатель дополнительного подарка, узнаем по имени."""
        return bool(self.extra and p["name"].casefold().startswith(tuple(self.extra["names"])))

    def _star_here(self):
        return any(self._star(p) and self._online(p) for p in self.s["players"].values())

    def _plays(self, p):
        return not p["host"] or (self._on() and self._star(p))

    def _group(self, gid):
        return self.groups.get(gid) or self.extra

    def _can_bonus(self, me):
        return bool(self.extra and me and me["host"] and not self._star(me)
                    and self.s["phase"] == "final" and self.s["bonus"] is None)

    def _do_bonus(self, token, me, _):
        if not self._can_bonus(me):
            raise GameError("Неизвестное действие")
        self.s["bonus"], self.s["phase"], self.s["round"] = "on", "wheel", None

    def _can_spin(self, me):
        if self._on():
            return self._star(me) or (me["host"] and not self._star_here())
        return me["host"] or (self.s["done"] and me["group"] == self.s["done"][-1])

    def _do_spin(self, token, me, _):
        self._need("wheel")
        if not self._can_spin(me):
            raise GameError("Сейчас стрелку крутит другой")
        ids = [g["id"] for g in self.cfg.GROUPS]
        gid = self.rng.choice([i for i in ids if self._on() or i not in self.s["done"]])
        sector = 360 / len(ids)
        landing = (ids.index(gid) + 0.5 + self.rng.uniform(-0.33, 0.33)) * sector
        start = self.s["angle"] % 360
        now = self.clock()
        self.s["phase"] = "spin"
        self.s["angle"] = landing
        self.s["round"] = {
            "group": self.extra["id"] if self._on() else gid, "by": me["name"], "t0": now, "from": start,
            "to": start + 360 * 6 + (landing - start) % 360,
            "deadline": now + self.cfg.SPIN_SECONDS + self.cfg.ANSWER_SECONDS,
            "answers": {}, "shown": [], "votes": {}, "taps": 0, "need": 0, "stars": [], "hints": {},
        }

    def _do_answer(self, token, me, value):
        r = self._need("answer")
        if not self._plays(me):
            raise GameError("Ведущие знают ответ")
        v = value if isinstance(value, dict) else {}
        r["answers"][token] = {"text": str(v.get("text", "")).strip()[:140],
                               "done": bool(v.get("done"))}
        if v.get("done") and self.clock() < r["deadline"]:
            guests = [t for t, p in self.s["players"].items() if self._plays(p) and self._online(p)]
            if all(r["answers"].get(t, {}).get("done") for t in guests):
                self._to_read()

    def _do_hint(self, token, me, value):
        """Подсказка видна только тому, кто ее открыл. Открываются строго по очереди."""
        r = self._need("answer")
        if not self._plays(me) or me["group"] == r["group"]:
            raise GameError("Подсказки только для тех, кто угадывает")
        opened = r["hints"].get(token, 0)
        if not isinstance(value, int) or not 1 <= value <= len(self._group(r["group"])["clues"]):
            raise GameError("Такой подсказки нет")
        if value <= opened:
            return  # повторное нажатие очков не снимает
        if value > opened + 1:
            raise GameError(f"Сначала откройте подсказку {opened + 1}")
        r["hints"][token] = value
        if not self._on():
            self._score(token)["hints"] += 1

    def _do_more(self, token, me, _):
        self._host(me)
        self._need("answer")["deadline"] += 15

    def _do_read(self, token, me, _):
        self._host(me)
        self._need("answer")
        self._to_read()

    def _to_read(self):
        r = self.s["round"]
        r["shown"] = [{"id": secrets.token_hex(3), "token": t, "text": a["text"]}
                      for t, a in r["answers"].items() if a["text"]]
        self.rng.shuffle(r["shown"])
        self.s["phase"] = "read"

    def _do_vote(self, token, me, value):
        r = self._need("read")
        a = next((a for a in r["shown"] if a["id"] == value), None)
        if not a or a["token"] == token:
            raise GameError("За свой ответ голосовать нельзя")
        r["votes"][token] = value

    def _do_box(self, token, me, _):
        self._host(me)
        r = self._need("read")
        online = sum(self._online(p) for p in self.s["players"].values())
        for a in r["shown"]:  # голосование закончено, очки начислены
            if not self._on():
                self._score(a["token"])["votes"] += self._laughs(a)
        r["need"] = 12 if self._on() and self._star_here() else max(20, min(90, online * 10))
        self.s["phase"] = "box"

    def _do_tap(self, token, me, value):
        r = self._need("box")
        if self._on() and self._star_here() and not self._star(me):
            return
        try:
            r["taps"] += max(1, min(15, int(value or 1)))
        except (TypeError, ValueError):
            r["taps"] += 1
        if r["taps"] >= r["need"]:
            self._reveal()

    def _do_open(self, token, me, _):
        self._host(me)
        self._need("box")
        self._reveal()

    def _reveal(self):
        r = self.s["round"]
        self.s["phase"] = "reveal"
        if not self._on():
            self.s["done"].append(r["group"])

    def _laughs(self, answer):
        return sum(v == answer["id"] for v in self.s["round"]["votes"].values())

    def _score(self, token):
        return self.s["score"].setdefault(token, {"votes": 0, "stars": 0, "hints": 0})

    def _points(self, token):
        v, p = self._score(token), self.cfg.POINTS
        return v["votes"] * p["vote"] + v["stars"] * p["right"] + v["hints"] * p["hint"]

    def _do_star(self, token, me, value):
        """Ведущий отмечает, кто угадал. Повторное нажатие снимает отметку."""
        self._host(me)
        r = self._need("reveal")
        if self._on():
            raise GameError("В этом раунде очков нет")
        a = next((a for a in r["shown"] if a["id"] == value), None)
        if not a:
            raise GameError("Такого ответа нет")
        if self.s["players"].get(a["token"], {}).get("group") == r["group"]:
            raise GameError("Получатель не угадывает, очков ему не положено")
        on = value not in r["stars"]
        (r["stars"].append if on else r["stars"].remove)(value)
        self._score(a["token"])["stars"] += 1 if on else -1

    def _do_next(self, token, me, _):
        self._host(me)
        self._need("reveal")
        if self._on():
            self.s["bonus"], self.s["phase"] = "done", "final"
            return
        self.s["phase"] = "final" if len(self.s["done"]) == len(self.groups) else "wheel"

    def _do_reset(self, token, me, value):
        """Сначала: люди остаются. value='all': комната очищается, остается ведущий."""
        self._host(me)
        players = self.s["players"]
        self.s = self._fresh({token: me} if value == "all" else players)

    # ---------- время ----------
    def _online(self, p):
        return self.clock() - p["seen"] < ONLINE_SECONDS

    def _tick(self):
        r, now = self.s["round"], self.clock()
        if self.s["phase"] == "spin" and now >= r["t0"] + self.cfg.SPIN_SECONDS:
            self.s["phase"] = "answer"
        if self.s["phase"] == "answer" and now >= r["deadline"] + SAVE_GRACE:
            self._to_read()
            self._save()

    # ---------- что видит конкретный телефон ----------
    def view(self, token=None, code=""):
        with self.lock:
            self._tick()
            s, now = self.s, self.clock()
            me = s["players"].get(token)
            if me:
                me["seen"] = now
            out = {
                "now": now, "phase": s["phase"], "game": s["game"], "angle": s["angle"],
                "spinSeconds": self.cfg.SPIN_SECONDS, "answerSeconds": self.cfg.ANSWER_SECONDS,
                "me": me and {**{k: me[k] for k in ("id", "name", "group", "host")}, "score": self._points(token), "plays": self._plays(me),
                              "star": self._on() and self._star(me)},
                "points": self.cfg.POINTS,
                "invited": next((g["name"] for g in self.cfg.GROUPS if code and g["code"] == code), None),
                "groups": self._groups_view(),
                "bonus": {"heading": self.extra["heading"], "name": self.extra["name"]} if self._on() else None,
                "canBonus": self._can_bonus(me),
                "canReset": bool(me and me["host"] and not self._star(me)),
                "players": [{"id": p["id"], "name": p["name"], "group": p["group"],
                             "host": p["host"], "plays": self._plays(p), "online": self._online(p), "score": self._points(t)}
                            for t, p in s["players"].items()],
                "canSpin": bool(me and s["phase"] == "wheel" and self._can_spin(me)),
                "spinner": self.extra["id"] if self._on() and self._star_here() else s["done"][-1] if s["done"] and not self._on() else None,
                "round": self._round_view(token, me) if s["round"] else None,
            }
            if s["phase"] == "final":
                out["winners"], out["prize"] = self._winners(), self.cfg.PRIZE
            return out

    def _groups_view(self):
        s = self.s
        if self._on():  # на всех секторах один и тот же человек
            return [{"id": self.extra["id"], "name": self.extra["name"], "dative": self.extra["dative"],
                     "done": False, "title": None} for _ in self.cfg.GROUPS]
        return [{"id": g["id"], "name": g["name"], "dative": g["dative"], "done": g["id"] in s["done"],
                 "title": g["gift"].get("full", g["gift"]["title"]) if g["id"] in s["done"] else None}
                for g in self.cfg.GROUPS] + ([
                    {"id": self.extra["id"], "name": self.extra["name"], "dative": self.extra["dative"],
                     "done": True, "title": self.extra["gift"]["title"]}] if s["bonus"] == "done" else [])

    def _round_view(self, token, me):
        r, phase, players = self.s["round"], self.s["phase"], self.s["players"]
        if phase in ("lobby", "wheel", "final"):
            return None
        g = self._group(r["group"])
        out = {k: r[k] for k in ("by", "t0", "from", "to", "deadline", "taps", "need")}
        if phase == "spin":
            return out  # кому выпало, до остановки стрелки не говорим
        out["group"] = g["id"]
        mine = bool(me and me["group"] == g["id"])
        out["question"] = self.cfg.RECIPIENT_QUESTION if mine and phase == "answer" else g["question"]
        if self._on() and me and self._star(me):
            out["question"] = g["own_question"]
        out["clues"] = g["clues"][:r["hints"].get(token, 0)]  # только свои открытые
        out["clueTotal"] = len(g["clues"])
        out["ready"] = [players[t]["id"] for t, a in r["answers"].items() if a["done"] and t in players]
        out["my"] = r["answers"].get(token)
        if phase in ("read", "box", "reveal"):
            out["answers"] = []
            for a in r["shown"]:
                item = {"id": a["id"], "text": a["text"], "mine": a["token"] == token}
                if phase == "reveal":
                    p = players.get(a["token"], {"name": "Гость", "group": None})
                    item.update(author=p["name"], recipient=p["group"] == g["id"],
                                laughs=self._laughs(a),
                                star=a["id"] in r["stars"])
                out["answers"].append(item)
            out["vote"] = r["votes"].get(token)
            out["voted"] = len(r["votes"])
        if phase == "box":
            best = max((self._laughs(a) for a in r["shown"]), default=0)
            out["funny"] = [{"text": a["text"], "laughs": best,
                             "author": players.get(a["token"], {"name": "Гость"})["name"]}
                            for a in r["shown"] if best and self._laughs(a) == best]
        if phase == "reveal":
            out["gift"] = g["gift"]
        return out

    def _winners(self):
        """При равных очках выше тот, кто чаще угадывал, потом тот, кто брал меньше подсказок."""
        def rank(t):
            v = self._score(t)
            return self._points(t), v["stars"], -v["hints"]
        guests = [t for t, p in self.s["players"].items() if not p["host"]]
        best = max((rank(t) for t in guests), default=None)
        if not best or best[0] <= 0:
            return []
        return [self.s["players"][t]["name"] for t in guests if rank(t) == best]
