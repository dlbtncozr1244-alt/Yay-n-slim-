/**
 * Slime Ustası LIVE - Slime Kimya & Fizik Durum Motoru
 */

window.SlimeEngine = (function () {
  const { INGREDIENTS, TREASURE_POOL } = window.SLIME_DATA;

  class SlimeState {
    constructor() {
      this.reset();
    }

    reset() {
      this.counts = {};
      Object.keys(INGREDIENTS).forEach((id) => {
        this.counts[id] = 0;
      });
      // Başlangıçta kasede temel şeffaf/nane-beyaz baz tutkal+boraks karışımı var
      this.counts.tutkal = 3;
      this.counts.boraks = 1;

      this.rgb = [132, 238, 212]; // Başlangıç ferah mint slime
      this.viscosity = 52; // 0: Su gibi, 50: Mükemmel kıvam, 100: Taş gibi sert
      this.fluffiness = 18; // 0-100
      this.gloss = 68; // 0-100
      this.glitter = 8; // 0-100
      this.elasticity = 64; // 0-100
      this.shields = 0;

      this.recentGifts = [];
      this.leaderboard = {}; // username -> { user, coins, count }
      this.totalIngredientsAdded = 4;
      this.lastRuinedState = null;
    }

    addShield(amount) {
      this.shields = Math.max(0, this.shields + amount);
      return this.shields;
    }

    /**
     * Tek bir su saldırısını işler. Kalkan varsa 1 kalkan harcar ve su eklemez.
     */
    processWaterAttack() {
      if (this.shields > 0) {
        this.shields -= 1;
        return { blocked: true, remainingShields: this.shields };
      }
      this.addIngredient('su', 1);
      return { blocked: false, remainingShields: 0 };
    }

    /**
     * Slime'a doğrudan malzeme ekler ve kimyasal etkileşimi hesaplar.
     */
    addIngredient(ingredientId, amount = 1) {
      const ing = INGREDIENTS[ingredientId];
      if (!ing) return null;

      this.counts[ingredientId] = (this.counts[ingredientId] || 0) + amount;
      this.totalIngredientsAdded += amount;

      for (let i = 0; i < amount; i++) {
        // Renk karışımı (weighted linear blend)
        if (ing.color && ing.colorWeight > 0) {
          const w = Math.min(0.65, ing.colorWeight);
          this.rgb = [
            Math.round(this.rgb[0] * (1 - w) + ing.color[0] * w),
            Math.round(this.rgb[1] * (1 - w) + ing.color[1] * w),
            Math.round(this.rgb[2] * (1 - w) + ing.color[2] * w)
          ];
        }

        // Etkileşim kuralları:
        // Tutkal varsa kıvamı ideal merkeze (54) doğru toparlar
        if (ingredientId === 'tutkal') {
          const pullToCenter = (54 - this.viscosity) * 0.16;
          this.viscosity += pullToCenter + 2;
        } else {
          this.viscosity += ing.viscosity;
        }

        // Boraks su fazlalığını dengeleyip sertleştirir
        if (ingredientId === 'boraks' && this.viscosity < 40) {
          this.viscosity += 4;
        }

        this.fluffiness += ing.fluffiness;
        this.gloss += ing.gloss;
        this.glitter += ing.glitter;
        this.elasticity += ing.elasticity;
      }

      this._clampStats();

      return {
        ingredient: ing,
        amount,
        ruinedState: this.getRuinedState()
      };
    }

    addSparkleBoost(amount = 1) {
      this.glitter = Math.min(100, this.glitter + 26 * amount);
      this.gloss = Math.min(100, this.gloss + 12 * amount);
      this.counts.sim = (this.counts.sim || 0) + amount;
      this.totalIngredientsAdded += amount;
      this._clampStats();
    }

    pickRandomIngredients(count = 5) {
      const picked = [];
      for (let i = 0; i < count; i++) {
        const id = TREASURE_POOL[Math.floor(Math.random() * TREASURE_POOL.length)];
        this.addIngredient(id, 1);
        picked.push(INGREDIENTS[id]);
      }
      return picked;
    }

    _clampStats() {
      this.viscosity = Math.max(0, Math.min(100, this.viscosity));
      this.fluffiness = Math.max(0, Math.min(100, this.fluffiness));
      this.gloss = Math.max(0, Math.min(100, this.gloss));
      this.glitter = Math.max(0, Math.min(100, this.glitter));
      this.elasticity = Math.max(0, Math.min(100, this.elasticity));
    }

    recordGift(user, gift, count) {
      const safeUser = (user || 'izleyici').replace(/^@/, '');
      const totalCoins = (gift.coins || 0) * count;

      this.recentGifts.unshift({
        id: Date.now() + Math.random(),
        user: safeUser,
        giftName: gift.name,
        emoji: gift.emoji,
        count,
        coins: totalCoins,
        time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });
      if (this.recentGifts.length > 20) {
        this.recentGifts.length = 20;
      }

      if (!this.leaderboard[safeUser]) {
        this.leaderboard[safeUser] = { user: safeUser, coins: 0, count: 0 };
      }
      this.leaderboard[safeUser].coins += totalCoins;
      this.leaderboard[safeUser].count += count;
    }

    getTopGifters(limit = 8) {
      return Object.values(this.leaderboard)
        .sort((a, b) => b.coins - a.coins || b.count - a.count)
        .slice(0, limit);
    }

    getRuinedState() {
      if (this.viscosity <= 16) return 'liquid';
      if (this.viscosity >= 88) return 'hard';
      return null;
    }

    getConsistencyInfo() {
      const v = this.viscosity;
      if (v <= 16) return { label: 'Çorba (Çok Sıvı!)', badge: 'danger', percent: v };
      if (v <= 33) return { label: 'Akışkan / Sulu', badge: 'warn', percent: v };
      if (v <= 45) return { label: 'Yumuşak & Parlak', badge: 'good', percent: v };
      if (v <= 64) {
        if (this.fluffiness >= 55) return { label: 'Kabarık Bulut Kıvamı', badge: 'perfect', percent: v };
        return { label: 'Mükemmel Esnek Kıvam', badge: 'perfect', percent: v };
      }
      if (v <= 78) return { label: 'Yoğun & Tok', badge: 'good', percent: v };
      if (v < 88) return { label: 'Sertleşiyor', badge: 'warn', percent: v };
      return { label: 'Taş Gibi Sert!', badge: 'danger', percent: v };
    }

    getColorInfo() {
      const [r, g, b] = this.rgb;
      const hex = '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;

      let name = 'Karışık Ton';
      if (max < 70) name = 'Koyu Çamur';
      else if (sat < 0.16 && max > 220) name = 'Bembeyaz Bulut';
      else if (sat < 0.18) name = 'Sedefli Krem';
      else if (r > 190 && g < 110 && b < 110) name = 'Ketçap Kırmızısı';
      else if (r > 200 && g > 85 && b > 145) name = 'Pamuk Pembe';
      else if (r > 155 && b > 170 && g < 130) name = 'Neon Mor';
      else if (b > 175 && g > 175 && r < 145) name = 'Buz Turkuaz';
      else if (b > 170 && r < 120) name = 'Elektrik Mavi';
      else if (g > 175 && r < 140) name = 'Laboratuvar Yeşili';
      else if (r > 200 && g > 165 && b < 100) name = 'Hardal Sarısı';
      else if (r > 180 && g > 110 && b < 90) name = 'Karışık Turuncu';
      else if (r > 95 && g > 55 && g < 130 && b < 90) name = 'Türk Kahvesi';

      return { hex, name, rgb: [r, g, b] };
    }
  }

  return { SlimeState };
})();
