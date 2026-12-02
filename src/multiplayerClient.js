// MEOW WARRIOR — Dual-Transport Real Multiplayer System
// Supports: (1) Zero-setup multi-tab BroadcastChannel co-op (works in browser & Canvas)
//           (2) Authoritative WebSocket Server (server/index.js) for online 4-player co-op
(function (root) {
  class MultiplayerClient {
    constructor() {
      this.playerId = 'p_' + Math.random().toString(36).slice(2, 8);
      this.playerName = 'เหมียว ' + this.playerId.slice(2, 5).toUpperCase();
      this.roomCode = null;
      this.isHost = false;
      this.transport = 'local'; // 'local' (BroadcastChannel) | 'ws'
      this.channel = null;
      this.ws = null;
      this.players = new Map(); // id -> { id, name, charId, variantId, cosmeticId, ready, x, y, hp, maxHp, lives, downed, eliminated, weaponId, vx, vy }
      this.processedEvents = new Set(); // Prevents duplicate shared reward crediting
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
      return true;
    }

    _connect(wsUrl, action, profile) {
      if (wsUrl && /^wss?:\/\//i.test(wsUrl)) {
        try {
          this.transport = 'ws';
          this.ws = new WebSocket(wsUrl);
          this.ws.onopen = () => {
            this.send({ type: action === 'create' ? 'create_room' : 'join_room', roomCode: this.roomCode, player: this.players.get(this.playerId) });
          };
          this.ws.onmessage = ev => {
            try { this._handleMessage(JSON.parse(ev.data)); } catch (_) {}
          };
          this.ws.onerror = () => this.emitLocal('net_error', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กำลังสลับไปโหมดเล่นร่วมกันในเบราว์เซอร์แทน');
          return;
        } catch (_) {}
      }
      // Browser BroadcastChannel real multi-tab co-op
      this.transport = 'local';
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
      if (this.transport === 'ws' && this.ws && this.ws.readyState === 1) {
        this.ws.send(JSON.stringify(packet));
      } else if (this.channel) {
        this.channel.postMessage(packet);
      }
    }

    setReady(ready, profile) {
      const me = this.players.get(this.playerId);
      if (!me) return;
      me.ready = !!ready;
      if (profile) {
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
      if (!msg || msg.senderId === this.playerId) return;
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
          for (const p of msg.players) this.players.set(p.id, p);
          this.emitLocal('lobby_update', this.getLobbyState());
          break;
        case 'player_update':
          if (this.players.has(msg.player.id) || this.players.size < 4) {
            this.players.set(msg.player.id, msg.player);
            if (this.isHost) this.send({ type: 'lobby_sync', players: Array.from(this.players.values()) });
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
        transport: this.transport
      };
    }

    leaveRoom() {
      if (this.roomCode) {
        this.send({ type: 'player_leave' });
      }
      if (this.channel) {
        this.channel.close();
        this.channel = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch (_) {}
        this.ws = null;
      }
      this.roomCode = null;
      this.isHost = false;
      this.players.clear();
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = MultiplayerClient;
  else root.MeowMultiplayer = MultiplayerClient;
})(typeof window !== 'undefined' ? window : globalThis);
