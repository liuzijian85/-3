// 《真人格斗》云端版：静态游戏页面 + WebSocket 房间中继
// 朋友打开网址 -> 输 6 位房间码 -> 本服务器在两人之间转发对局消息。
// 不需要长码、不需要 TURN、不需要直连打洞。

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ws") {
      const room = (url.searchParams.get("room") || "").toUpperCase();
      const role = url.searchParams.get("role");
      if (!/^[A-Z0-9]{6}$/.test(room) || (role !== "host" && role !== "guest")) {
        return new Response("bad room or role", { status: 400 });
      }
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("expected websocket", { status: 426 });
      }
      const id = env.ROOMS.idFromName(room);
      const stub = env.ROOMS.get(id);
      return stub.fetch(request);
    }
    // 其余路径交给静态资源（public/index.html）
    return env.ASSETS.fetch(request);
  },
};

// 一个房间 = 一个 Durable Object，里面最多两个 WebSocket（房主 + 客人）
export class Room {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");
    const hostSockets = this.state.getWebSockets("host");
    const guestSockets = this.state.getWebSockets("guest");

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    const reject = (message) => {
      server.accept();
      server.send(JSON.stringify({ t: "__sys", event: "error", message }));
      server.close(1008, message);
      return new Response(null, { status: 101, webSocket: client });
    };

    if (role === "host" && hostSockets.length > 0) {
      return reject("这个房间码已被占用，重新创建房间换个码。");
    }
    if (role === "guest" && hostSockets.length === 0) {
      return reject("房间不存在：确认房主已创建房间、房间码没输错。");
    }
    if (role === "guest" && guestSockets.length > 0) {
      return reject("房间已满（已有客人），让房主重新创建房间。");
    }

    this.state.acceptWebSocket(server, [role]);

    if (role === "host") {
      server.send(JSON.stringify({ t: "__sys", event: "waiting" }));
    } else {
      // 客人进来，双方都就绪
      const ready = JSON.stringify({ t: "__sys", event: "ready" });
      server.send(ready);
      for (const s of hostSockets) {
        try { s.send(ready); } catch (e) {}
      }
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  // 收到一方的消息，原样转发给另一方
  async webSocketMessage(ws, message) {
    const tags = this.state.getTags(ws);
    const otherRole = tags.includes("host") ? "guest" : "host";
    for (const s of this.state.getWebSockets(otherRole)) {
      try { s.send(message); } catch (e) {}
    }
  }

  async webSocketClose(ws) {
    const tags = this.state.getTags(ws);
    const otherRole = tags.includes("host") ? "guest" : "host";
    const note = JSON.stringify({ t: "__sys", event: "peer-left" });
    for (const s of this.state.getWebSockets(otherRole)) {
      try { s.send(note); } catch (e) {}
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}
