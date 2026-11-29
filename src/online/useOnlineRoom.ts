import { useCallback, useEffect, useRef, useState } from "react";
import Peer, { type DataConnection } from "peerjs";
import type { Settings } from "@/game/types";
import { uid } from "@/game/letters";
import type { NetMsg, OnlineRole, OnlineState, OnlineStatus } from "./types";
import {
  addChatMessage,
  addGuest,
  closeOnlineWriting,
  confirmOnlineRound,
  initialOnlineState,
  newRoomCode,
  nextOnlineRound,
  normalizeRoomCode,
  patchOnlineSettings,
  peerIdForRoom,
  rematchOnline,
  sanitizePlayerName,
  setOnlineLetter,
  setPlayerPresence,
  startOnlineGame,
  submitOnline,
  toggleOnlineInvalid,
} from "./room";

export interface OnlineRoomApi {
  state: OnlineState | null;
  role: OnlineRole | null;
  myId: string;
  status: OnlineStatus;
  error: string | null;
  createRoom: (name: string) => void;
  joinRoom: (code: string, name: string, reuseId?: string) => void;
  leave: () => void;
  reconnect: () => void;
  submit: (answers: Record<string, string>, elapsed: number) => void;
  sendChat: (text: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  start: () => void;
  chooseLetter: (letter: string) => void;
  closeWriting: () => void;
  toggleInvalid: (playerId: string, categoryId: string, value: boolean) => void;
  confirm: () => void;
  next: () => void;
  rematch: () => void;
  kick: (playerId: string) => void;
}

function describeError(type: string): string {
  switch (type) {
    case "peer-unavailable":
      return "No encontramos la sala. Revisa el código de 5 caracteres.";
    case "network":
    case "server-error":
    case "socket-error":
    case "socket-closed":
      return "No hay conexión con el servidor de salas. Comprueba tu internet.";
    case "browser-incompatible":
    case "webrtc":
      return "Este navegador no permite la conexión entre dispositivos.";
    case "invalid-id":
    case "invalid-key":
      return "El servidor de salas rechazó la conexión. Inténtalo de nuevo.";
    default:
      return "No se pudo conectar. Puede ser la red o un firewall; inténtalo otra vez.";
  }
}

export function useOnlineRoom(defaults: Settings): OnlineRoomApi {
  const [state, setState] = useState<OnlineState | null>(null);
  const [role, setRole] = useState<OnlineRole | null>(null);
  const [myId, setMyId] = useState("");
  const [status, setStatus] = useState<OnlineStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const settingsRef = useRef(defaults);
  settingsRef.current = defaults;
  const stateRef = useRef<OnlineState | null>(null);
  const roleRef = useRef<OnlineRole | null>(null);
  const myIdRef = useRef("");
  const peerRef = useRef<Peer | null>(null);
  const hostConnRef = useRef<DataConnection | null>(null);
  const connsRef = useRef<Map<string, DataConnection>>(new Map());
  const peerPlayersRef = useRef<Map<string, string>>(new Map());
  const timersRef = useRef<number[]>([]);
  const intentionalRef = useRef(false);
  const guestInfoRef = useRef<{ code: string; name: string; playerId: string } | null>(null);
  const rejectedRef = useRef(false);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const setRoom = useCallback((s: OnlineState) => {
    stateRef.current = s;
    setState(s);
  }, []);

  const teardown = useCallback(() => {
    clearTimers();
    connsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {
        /* noop */
      }
    });
    connsRef.current.clear();
    peerPlayersRef.current.clear();
    try {
      hostConnRef.current?.close();
    } catch {
      /* noop */
    }
    hostConnRef.current = null;
    try {
      peerRef.current?.destroy();
    } catch {
      /* noop */
    }
    peerRef.current = null;
  }, [clearTimers]);

  useEffect(() => {
    return () => {
      intentionalRef.current = true;
      teardown();
    };
  }, [teardown]);

  const safeSend = (conn: DataConnection, msg: NetMsg) => {
    try {
      if (conn.open) conn.send(msg);
    } catch {
      /* la conexión se cerró */
    }
  };

  const publish = useCallback(
    (next: OnlineState) => {
      setRoom(next);
      connsRef.current.forEach((conn) => {
        if (conn.open) safeSend(conn, { t: "state", state: next });
      });
    },
    [setRoom],
  );

  const hostApply = useCallback(
    (fn: (s: OnlineState) => OnlineState) => {
      if (roleRef.current !== "host") return;
      const cur = stateRef.current;
      if (!cur) return;
      publish(fn(cur));
    },
    [publish],
  );

  const onHostData = (conn: DataConnection, raw: unknown) => {
    const msg = raw as NetMsg;
    const cur = stateRef.current;
    if (!msg || !cur) return;
    if (msg.t === "join") {
      const playerId = msg.playerId || uid();
      const res = addGuest(cur, playerId, msg.name);
      if (!res.accepted) {
        safeSend(conn, { t: "reject", reason: res.reason ?? "No se pudo entrar en la sala." });
        later(() => {
          try {
            conn.close();
          } catch {
            /* noop */
          }
        }, 300);
        return;
      }
      peerPlayersRef.current.set(conn.peer, playerId);
      connsRef.current.set(conn.peer, conn);
      safeSend(conn, { t: "welcome", playerId, code: cur.code });
      publish(res.state);
      return;
    }
    const pid = peerPlayersRef.current.get(conn.peer);
    if (!pid) return;
    if (msg.t === "submit") publish(submitOnline(cur, pid, msg.answers, msg.elapsed));
    else if (msg.t === "chat") {
      const p = cur.players.find((x) => x.id === pid);
      publish(addChatMessage(cur, pid, p?.name ?? "Jugador", p?.color ?? 0, msg.text));
    } else if (msg.t === "leave") publish(setPlayerPresence(cur, pid, false));
  };

  const createRoom = useCallback(
    (name: string) => {
      teardown();
      intentionalRef.current = false;
      clearTimers();
      setError(null);
      setState(null);
      setStatus("creating");
      setRole("host");
      roleRef.current = "host";
      const hostId = uid();
      myIdRef.current = hostId;
      setMyId(hostId);
      let attempts = 0;

      const attempt = () => {
        const code = newRoomCode(5);
        let opened = false;
        let peer: Peer;
        try {
          peer = new Peer(peerIdForRoom(code), { debug: 0 });
        } catch {
          setStatus("error");
          setError("Este navegador no permite conexiones en línea.");
          return;
        }
        peerRef.current = peer;
        const failTimer = window.setTimeout(() => {
          if (!opened) {
            setStatus("error");
            setError("El servidor de salas no responde. Comprueba tu conexión e inténtalo de nuevo.");
            try {
              peer.destroy();
            } catch {
              /* noop */
            }
          }
        }, 15000);
        timersRef.current.push(failTimer);

        peer.on("open", () => {
          opened = true;
          window.clearTimeout(failTimer);
          setRoom(initialOnlineState(settingsRef.current, sanitizePlayerName(name), code, hostId));
          setStatus("connected");
          setError(null);
        });

        peer.on("connection", (conn) => {
          conn.on("data", (data) => onHostData(conn, data));
          conn.on("close", () => {
            const pid = peerPlayersRef.current.get(conn.peer);
            connsRef.current.delete(conn.peer);
            peerPlayersRef.current.delete(conn.peer);
            if (pid && stateRef.current) publish(setPlayerPresence(stateRef.current, pid, false));
          });
          conn.on("error", () => {
            /* la sala sigue; el invitado puede reconectar */
          });
        });

        peer.on("disconnected", () => {
          if (intentionalRef.current || !opened) return;
          setStatus("reconnecting");
          try {
            peer.reconnect();
          } catch {
            /* noop */
          }
        });
        peer.on("close", () => {
          if (!intentionalRef.current && opened) setStatus("closed");
        });

        peer.on("error", (err) => {
          const type = (err as { type?: string }).type ?? "network";
          if (type === "unavailable-id" && attempts < 3) {
            attempts += 1;
            try {
              peer.destroy();
            } catch {
              /* noop */
            }
            attempt();
            return;
          }
          setStatus(type === "peer-unavailable" ? "connected" : "error");
          setError(describeError(type));
        });
      };
      attempt();
    },
    [clearTimers, publish, setRoom, teardown],
  );

  const joinRoom = useCallback(
    (rawCode: string, name: string, reuseId?: string) => {
      const code = normalizeRoomCode(rawCode);
      if (code.length !== 5) {
        setStatus("error");
        setError("El código debe tener 5 caracteres (por ejemplo AB3CD).");
        return;
      }
      teardown();
      intentionalRef.current = false;
      clearTimers();
      setState(null);
      rejectedRef.current = false;
      setError(null);
      setStatus("joining");
      setRole("guest");
      roleRef.current = "guest";
      const playerId = reuseId || uid();
      const cleanName = sanitizePlayerName(name);
      myIdRef.current = playerId;
      setMyId(playerId);
      guestInfoRef.current = { code, name: cleanName, playerId };

      let settled = false;
      const fail = (msg: string) => {
        if (settled) return;
        settled = true;
        setStatus("error");
        setError(msg);
        try {
          peerRef.current?.destroy();
        } catch {
          /* noop */
        }
      };
      const joinTimeout = window.setTimeout(() => fail("No se pudo contactar con la sala. Revisa el código y tu conexión."), 16000);
      timersRef.current.push(joinTimeout);

      let peer: Peer;
      try {
        peer = new Peer({ debug: 0 });
      } catch {
        fail("Este navegador no permite conexiones en línea.");
        return;
      }
      peerRef.current = peer;

      peer.on("open", () => {
        try {
          const conn = peer.connect(peerIdForRoom(code), { reliable: true });
          hostConnRef.current = conn;
          conn.on("open", () => {
            settled = true;
            window.clearTimeout(joinTimeout);
            setStatus("reconnecting");
            safeSend(conn, { t: "join", playerId, name: cleanName });
          });
          conn.on("data", (raw) => {
            const msg = raw as NetMsg;
            if (msg.t === "welcome") {
              myIdRef.current = msg.playerId;
              setMyId(msg.playerId);
              setStatus("connected");
            } else if (msg.t === "state") {
              setRoom(msg.state);
              setStatus("connected");
              setError(null);
            } else if (msg.t === "reject") {
              rejectedRef.current = true;
              setError(msg.reason);
              setStatus("closed");
              setState(null);
              try {
                conn.close();
              } catch {
                /* noop */
              }
            }
          });
          conn.on("close", () => {
            if (intentionalRef.current || rejectedRef.current) return;
            setStatus("closed");
            setError("Se perdió la conexión con el anfitrión.");
          });
          conn.on("error", () => {
            if (settled) setError("La conexión entre dispositivos falló. Prueba a reconectar.");
          });
        } catch {
          fail("No se pudo iniciar la conexión con la sala.");
        }
      });

      peer.on("error", (err) => {
        const type = (err as { type?: string }).type ?? "network";
        fail(describeError(type));
      });
      peer.on("close", () => {
        if (!intentionalRef.current && guestInfoRef.current) {
          setStatus((s) => (s === "connected" ? "closed" : s));
          setError((e) => e ?? "Se perdió la conexión con el anfitrión.");
        }
      });
    },
    [clearTimers, setRoom, teardown],
  );

  const leave = useCallback(() => {
    intentionalRef.current = true;
    if (roleRef.current === "guest" && hostConnRef.current) safeSend(hostConnRef.current, { t: "leave" });
    teardown();
    guestInfoRef.current = null;
    roleRef.current = null;
    stateRef.current = null;
    setState(null);
    setRole(null);
    setStatus("idle");
    setError(null);
    setMyId("");
  }, [teardown]);

  const reconnect = useCallback(() => {
    const info = guestInfoRef.current;
    if (!info) {
      setError("Vuelve a entrar con el código de la sala.");
      return;
    }
    joinRoom(info.code, info.name, info.playerId);
  }, [joinRoom]);

  const submit = useCallback(
    (answers: Record<string, string>, elapsed: number) => {
      const cur = stateRef.current;
      if (!cur || cur.stage !== "writing") return;
      if (roleRef.current === "host") {
        publish(submitOnline(cur, myIdRef.current, answers, elapsed));
      } else if (hostConnRef.current) {
        safeSend(hostConnRef.current, { t: "submit", answers, elapsed });
      }
    },
    [publish],
  );

  const sendChat = useCallback(
    (text: string) => {
      const cur = stateRef.current;
      if (!cur) return;
      if (roleRef.current === "host") {
        const me = cur.players.find((p) => p.id === myIdRef.current);
        publish(addChatMessage(cur, myIdRef.current, me?.name ?? "Yo", me?.color ?? 0, text));
      } else if (hostConnRef.current) {
        safeSend(hostConnRef.current, { t: "chat", text });
      }
    },
    [publish],
  );

  const updateSettings = useCallback((patch: Partial<Settings>) => hostApply((s) => patchOnlineSettings(s, patch)), [hostApply]);
  const start = useCallback(() => hostApply(startOnlineGame), [hostApply]);
  const chooseLetter = useCallback((letter: string) => hostApply((s) => setOnlineLetter(s, letter)), [hostApply]);
  const closeWriting = useCallback(() => hostApply(closeOnlineWriting), [hostApply]);
  const toggleInvalid = useCallback(
    (playerId: string, categoryId: string, value: boolean) => hostApply((s) => toggleOnlineInvalid(s, playerId, categoryId, value)),
    [hostApply],
  );
  const confirm = useCallback(() => hostApply(confirmOnlineRound), [hostApply]);
  const next = useCallback(() => hostApply(nextOnlineRound), [hostApply]);
  const rematch = useCallback(() => hostApply(rematchOnline), [hostApply]);

  const kick = useCallback(
    (playerId: string) => {
      if (roleRef.current !== "host") return;
      const cur = stateRef.current;
      if (!cur) return;
      connsRef.current.forEach((conn, peerKey) => {
        if (peerPlayersRef.current.get(peerKey) === playerId) {
          safeSend(conn, { t: "reject", reason: "El anfitrión te sacó de la sala." });
          try {
            conn.close();
          } catch {
            /* noop */
          }
          connsRef.current.delete(peerKey);
          peerPlayersRef.current.delete(peerKey);
        }
      });
      publish(setPlayerPresence(cur, playerId, false));
    },
    [publish],
  );

  return {
    state,
    role,
    myId,
    status,
    error,
    createRoom,
    joinRoom,
    leave,
    reconnect,
    submit,
    sendChat,
    updateSettings,
    start,
    chooseLetter,
    closeWriting,
    toggleInvalid,
    confirm,
    next,
    rematch,
    kick,
  };
}
