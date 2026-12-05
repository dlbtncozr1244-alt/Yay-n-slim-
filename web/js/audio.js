/**
 * Slime Ustası LIVE - Türkçe Metin-Ses (TTS), Diyalog Kuyruğu ve Ses Efektleri Motoru
 */

window.AudioManager = (function () {
  class SoundAndSpeech {
    constructor({ onSubtitleChange, onSpeechEnergy, onQueueChange } = {}) {
      this.onSubtitleChange = onSubtitleChange || (() => {});
      this.onSpeechEnergy = onSpeechEnergy || (() => {});
      this.onQueueChange = onQueueChange || (() => {});

      this.muted = false;
      this.ctx = null;

      // Diyalog kuyruğu
      this.dialogueQueue = [];
      this.isSpeaking = false;
      this.currentUtteranceId = null;
      this.activeFinishCallback = null;

      // Özgün Türkçe ses profili ayarları (karakter sesi taklit edilmez)
      this.basePitch = 1.14;
      this.baseRate = 1.06;
      this.trVoice = null;
      this.allVoices = [];
      this.energyInterval = null;
      this.chromeKeepAlive = null;

      this._initVoices();
      this._bindAndroidTtsEvents();
    }

    _initVoices() {
      if (!('speechSynthesis' in window)) return;
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices() || [];
        this.allVoices = voices;
        // Önce tam tr-TR veya Türkçe yerel/Google sesini tercih et
        this.trVoice =
          voices.find((v) => v.lang && v.lang.toLowerCase() === 'tr-tr' && /google|yelda|emre|filiz|tolga/i.test(v.name)) ||
          voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr')) ||
          null;
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }

    _bindAndroidTtsEvents() {
      window.__onAndroidTtsEvent = (event, utteranceId) => {
        if (!this.currentUtteranceId || utteranceId !== this.currentUtteranceId) return;
        if (event === 'done' || event === 'error') {
          if (this.activeFinishCallback) {
            this.activeFinishCallback();
          }
        }
      };
    }

    getEngineInfo() {
      if (window.AndroidTTS && typeof window.AndroidTTS.isAvailable === 'function') {
        try {
          if (window.AndroidTTS.isAvailable()) {
            return { label: 'Android Türkçe TTS', available: true };
          }
        } catch (_) {}
      }
      if ('speechSynthesis' in window) {
        if (this.trVoice) {
          return { label: `Chrome Türkçe TTS (${this.trVoice.name})`, available: true };
        }
        return { label: 'Tarayıcı Web Speech (tr-TR)', available: true };
      }
      return { label: 'Altyazı + Ses Efekt Modu', available: false };
    }

    setVoiceSettings({ pitch, rate } = {}) {
      if (typeof pitch === 'number') this.basePitch = Math.max(0.75, Math.min(1.5, pitch));
      if (typeof rate === 'number') this.baseRate = Math.max(0.75, Math.min(1.5, rate));
    }

    unlockAudio() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (muted) {
        this._stopHardwareTts();
      }
    }

    _stopHardwareTts() {
      if (window.AndroidTTS && typeof window.AndroidTTS.stop === 'function') {
        try { window.AndroidTTS.stop(); } catch (_) {}
      }
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      if (this.activeFinishCallback) {
        this.activeFinishCallback();
      }
    }

    clearQueue() {
      this.dialogueQueue = [];
      this._emitQueueUpdate();
    }

    /**
     * Diyaloğu önceliğine göre sıraya ekler; konuşmalar asla üst üste binmez.
     * @param {Object|string} dialogue - { subtitle, spoken } veya düz metin
     * @param {string} mood - 'happy' | 'celebrate' | 'annoyed' | 'dodge' | 'panic'
     * @param {'urgent'|'normal'|'low'} priority
     */
    enqueueDialogue(dialogue, mood = 'happy', priority = 'normal') {
      const subtitle = typeof dialogue === 'string' ? dialogue : (dialogue && dialogue.subtitle) || '';
      const spoken = typeof dialogue === 'string' ? dialogue : (dialogue && dialogue.spoken) || subtitle;
      if (!subtitle) return;

      // Düşük öncelikli (dürtme/karıştırma) yorumları bekleyen hediyeleri geciktirmesin
      if (priority === 'low' && (this.isSpeaking || this.dialogueQueue.length >= 1)) {
        return;
      }

      const item = {
        id: `utt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        subtitle,
        spoken,
        mood,
        priority
      };

      if (priority === 'urgent') {
        // Düşük öncelikli bekleyenleri temizle, acil mesajı sıranın başına koy
        this.dialogueQueue = this.dialogueQueue.filter((q) => q.priority !== 'low');
        this.dialogueQueue.unshift(item);
      } else {
        if (this.dialogueQueue.length >= 8) {
          // Kuyruk dolduysa en eski normal öğeyi çıkar
          this.dialogueQueue.shift();
        }
        this.dialogueQueue.push(item);
      }

      this._emitQueueUpdate();

      if (!this.isSpeaking) {
        this._processNextDialogue();
      }
    }

    // Geriye dönük uyumluluk için takma ad
    enqueueSpeech(text, mood = 'happy', isPriority = false) {
      this.enqueueDialogue(text, mood, isPriority ? 'urgent' : 'normal');
    }

    _emitQueueUpdate() {
      this.onQueueChange({
        isSpeaking: this.isSpeaking,
        pendingCount: this.dialogueQueue.length
      });
    }

    _processNextDialogue() {
      if (this.dialogueQueue.length === 0) {
        this.isSpeaking = false;
        this.currentUtteranceId = null;
        this.activeFinishCallback = null;
        this.onSpeechEnergy(0);
        this._emitQueueUpdate();
        return;
      }

      this.isSpeaking = true;
      const item = this.dialogueQueue.shift();
      this.currentUtteranceId = item.id;
      this.onSubtitleChange(item.subtitle, item.mood);
      this._emitQueueUpdate();

      // Konuşma süresince 3D karakter dudak hareketi senkronizasyonu
      let tick = 0;
      clearInterval(this.energyInterval);
      this.energyInterval = setInterval(() => {
        tick += 1;
        const energy = 0.42 + Math.abs(Math.sin(tick * 0.72)) * 0.58;
        this.onSpeechEnergy(energy);
      }, 72);

      const estimatedMs = Math.max(1500, Math.min(5400, item.spoken.length * (68 / this.baseRate)));
      let finished = false;
      let safetyTimer = null;

      const finishCurrent = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        clearInterval(this.energyInterval);
        clearInterval(this.chromeKeepAlive);
        this.activeFinishCallback = null;
        this.onSpeechEnergy(0);
        setTimeout(() => this._processNextDialogue(), 130);
      };

      this.activeFinishCallback = finishCurrent;

      const pitch =
        item.mood === 'panic'
          ? Math.min(1.5, this.basePitch + 0.14)
          : item.mood === 'annoyed'
          ? Math.max(0.75, this.basePitch - 0.14)
          : item.mood === 'celebrate'
          ? Math.min(1.5, this.basePitch + 0.08)
          : this.basePitch;

      const rate = item.mood === 'panic' ? Math.min(1.5, this.baseRate + 0.1) : this.baseRate;

      // 1) Android Yerel TTS Köprüsü (UtteranceProgressListener ile tam senkron)
      if (!this.muted && window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
        try {
          const accepted = window.AndroidTTS.speak(item.spoken, item.id, pitch, rate);
          if (accepted) {
            safetyTimer = setTimeout(finishCurrent, estimatedMs + 2200);
            return;
          }
        } catch (_) {}
      }

      // 2) Tarayıcı Web Speech API (Mobil Chrome & Masaüstü)
      if (!this.muted && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(item.spoken);
          utter.lang = 'tr-TR';
          if (this.trVoice) utter.voice = this.trVoice;
          utter.pitch = pitch;
          utter.rate = rate;
          utter.volume = 0.96;

          safetyTimer = setTimeout(finishCurrent, estimatedMs + 1800);

          // Chrome mobilde uzun cümlelerde duraklamayı önleyen keep-alive
          this.chromeKeepAlive = setInterval(() => {
            if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          }, 2500);

          utter.onend = finishCurrent;
          utter.onerror = finishCurrent;

          window.speechSynthesis.speak(utter);
          return;
        } catch (_) {}
      }

      // 3) Sessiz veya TTS olmayan ortam yedek zamanlayıcısı
      safetyTimer = setTimeout(finishCurrent, estimatedMs);
    }

    // --- Prosedürel Web Audio Ses Efektleri ---

    playSquish() {
      if (this.muted) return;
      this.unlockAudio();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playSplash() {
      if (this.muted) return;
      this.unlockAudio();
      if (!this.ctx) return;

      const bufferSize = this.ctx.sampleRate * 0.28;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 1.8;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.22;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start();
    }

    playShieldBlock() {
      if (this.muted) return;
      this.unlockAudio();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      [523.25, 659.25, 987.77].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.13, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.34);
      });
    }

    playSparkle() {
      if (this.muted) return;
      this.unlockAudio();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      [880, 1174, 1480, 1760].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.09, now + i * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.24);
      });
    }

    playBigGiftFanfare() {
      if (this.muted) return;
      this.unlockAudio();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(0.14, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.42);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.45);
      });
    }
  }

  return { SoundAndSpeech };
})();
