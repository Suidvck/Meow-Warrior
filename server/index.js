// MEOW WARRIOR — Authoritative Node.js WebSocket Multiplayer Server (Max 4 Players / Room)
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PUBLIC_ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (_) {
    res.writeHead(400); return res.end('Bad Request');
  }
  if (pathname === '/') pathname = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC_ROOT, pathname));
  if (!filePath.startsWith(PUBLIC_ROOT + path.sep)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Content-Length': stat.size };
    if (pathname.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    else if (type.startsWith('text/') || type.includes('javascript') || type.includes('json')) headers['Cache-Control'] = 'no-cache';
    else headers['Cache-Control'] = 'public, max-age=3600';
    const compressible = /^(text\/|application\/(javascript|json|manifest)|image\/svg)/.test(type);
    if (compressible && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      delete headers['Content-Length'];
      res.writeHead(200, headers);
      return fs.createReadStream(filePath).pipe(zlib.createGzip({ level: 6 })).pipe(res);
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

const DungeonGen = require('../src/dungeonGenerator.js');
const MathSystem = require('../src/mathDatabase.js');

// Zero-dependency RFC 6455 WebSocket upgrade + framing for standalone Node 18 execution

// Render's free WebSocket proxy drops frames larger than ~4KB, so large
// messages are split into small chunk envelopes and reassembled on the peer.
const WS_CHUNK_BYTES = 3000;
const WS_CHUNK_THRESHOLD = 3000;
function splitWsText(text) {
  const buf = Buffer.from(text, 'utf8');
  if (buf.length <= WS_CHUNK_THRESHOLD) return null;
  const parts = [];
  let start = 0;
  while (start < buf.length) {
    let end = Math.min(start + WS_CHUNK_BYTES, buf.length);
    while (end < buf.length && (buf[end] & 0xc0) === 0x80) end--;
    parts.push(buf.subarray(start, end).toString('utf8'));
    start = end;
  }
  return parts;
}

class MiniWSServer {
  static _chunkSeq = 0;
  constructor(server) {
    this.clients = new Set();
    server.on('upgrade', (req, socket) => {
      const key = req.headers['sec-websocket-key'];
      if (!key) return socket.destroy();
      const accept = crypto.createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');
      try { socket.setNoDelay(true); socket.setKeepAlive(true, 15000); } catch (_) {}
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
      );
      const client = {
        socket, id: null, roomCode: null,
        send: (obj) => this._sendFrame(socket, JSON.stringify(obj)),
        sendRaw: (buf) => { if (!socket.destroyed) { try { socket.write(buf); } catch (_) {} } }
      };
      this.clients.add(client);
      let buf = Buffer.alloc(0);
      socket.on('data', chunk => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 2) {
          const opcode = buf[0] & 0x0f;
          const masked = (buf[1] & 0x80) !== 0;
          let len = buf[1] & 0x7f;
          let offset = 2;
          if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); offset = 4; }
          else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); offset = 10; }
          const maskLen = masked ? 4 : 0;
          if (buf.length < offset + maskLen + len) break;
          const payload = buf.subarray(offset + maskLen, offset + maskLen + len);
          if (masked) {
            const mask = buf.subarray(offset, offset + 4);
            for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
          }
          buf = buf.subarray(offset + maskLen + len);
          if (opcode === 8) { socket.end(); break; }
          if (opcode === 9) {
            // Reply to WebSocket Ping frame with Pong (0x8A) so cloud proxies (Render/Railway) keep connection alive
            try {
              const pongHdr = payload.length < 126 ? Buffer.from([0x8a, payload.length]) : Buffer.from([0x8a, 0]);
              socket.write(payload.length < 126 ? Buffer.concat([pongHdr, payload]) : pongHdr);
            } catch (_) {}
            continue;
          }
          if (opcode === 10) continue; // Pong frame
          if (opcode === 1 && this.onMessage) {
            try {
              const obj = JSON.parse(payload.toString('utf8'));
              if (obj && obj.__mw_chunk) {
                const c = obj.__mw_chunk;
                let st = client._rxChunk;
                if (!st || st.id !== c.id) st = client._rxChunk = { id: c.id, n: c.n, parts: [] };
                st.parts[c.i] = c.d;
                if (st.parts.filter(x => x !== undefined).length === st.n) {
                  client._rxChunk = null;
                  this.onMessage(client, JSON.parse(st.parts.join('')));
                }
              } else {
                this.onMessage(client, obj);
              }
            } catch (_) {}
          }
        }
      });
      socket.on('close', () => {
        this.clients.delete(client);
        if (this.onClose) this.onClose(client);
      });
      socket.on('error', () => {
        this.clients.delete(client);
        if (this.onClose) this.onClose(client);
      });
    });
  }

  static encodeFrame(text) {
    const data = Buffer.from(text, 'utf8');
    let header;
    if (data.length < 126) {
      header = Buffer.from([0x81, data.length]);
    } else if (data.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81; header[1] = 126; header.writeUInt16BE(data.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(data.length), 2);
    }
    return Buffer.concat([header, data]);
  }

  _sendFrame(socket, text) {
    if (socket.destroyed) return;
    try {
      const parts = splitWsText(text);
      if (!parts) {
        socket.write(MiniWSServer.encodeFrame(text));
        return;
      }
      const id = (++MiniWSServer._chunkSeq).toString(36);
      for (let i = 0; i < parts.length; i++) {
        socket.write(MiniWSServer.encodeFrame(JSON.stringify({ __mw_chunk: { id, i, n: parts.length, d: parts[i] } })));
      }
    } catch (_) {}
  }
}

class AuthoritativeRoomServer {
  constructor() {
    this.rooms = new Map(); // roomCode -> { code, hostId, players: Map, state, processedRewardIds: Set, sharedExp, sharedCoins, world, stage }
  }

  createRoom(code, hostPlayer, client) {
    const roomCode = (code || Math.random().toString(36).slice(2, 6)).toUpperCase();
    const room = {
      code: roomCode,
      hostId: hostPlayer.id,
      players: new Map(),
      clients: new Map(),
      processedRewardIds: new Set(),
      sharedExp: 0,
      sharedCoins: 0,
      world: 1,
      stage: 1,
      inRun: false,
      dungeon: null
    };
    this._addPlayer(room, hostPlayer, client, true);
    this.rooms.set(roomCode, room);
    return room;
  }

  joinRoom(code, player, client) {
    const room = this.rooms.get((code || '').toUpperCase());
    if (!room) return { error: 'Room not found' };
    if (room.players.size >= 4) return { error: 'Room is full (max 4 players)' };
    this._addPlayer(room, player, client, false);
    this.broadcast(room, { type: 'lobby_sync', players: Array.from(room.players.values()) });
    return { room };
  }

  _addPlayer(room, player, client, isHost) {
    let baseName = (player.name || 'เหมียวนักรบ').trim().slice(0, 16) || 'เหมียวนักรบ';
    const existingNames = new Set(Array.from(room.players.values()).filter(x => x.id !== player.id).map(x => x.name));
    let finalName = baseName;
    let suffix = 2;
    while (existingNames.has(finalName)) {
      finalName = `${baseName} (${suffix++})`;
    }
    const p = { ...player, name: finalName, isHost, lives: 3, downed: false, eliminated: false };
    room.players.set(p.id, p);
    if (client) {
      client.id = p.id;
      client.roomCode = room.code;
      room.clients.set(p.id, client);
    }
  }

  creditSharedReward(roomCode, eventId, exp, coins) {
    const room = this.rooms.get(roomCode);
    if (!room || room.processedRewardIds.has(eventId)) return false;
    room.processedRewardIds.add(eventId);
    room.sharedExp += Math.max(0, Number(exp) || 0);
    room.sharedCoins += Math.max(0, Number(coins) || 0);
    this.broadcast(room, { type: 'shared_reward', eventId, exp, coins, totalExp: room.sharedExp, totalCoins: room.sharedCoins });
    return true;
  }

  handlePlayerDeath(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    const p = room && room.players.get(playerId);
    if (!p || p.eliminated) return null;
    if (p.lives > 1) {
      p.lives -= 1;
      p.downed = true;
    } else {
      p.lives = 0;
      p.downed = false;
      p.eliminated = true;
    }
    this.broadcast(room, { type: 'player_status', player: p });
    return p;
  }

  revivePlayer(roomCode, targetId) {
    const room = this.rooms.get(roomCode);
    const p = room && room.players.get(targetId);
    if (!p || p.eliminated || !p.downed) return false;
    p.downed = false;
    this.broadcast(room, { type: 'revive_player', targetId, lives: p.lives });
    return true;
  }

  issueIndividualMath(roomCode, tier) {
    const room = this.rooms.get(roomCode);
    if (!room) return {};
    const assigned = {};
    for (const [pid, client] of room.clients.entries()) {
      const q = MathSystem.getQuestion(tier, room.world);
      assigned[pid] = q;
      client.send({ type: 'math_question', tier, question: q });
    }
    return assigned;
  }

  removePlayer(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    room.players.delete(playerId);
    room.clients.delete(playerId);
    if (room.players.size === 0) {
      this.rooms.delete(roomCode);
    } else {
      if (room.hostId === playerId) {
        const nextHost = room.players.values().next().value;
        nextHost.isHost = true;
        room.hostId = nextHost.id;
      }
      this.broadcast(room, { type: 'lobby_sync', players: Array.from(room.players.values()) });
    }
  }

  broadcast(room, msg, excludeId = null) {
    const frame = MiniWSServer.encodeFrame(JSON.stringify(msg));
    for (const [pid, client] of room.clients.entries()) {
      if (pid !== excludeId) {
        if (client.sendRaw) client.sendRaw(frame);
        else client.send(msg);
      }
    }
  }
}

function startServer(port = process.env.PORT || 8080) {
  const manager = new AuthoritativeRoomServer();
  const server = http.createServer((req, res) => {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/health' || pathname === '/api/status') {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      });
      return res.end(JSON.stringify({ ok: true, service: 'MEOW WARRIOR Authoritative Server', activeRooms: manager.rooms.size }));
    }
    serveStatic(req, res);
  });
  const wss = new MiniWSServer(server);
  wss.onMessage = (client, msg) => {
    switch (msg.type) {
      case 'create_room': {
        const room = manager.createRoom(msg.roomCode, msg.player, client);
        client.send({ type: 'lobby_sync', players: Array.from(room.players.values()) });
        break;
      }
      case 'join_room': {
        const res = manager.joinRoom(msg.roomCode, msg.player, client);
        if (res.error) client.send({ type: 'net_error', error: res.error });
        break;
      }
      case 'player_update': {
        const room = manager.rooms.get(client.roomCode);
        if (room && room.players.has(msg.player.id)) {
          room.players.set(msg.player.id, { ...room.players.get(msg.player.id), ...msg.player });
          manager.broadcast(room, { type: 'lobby_sync', players: Array.from(room.players.values()) });
        }
        break;
      }
      case 'ping': {
        client.send({ type: 'pong', ts: Date.now() });
        break;
      }
      case 'player_leave': {
        if (client.roomCode && client.id) manager.removePlayer(client.roomCode, client.id);
        client.roomCode = null;
        break;
      }
      case 'start_run': {
        const room = manager.rooms.get(client.roomCode);
        const everyoneReady = room && room.players.size > 0 &&
          Array.from(room.players.values()).every(p => p.ready);
        if (room && room.hostId === client.id && everyoneReady) {
          room.inRun = true;
          room.sharedCoins = 0;
          room.sharedExp = 0;
          room.dungeon = DungeonGen.generateStage(1, 1);
          // Exclude host so host doesn't double-trigger start_run!
          manager.broadcast(room, { type: 'start_run', payload: msg.payload || { world: 1, stage: 1 }, senderId: client.id }, client.id);
        }
        break;
      }
      case 'shared_reward':
        manager.creditSharedReward(client.roomCode, msg.eventId, msg.exp, msg.coins);
        break;
      case 'revive_player':
        manager.revivePlayer(client.roomCode, msg.targetId);
        break;
      default: {
        const room = manager.rooms.get(client.roomCode);
        if (room) manager.broadcast(room, msg, client.id);
      }
    }
  };
  wss.onClose = (client) => {
    if (client.roomCode && client.id) manager.removePlayer(client.roomCode, client.id);
  };
  server.listen(port, '0.0.0.0', () => console.log(`MEOW WARRIOR Server listening on 0.0.0.0:${port}`));
  return { server, manager };
}

if (require.main === module) startServer();
module.exports = { AuthoritativeRoomServer, startServer };
