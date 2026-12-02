// MEOW WARRIOR — Dual-Transport Real Multiplayer System
// Supports: (1) Zero-setup multi-tab BroadcastChannel co-op (same browser)
//           (2) Authoritative WebSocket Server (server/index.js) for online 4-player co-op
(function (root) {
  function normalizeWsUrl(raw) {
    const s = (raw || '').trim();
    if (!s) return '';
    if (/^wss?:\/\//i.test(s)) return s;
    if (/^https:\/\//i.test(s)) return s.replace(/^https:\/\//i, 'wss://');
    if (/^http:\/\//i.test(s)) return s.replace(/^http:\/\//i, 'ws://');
    if (/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/i.test(s)) return 'ws://' + s;
    return 'wss://' + s;
  }


  const WS_CHUNK_BYTES = 3000;
  const WS_CHUNK_THRESHOLD = 3000;
  let chunkSeq = 0;
  function splitWsText(text) {
    const bytes = new TextEncoder().encode(text);
    if (bytes.length <= WS_CHUNK_THRESHOLD) return null;
    const parts = [];
    let start = 0;
    while (start < bytes.length) {
      let end = Math.min(start + WS_CHUNK_BYTES, bytes.length);
      while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
      parts.push(new TextDecoder().decode(bytes.subarray(start, end)));
      start = end;
    }
    return parts;
  }

  class MultiplayerClient {
    constructor() {
      this.playerId = 'p_' + Math.random().toString(36).slice(2, 8);
      this.playerName = 'เหมียว ' + this.playerId.slice(2, 5).toUpperCase();
      this.roomCode = null;
      this.isHost = false;
      this.transport = 'local'; // 'local' (BroadcastChannel) | 'ws'
      this.connStatus = 'idle'; // 'idle' | 'connecting' | 'connected' | 'local' | 'error'
      this.channel = null;
      this.ws = null;
      this._pingTimer = null;
      this._outQueue = [];
      this.players = new Map();
      this.processedEvents = new Set();
      this.handlers = {};
    }

    on(event, fn) {
      this.handlers[event] = fn;
    }

    emitLocal(event, payload) {
      if (this.handlers[event]) this.handlers[event](payload);
    }

    generateRoomCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    }

    createRoom(profile, wsUrl = '') {
      this.leaveRoom();
      this.roomCode = this.generateRoomCode();
      this.isHost = true;
      this.players.clear();
      this.processedEvents.clear();
      this.players.set(this.playerId, {
        id: this.playerId,
        name: profile.name || this.playerName,
        charId: profile.charId,
        variantId: profile.variantId,
        cosmeticId: profile.cosmeticId,
        ready: true,
        isHost: true,
        lives: 3,
        downed: false,
        eliminated: false
      });
      this._connect(wsUrl, 'create', profile);
      this.emitLocal('lobby_update', this.getLobbyState());
      return this.roomCode;
    }

    joinRoom(code, profile, wsUrl = '') {
      this.leaveRoom();
      this.roomCode = (code || '').trim().toUpperCase();
      if (!this.roomCode) return false;
      this.isHost = false;
      this.players.clear();
      this.processedEvents.clear();
      this.players.set(this.playerId, {
        id: this.playerId,
        name: profile.name || this.playerName,
        charId: profile.charId,
        variantId: profile.variantId,
        cosmeticId: profile.cosmeticId,
        ready: false,
        isHost: false,
        lives: 3,
        downed: false,
        eliminated: false
      });
      this._connect(wsUrl, 'join', profile);
      this.emitLocal('lobby_update', this.getLobbyState());
      return true;
    }

    _connect(rawWsUrl, action, profile) {
      const wsUrl = normalizeWsUrl(rawWsUrl);
      if (wsUrl) {
        try {
          this.transport = 'ws';
          this.connStatus = 'connecting';
          this._outQueue = [];
          this._rxChunk = null;
          const ws = new WebSocket(wsUrl);
          this.ws = ws;
          ws.onopen = () => {
            if (this.ws !== ws) return;
            this.connStatus = 'connected';
            this.send({
              type: action === 'create' ? 'create_room' : 'join_room',
              roomCode: this.roomCode,
              player: this.players.get(this.playerId)
            });
            while (this._outQueue.length) {
              const queued = this._outQueue.shift();
              try { ws.send(JSON.stringify(queued)); } catch (_) {}
            }
            if (this._pingTimer) clearInterval(this._pingTimer);
            this._pingTimer = setInterval(() => {
              if (this.ws && this.ws.readyState === 1) this.send({ type: 'ping' });
            }, 20000);
            this.emitLocal('lobby_update', this.getLobbyState());
          };
          ws.onmessage = ev => {
            this._handleRawMessage(ev.data);
          };
          ws.onerror = () => {
            if (this.ws !== ws) return;
            this.connStatus = 'error';
            this.emitLocal('net_error', 'เชื่อมต่อเซิร์ฟเวอร์ WebSocket ไม่ได้ (ถ้าใช้ Render Free อาจกำลังปลุกเซิร์ฟเวอร์ ลองกดใหม่อีกครั้งใน 30 วิ)');
            this.emitLocal('lobby_update', this.getLobbyState());
          };
          ws.onclose = () => {
            if (this.ws !== ws) return;
            if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
            if (this.connStatus === 'connected') {
              this.connStatus = 'error';
              this.emitLocal('net_error', 'การเชื่อมต่อกับเซิร์ฟเวอร์ถูกตัดขาด');
              this.emitLocal('lobby_update', this.getLobbyState());
            }
          };
          return;
        } catch (_) {}
      }
      // Browser BroadcastChannel real multi-tab co-op (same device/browser)
      this.transport = 'local';
      this.connStatus = 'local';
      if (typeof BroadcastChannel !== 'undefined') {
        this.channel = new BroadcastChannel('meow_warrior_room_' + this.roomCode);
        this.channel.onmessage = ev => this._handleMessage(ev.data);
        if (action === 'join') {
          this.send({ type: 'join_request', player: this.players.get(this.playerId) });
        }
      }
    }

    send(msg) {
      const packet = { ...msg, senderId: this.playerId, roomCode: this.roomCode };
      if (this.transport === 'ws' && this.ws) {
        if (this.ws.readyState === 1) {
          this._sendText(JSON.stringify(packet));
        } else if (this.ws.readyState === 0) {
          this._outQueue.push(packet);
        }
      } else if (this.channel) {
        this.channel.postMessage(packet);
      }
    }

    _sendText(text) {
      if (!this.ws || this.ws.readyState !== 1) return;
      const parts = splitWsText(text);
      if (!parts) {
        this.ws.send(text);
        return;
      }
      const id = 'c' + (++chunkSeq).toString(36);
      for (let i = 0; i < parts.length; i++) {
        this.ws.send(JSON.stringify({ __mw_chunk: { id, i, n: parts.length, d: parts[i] } }));
      }
    }

    _handleRawMessage(data) {
      let obj;
      try { obj = JSON.parse(data); } catch (_) { return; }
      if (obj && obj.__mw_chunk) {
        const c = obj.__mw_chunk;
        let st = this._rxChunk;
        if (!st || st.id !== c.id) st = this._rxChunk = { id: c.id, n: c.n, parts: [] };
        st.parts[c.i] = c.d;
        if (st.parts.filter(x => x !== undefined).length !== st.n) return;
        this._rxChunk = null;
        try { obj = JSON.parse(st.parts.join('')); } catch (_) { return; }
      }
      this._handleMessage(obj);
    }

    setReady(ready, profile) {
      const me = this.players.get(this.playerId);
      if (!me) return;
      me.ready = !!ready;
      if (profile) {
        me.name = profile.name || me.name;
        me.charId = profile.charId;
        me.variantId = profile.variantId;
        me.cosmeticId = profile.cosmeticId;
      }
      this.send({ type: 'player_update', player: me });
      this.emitLocal('lobby_update', this.getLobbyState());
    }

    broadcastStartRun(seedPayload) {
      if (!this.isHost) return;
      this.send({ type: 'start_run', payload: seedPayload });
    }

    broadcastPlayerState(state) {
      this.send({ type: 'player_state', state });
    }

    broadcastPlayerAttack(attack) {
      this.send({ type: 'player_attack', attack });
    }

    broadcastRoomWarp(warp) {
      this.send({ type: 'room_warp', warp });
    }

    broadcastHostSnapshot(snapshot) {
      if (!this.isHost) return;
      this.send({ type: 'host_snapshot', snapshot });
    }

    broadcastSharedReward(eventId, exp, coins) {
      if (this.processedEvents.has(eventId)) return false;
      this.processedEvents.add(eventId);
      this.send({ type: 'shared_reward', eventId, exp, coins });
      return true;
    }

    broadcastTeamMathEffect(correct) {
      this.send({ type: 'team_math_effect', correct });
    }

    broadcastRevive(targetId) {
      this.send({ type: 'revive_player', targetId });
    }

    _handleMessage(msg) {
      if (!msg) return;
      if (msg.type === 'pong') return;
      if (msg.type === 'net_error') {
        const errTxt = msg.error === 'Room not found'
          ? 'ไม่พบห้องนี้ — ตรวจสอบรหัสห้องและลิงก์เซิร์ฟเวอร์ให้ตรงกัน!'
          : (msg.error === 'Room is full (max 4 players)' ? 'ห้องเต็มแล้ว (สูงสุด 4 คน)' : (msg.error || 'เกิดข้อผิดพลาดในการเชื่อมต่อ'));
        this.leaveRoom();
        this.emitLocal('net_error', errTxt);
        this.emitLocal('lobby_update', this.getLobbyState());
        return;
      }
      if (msg.senderId === this.playerId) return;
      switch (msg.type) {
        case 'join_request':
          if (this.isHost && this.players.size < 4) {
            this.players.set(msg.player.id, { ...msg.player, isHost: false });
            this.send({ type: 'lobby_sync', players: Array.from(this.players.values()) });
            this.emitLocal('lobby_update', this.getLobbyState());
          }
          break;
        case 'lobby_sync':
          this.players.clear();
          for (const p of (msg.players || [])) this.players.set(p.id, p);
          const me = this.players.get(this.playerId);
          if (me) this.isHost = !!me.isHost;
          this.emitLocal('lobby_update', this.getLobbyState());
          break;
        case 'player_update':
          if (this.players.has(msg.player.id) || this.players.size < 4) {
            this.players.set(msg.player.id, msg.player);
            if (this.isHost && this.transport === 'local') {
              this.send({ type: 'lobby_sync', players: Array.from(this.players.values()) });
            }
            this.emitLocal('lobby_update', this.getLobbyState());
          }
          break;
        case 'player_leave':
          this.players.delete(msg.senderId);
          this.emitLocal('lobby_update', this.getLobbyState());
          break;
        case 'start_run':
          this.emitLocal('start_run', msg.payload);
          break;
        case 'player_state':
          this.emitLocal('remote_player_state', msg.state);
          break;
        case 'player_attack':
          this.emitLocal('remote_player_attack', msg.attack);
          break;
        case 'room_warp':
          this.emitLocal('remote_room_warp', msg.warp);
          break;
        case 'host_snapshot':
          if (!this.isHost) this.emitLocal('host_snapshot', msg.snapshot);
          break;
        case 'shared_reward':
          if (!this.processedEvents.has(msg.eventId)) {
            this.processedEvents.add(msg.eventId);
            this.emitLocal('shared_reward', { exp: msg.exp, coins: msg.coins, eventId: msg.eventId });
          }
          break;
        case 'team_math_effect':
          this.emitLocal('team_math_effect', msg.correct);
          break;
        case 'revive_player':
          this.emitLocal('revive_player', msg.targetId);
          break;
      }
    }

    getLobbyState() {
      return {
        roomCode: this.roomCode,
        isHost: this.isHost,
        playerId: this.playerId,
        players: Array.from(this.players.values()),
        transport: this.transport,
        connStatus: this.connStatus
      };
    }

    leaveRoom() {
      if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
      if (this.roomCode) {
        this.send({ type: 'player_leave' });
      }
      if (this.channel) {
        try { this.channel.close(); } catch (_) {}
        this.channel = null;
      }
      if (this.ws) {
        const oldWs = this.ws;
        this.ws = null;
        try { oldWs.close(); } catch (_) {}
      }
      this._outQueue = [];
      this._rxChunk = null;
      this.roomCode = null;
      this.isHost = false;
      this.connStatus = 'idle';
      this.players.clear();
    }
  }

  MultiplayerClient.normalizeWsUrl = normalizeWsUrl;
  if (typeof module !== 'undefined' && module.exports) module.exports = MultiplayerClient;
  else root.MeowMultiplayer = MultiplayerClient;
})(typeof window !== 'undefined' ? window : globalThis);
