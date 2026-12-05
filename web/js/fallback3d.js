/**
 * Slime Ustası LIVE - Çevrimdışı / WebGL-Dışı 3D Perspektif Yedek Sahne Motoru
 * Three.js CDN erişilemezse veya cihazda WebGL yoksa oyunu sıfır hata ile 60fps çalıştırır.
 */

window.Fallback3D = (function () {
  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  class FallbackLabScene {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks;

      this.charState = 'idle';
      this.charStateTimer = 0;
      this.speechEnergy = 0;
      this.blinkTimer = 2.4;
      this.isBlinking = false;

      this.slime = {
        r: 132,
        g: 238,
        b: 212,
        viscosity: 52,
        fluffiness: 18,
        gloss: 68,
        glitter: 8,
        elasticity: 64,
        shields: 0
      };
      this.curColor = { r: 132, g: 238, b: 212 };

      this.jigglePos = 0;
      this.jiggleVel = 0;
      this.stirAmount = 0;
      this.shieldFlash = 0;
      this.stretchPull = 0;
      this.stretchX = 0;
      this.isDragging = false;
      this.drops = [];
      this.glitters = Array.from({ length: 42 }, () => ({
        a: Math.random() * Math.PI * 2,
        rx: 0.15 + Math.random() * 0.72,
        ry: -0.25 + Math.random() * 0.65,
        phase: Math.random() * 6.28
      }));

      this.lastTime = performance.now();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this._bindTouch();
      this._loop(this.lastTime);
    }

    resize() {
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.w = w;
      this.h = h;
      this.dpr = dpr;
    }

    _bindTouch() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const pt = e.touches ? e.touches[0] : e;
        return {
          x: pt.clientX - rect.left,
          y: pt.clientY - rect.top
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        const p = getPos(e);
        const bowlY = this.h * 0.63;
        if (Math.abs(p.x - this.w * 0.5) < this.w * 0.34 && Math.abs(p.y - bowlY) < this.h * 0.16) {
          this.isDragging = true;
          this.stretchX = (p.x - this.w * 0.5) / (this.w * 0.3);
          this.jiggleVel += 0.5;
          if (this.callbacks.onSlimePoke) this.callbacks.onSlimePoke();
        }
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const p = getPos(e);
        this.stretchX = Math.max(-0.8, Math.min(0.8, (p.x - this.w * 0.5) / (this.w * 0.3)));
        this.stretchPull = Math.max(0.1, Math.min(1.0, (this.h * 0.65 - p.y) / (this.h * 0.2)));
      });

      const stopDrag = () => {
        if (this.isDragging) {
          this.isDragging = false;
          this.jiggleVel -= 0.55;
        }
      };
      window.addEventListener('pointerup', stopDrag);
      window.addEventListener('pointercancel', stopDrag);
    }

    syncSlimeState(state) {
      this.slime.r = state.rgb[0];
      this.slime.g = state.rgb[1];
      this.slime.b = state.rgb[2];
      this.slime.viscosity = state.viscosity;
      this.slime.fluffiness = state.fluffiness;
      this.slime.gloss = state.gloss;
      this.slime.glitter = state.glitter;
      this.slime.elasticity = state.elasticity;
      this.slime.shields = state.shields;
    }

    setCharacterReaction(state, duration = 2.2) {
      this.charState = state;
      this.charStateTimer = duration;
    }

    setSpeechEnergy(energy) {
      this.speechEnergy = energy;
    }

    triggerStir(duration = 1.6) {
      this.stirAmount = Math.max(this.stirAmount, duration);
      if (this.charState === 'idle') this.setCharacterReaction('stir', duration);
    }

    triggerShieldBlock() {
      this.shieldFlash = 1.0;
      this.setCharacterReaction('celebrate', 2.4);
      this.spawnIngredientEffect(0x38bdf8, 16, true);
    }

    triggerWaterAttack(blocked) {
      if (blocked) {
        this.triggerShieldBlock();
        return;
      }
      this.setCharacterReaction('dodge', 1.8);
      this.spawnIngredientEffect(0x38bdf8, 20, false);
      this.jiggleVel += 0.65;
    }

    spawnIngredientEffect(colorHex, count = 12, bounceOffShield = false) {
      const hex = '#' + colorHex.toString(16).padStart(6, '0');
      for (let i = 0; i < count; i++) {
        this.drops.push({
          x: (Math.random() - 0.5) * 0.44,
          y: 0.14 + Math.random() * 0.14,
          vx: bounceOffShield ? (Math.random() - 0.5) * 1.1 : (Math.random() - 0.5) * 0.12,
          vy: bounceOffShield ? 0.3 : 0.65 + Math.random() * 0.4,
          r: 4 + Math.random() * 5,
          color: hex,
          bounceOffShield,
          bounced: false,
          life: 1.3
        });
      }
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const elapsed = now / 1000;

      this._update(dt);
      this._render(elapsed);
    }

    _update(dt) {
      if (this.charStateTimer > 0) {
        this.charStateTimer -= dt;
        if (this.charStateTimer <= 0) this.charState = 'idle';
      }

      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.12 : 2.3 + Math.random() * 2.5;
      }

      this.curColor.r += (this.slime.r - this.curColor.r) * Math.min(1, dt * 4.5);
      this.curColor.g += (this.slime.g - this.curColor.g) * Math.min(1, dt * 4.5);
      this.curColor.b += (this.slime.b - this.curColor.b) * Math.min(1, dt * 4.5);

      const force = -28 * this.jigglePos - 4.5 * this.jiggleVel;
      this.jiggleVel += force * dt;
      this.jigglePos += this.jiggleVel * dt;

      if (this.stirAmount > 0) this.stirAmount = Math.max(0, this.stirAmount - dt);
      if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt * 2.2);
      if (!this.isDragging) this.stretchPull *= Math.max(0, 1 - dt * 6);

      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.vy += 1.4 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.bounceOffShield && !d.bounced && d.y > 0.45) {
          d.bounced = true;
          d.vy = -0.55;
          d.vx = (d.x >= 0 ? 1 : -1) * (0.5 + Math.random() * 0.5);
        } else if (!d.bounceOffShield && d.y > 0.6) {
          this.jiggleVel += 0.03;
          d.life = 0;
        }
        if (d.life <= 0) this.drops.splice(i, 1);
      }
    }

    _render(elapsed) {
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      if (!ctx || !w || !h) return;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Arka Laboratuvar Duvarı & Neon Işıklar
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#181036');
      bgGrad.addColorStop(0.6, '#141733');
      bgGrad.addColorStop(1, '#0d1326');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Neon kenar ışıkları
      const cyanGlow = ctx.createRadialGradient(w * 0.1, h * 0.25, 10, w * 0.1, h * 0.25, w * 0.65);
      cyanGlow.addColorStop(0, 'rgba(34,211,238,0.22)');
      cyanGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, w, h);

      const pinkGlow = ctx.createRadialGradient(w * 0.9, h * 0.28, 10, w * 0.9, h * 0.28, w * 0.65);
      pinkGlow.addColorStop(0, 'rgba(244,63,94,0.20)');
      pinkGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = pinkGlow;
      ctx.fillRect(0, 0, w, h);

      // Duvar rafları & renkli şişeler
      this._drawLabShelves(ctx, w, h);

      // Tezgah
      const benchY = h * 0.69;
      const benchGrad = ctx.createLinearGradient(0, benchY, 0, h);
      benchGrad.addColorStop(0, '#1e293b');
      benchGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = benchGrad;
      ctx.fillRect(0, benchY, w, h - benchY);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(0, benchY, w, 3);

      // Karakter (Efe)
      this._drawCharacter(ctx, w, h, elapsed);

      // Cam Kase + Slime + Su Kalkanı
      this._drawBowlAndSlime(ctx, w, h, elapsed);

      // Düşen malzeme damlaları
      this.drops.forEach((d) => {
        ctx.beginPath();
        ctx.fillStyle = d.color;
        ctx.arc(w * 0.5 + d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    _drawLabShelves(ctx, w, h) {
      const shelfY = h * 0.26;
      ctx.fillStyle = '#334155';
      ctx.fillRect(w * 0.06, shelfY, w * 0.24, 6);
      ctx.fillRect(w * 0.70, shelfY, w * 0.24, 6);

      const cols = ['#ec4899', '#38bdf8', '#4ade80'];
      cols.forEach((c, idx) => {
        const bx = w * (0.09 + idx * 0.065);
        ctx.fillStyle = c;
        drawRoundRect(ctx, bx, shelfY - 30, 14, 30, 4);
        ctx.fill();
      });

      const rCols = ['#a855f7', '#22d3ee', '#facc15'];
      rCols.forEach((c, idx) => {
        const bx = w * (0.73 + idx * 0.065);
        ctx.fillStyle = c;
        drawRoundRect(ctx, bx, shelfY - 34, 11, 34, 5);
        ctx.fill();
      });
    }

    _drawCharacter(ctx, w, h, elapsed) {
      const cx = w * 0.5 + (this.charState === 'dodge' ? Math.sin(elapsed * 9) * 32 : 0);
      let bounce = Math.sin(elapsed * 2.6) * 3;
      if (this.charState === 'happy' || this.charState === 'celebrate') {
        bounce = -Math.abs(Math.sin(elapsed * 9)) * 14;
      } else if (this.charState === 'panic') {
        bounce = -Math.abs(Math.sin(elapsed * 14)) * 8;
      }

      const baseY = h * 0.48 + bounce;
      const scale = Math.min(w, h) / 420;

      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(scale, scale);

      // Kollar
      const armWave =
        this.charState === 'celebrate' || this.charState === 'happy'
          ? -45 + Math.sin(elapsed * 10) * 12
          : this.charState === 'panic'
          ? -35 + Math.sin(elapsed * 18) * 22
          : Math.sin(elapsed * 2.4) * 5;

      ctx.lineCap = 'round';
      ctx.lineWidth = 22;
      ctx.strokeStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-42, -10);
      ctx.lineTo(-74, 24 + armWave);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(42, -10);
      const stirOffset = this.stirAmount > 0 ? Math.sin(elapsed * 10) * 14 : 0;
      ctx.lineTo(72 + stirOffset, 24 + armWave);
      ctx.stroke();

      // Spatula
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(72 + stirOffset, 24 + armWave);
      ctx.lineTo(54 + stirOffset * 1.2, 68 + armWave * 0.4);
      ctx.stroke();

      // Gövde (Önlük + Cyan Tişört)
      ctx.fillStyle = '#f8fafc';
      drawRoundRect(ctx, -48, -24, 96, 110, 26);
      ctx.fill();

      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(-18, -24);
      ctx.lineTo(18, -24);
      ctx.lineTo(0, 48);
      ctx.closePath();
      ctx.fill();

      // Kafa
      const headTilt = this.charState === 'annoyed' ? Math.sin(elapsed * 14) * 0.14 : Math.sin(elapsed * 1.2) * 0.04;
      ctx.save();
      ctx.translate(0, -68);
      ctx.rotate(headTilt);

      // Saç arka
      ctx.fillStyle = '#271914';
      ctx.beginPath();
      ctx.arc(0, -10, 46, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();

      // Yüz
      ctx.fillStyle = '#f6c39b';
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fill();

      // Alındaki Gözlük
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(56,189,248,0.45)';
      [-15, 15].forEach((gx) => {
        ctx.beginPath();
        ctx.arc(gx, -27, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Gözler & Kaşlar
      [-14, 14].forEach((ex, i) => {
        ctx.fillStyle = '#0f172a';
        if (this.isBlinking) {
          ctx.fillRect(ex - 6, -4, 12, 2.5);
        } else {
          ctx.beginPath();
          ctx.ellipse(ex, -4, 5.5, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(ex + 2, -6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#271914';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const tilt = this.charState === 'annoyed' ? (i === 0 ? 4 : -4) : 0;
        ctx.moveTo(ex - 7, -14 - tilt);
        ctx.lineTo(ex + 7, -14 + tilt);
        ctx.stroke();
      });

      // Yanaklar
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.arc(-22, 7, 6, 0, Math.PI * 2);
      ctx.arc(22, 7, 6, 0, Math.PI * 2);
      ctx.fill();

      // Konuşan Ağız
      const mouthH = 4 + this.speechEnergy * (10 + Math.sin(elapsed * 24) * 3);
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 16, 11 + this.speechEnergy * 2, mouthH, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();
    }

    _drawBowlAndSlime(ctx, w, h, elapsed) {
      const cx = w * 0.5;
      const cy = h * 0.64;
      const bw = Math.min(w * 0.34, 155);
      const bh = bw * 0.72;

      // Kase tabanı
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, cy + bh * 0.72, bw * 0.65, bh * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Slime kütlesi
      const r = Math.round(this.curColor.r);
      const g = Math.round(this.curColor.g);
      const b = Math.round(this.curColor.b);
      const fluff = 1 + (this.slime.fluffiness / 100) * 0.16;
      const squash = 1 - this.jigglePos * 0.18;
      const stretch = 1 + this.jigglePos * 0.25;

      const sGrad = ctx.createRadialGradient(
        cx - bw * 0.2,
        cy - bh * 0.1,
        bw * 0.1,
        cx,
        cy + bh * 0.15,
        bw * 0.95
      );
      sGrad.addColorStop(0, `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)}, 0.96)`);
      sGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.92)`);

      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + bh * 0.15,
        bw * 0.86 * fluff * squash,
        bh * 0.52 * fluff * stretch,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Dokunmatik uzama tepesi
      if (this.stretchPull > 0.04) {
        const px = cx + this.stretchX * bw * 0.45;
        const py = cy - bh * (0.2 + this.stretchPull * 0.75);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.94)`;
        ctx.beginPath();
        ctx.moveTo(cx - bw * 0.28, cy);
        ctx.quadraticCurveTo(px, py, cx + bw * 0.28, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Sim parıltıları
      const glitterAlpha = 0.1 + (this.slime.glitter / 100) * 0.85;
      ctx.fillStyle = `rgba(255, 251, 235, ${glitterAlpha})`;
      this.glitters.forEach((gl) => {
        const gx = cx + Math.cos(gl.a + elapsed * 0.4) * gl.rx * bw * 0.75;
        const gy = cy + bh * 0.12 + gl.ry * bh * 0.42 + Math.sin(elapsed * 3 + gl.phase) * 3;
        const size = 1.5 + Math.max(0, Math.sin(elapsed * 4 + gl.phase)) * 2.2;
        ctx.beginPath();
        ctx.arc(gx, gy, size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Şeffaf Cam Kase
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx - bw, cy - bh * 0.35);
      ctx.quadraticCurveTo(cx - bw * 0.92, cy + bh * 0.72, cx, cy + bh * 0.72);
      ctx.quadraticCurveTo(cx + bw * 0.92, cy + bh * 0.72, cx + bw, cy - bh * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Kase ağız halkası
      ctx.beginPath();
      ctx.ellipse(cx, cy - bh * 0.35, bw, bh * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Su Kalkanı Kubbesi
      if (this.slime.shields > 0 || this.shieldFlash > 0.05) {
        const alpha = (this.slime.shields > 0 ? 0.22 : 0) + this.shieldFlash * 0.45;
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.95, alpha + 0.35)})`;
        ctx.fillStyle = `rgba(34, 211, 238, ${alpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy + bh * 0.2, bw * 1.18, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  return { FallbackLabScene };
})();
