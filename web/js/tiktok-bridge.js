/**
 * Slime Ustası LIVE - Gerçek TikTok LIVE WebSocket Köprüsü & Ayrı Demo Simülasyonu
 * ÖNEMLİ: Gerçek bağlantı yoksa asla bağlıymış gibi sahte durum göstermez.
 */

window.TikTokBridge = (function () {
  const { GIFTS, DEMO_USERS, findGiftByNameOrId } = window.SLIME_DATA;

  class LiveBridge {
    constructor({ onStatusChange, onGiftEvent, onLog }) {
      this.onStatusChange = onStatusChange || (() => {});
      this.onGiftEvent = onGiftEvent || (() => {});
      this.onLog = onLog || (() => {});

      this.ws = null;
      this.status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected' | 'error'
      this.demoInterval = null;
      this.isDemoRunning = false;
    }

    connectWebSocket(url) {
      const cleanUrl = (url || '').trim();
      if (!cleanUrl || (!cleanUrl.startsWith('ws://') && !cleanUrl.startsWith('wss://'))) {
        this._setStatus('error', 'Geçerli bir ws:// veya wss:// adresi girin.');
        return;
      }

      this.disconnectWebSocket();
      this._setStatus('connecting', `${cleanUrl} adresine bağlanılıyor...`);

      try {
        this.ws = new WebSocket(cleanUrl);
      } catch (err) {
        this._setStatus('error', `WebSocket başlatılamadı: ${err.message}`);
        return;
      }

      this.ws.onopen = () => {
        this._setStatus('connected', 'Gerçek TikTok LIVE köprüsüne bağlandı.');
        this.onLog('Bağlantı açıldı. Hediye olayları bekleniyor...');
      };

      this.ws.onmessage = (evt) => {
        this._handleIncomingPayload(evt.data);
      };

      this.ws.onerror = () => {
        this._setStatus('error', 'Bağlantı hatası: Sunucu açık değil veya erişilemiyor.');
      };

      this.ws.onclose = (evt) => {
        if (this.status === 'connected' || this.status === 'connecting') {
          this._setStatus('disconnected', `Bağlantı kapandı (Kod: ${evt.code}).`);
        }
      };
    }

    disconnectWebSocket() {
      if (this.ws) {
        try {
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
      this._setStatus('disconnected', 'Bağlı değil (Demo Modu kullanılabilir).');
    }

    /**
     * Harici köprüden (ör. tiktok-live-connector) gelen JSON verisini ayrıştırır.
     */
    _handleIncomingPayload(rawData) {
      let data;
      try {
        data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      } catch (e) {
        this.onLog(`Geçersiz JSON mesajı alındı.`);
        return;
      }

      // tiktok-live-connector veya standart özel JSON formatları desteklenir:
      // { type: "gift", user: "...", giftName: "...", count: 1 }
      // veya { event: "gift", uniqueId: "...", gift: { name: "..." }, repeatCount: 1, repeatEnd: true }
      const evtType = data.type || data.event || 'gift';
      if (evtType !== 'gift') {
        this.onLog(`Olay alındı (${evtType}): ${data.user || data.uniqueId || ''}`);
        return;
      }

      // TikTok combo tekrarlarında yalnızca son (repeatEnd) veya tekil olaylar işlenebilir
      if (data.giftType === 1 && data.repeatEnd === false) {
        return;
      }

      const user = data.user || data.uniqueId || data.nickname || 'tiktok_izleyici';
      const giftNameOrId =
        data.giftId ||
        data.giftName ||
        (data.gift && data.gift.name) ||
        data.name;
      const count = Math.max(1, parseInt(data.count || data.repeatCount || 1, 10) || 1);

      const matched = findGiftByNameOrId(giftNameOrId);
      if (!matched) {
        this.onLog(`Tanımsız hediye geldi: "${giftNameOrId}" (x${count}) - ${user}`);
        return;
      }

      this.onLog(`CANLI HEDİYE: @${user} -> ${matched.name} x${count}`);
      this.onGiftEvent({
        user,
        gift: matched,
        count,
        source: 'live'
      });
    }

    /**
     * Ayrı Demo Otomatik Yayın Simülasyonu (Gerçek bağlantı ile karışmaz)
     */
    startDemoSimulation() {
      if (this.isDemoRunning) return;
      this.isDemoRunning = true;

      const emitRandomDemoGift = () => {
        if (!this.isDemoRunning) return;
        // Ağırlıklı rastgele seçim (küçük hediyeler daha sık, büyük hediyeler daha nadir)
        const weighted = [];
        GIFTS.forEach((g) => {
          const weight = g.coins <= 20 ? 6 : g.coins <= 100 ? 3 : 1;
          for (let i = 0; i < weight; i++) weighted.push(g);
        });
        const gift = weighted[Math.floor(Math.random() * weighted.length)];
        const user = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
        const count = gift.coins <= 5 ? (Math.random() < 0.35 ? 3 : 1) : 1;

        this.onGiftEvent({
          user,
          gift,
          count,
          source: 'demo'
        });
      };

      emitRandomDemoGift();
      this.demoInterval = setInterval(emitRandomDemoGift, 3600);
    }

    stopDemoSimulation() {
      this.isDemoRunning = false;
      if (this.demoInterval) {
        clearInterval(this.demoInterval);
        this.demoInterval = null;
      }
    }

    _setStatus(status, message) {
      this.status = status;
      this.onStatusChange(status, message);
      if (message) this.onLog(message);
    }
  }

  return { LiveBridge };
})();
