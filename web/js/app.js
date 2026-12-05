/**
 * Slime Ustası LIVE - Ana Oyun Denetleyicisi
 * Hediye Kuyruğu, Tepki Veritabanı, Türkçe TTS Diyalog Kuyruğu ve 3D Senkronizasyonu
 */

(function () {
  const { INGREDIENTS, GIFTS } = window.SLIME_DATA;
  const { buildGiftDialogue, buildSituationDialogue } = window.REACTION_DB;
  const { SlimeState } = window.SlimeEngine;
  const { SoundAndSpeech } = window.AudioManager;
  const { LiveBridge } = window.TikTokBridge;
  const { createScene } = window.Scene3D;

  // Durum ve Kuyruklar
  const slimeState = new SlimeState();
  const giftQueue = [];
  let isProcessingGift = false;
  let selectedQty = 1;
  let activeDrawerTab = null;
  let scene3d = null;
  let bannerTimer = null;

  // DOM Referansları
  const canvas = document.getElementById('scene-canvas');
  const engineError = document.getElementById('engine-error');
  const engineErrorText = document.getElementById('engine-error-text');

  const statusPill = document.getElementById('btn-status-pill');
  const statusLabel = document.getElementById('status-label');
  const shieldBadge = document.getElementById('shield-badge');
  const shieldCountEl = document.getElementById('shield-count');
  const btnSound = document.getElementById('btn-sound');

  const colorSwatch = document.getElementById('color-swatch');
  const colorNameEl = document.getElementById('slime-color-name');
  const consistencyLabelEl = document.getElementById('slime-consistency-label');
  const consistencyFillEl = document.getElementById('consistency-fill');

  const bigGiftBanner = document.getElementById('big-gift-banner');
  const recentGiftsList = document.getElementById('recent-gifts-list');
  const subtitleBox = document.getElementById('subtitle-box');
  const subtitleText = document.getElementById('subtitle-text');
  const ttsQueueBadge = document.getElementById('tts-queue-badge');

  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const drawerSheet = document.getElementById('drawer-sheet');
  const drawerTitle = document.getElementById('drawer-title');

  const panels = {
    gifts: document.getElementById('panel-gifts'),
    ingredients: document.getElementById('panel-ingredients'),
    leaderboard: document.getElementById('panel-leaderboard'),
    live: document.getElementById('panel-live')
  };

  // Türkçe TTS ve Diyalog Kuyruğu Yöneticisi
  const audio = new SoundAndSpeech({
    onSubtitleChange: (text, mood) => {
      subtitleText.textContent = text;
      subtitleBox.className = `subtitle-box ${mood || ''}`;
    },
    onSpeechEnergy: (energy) => {
      if (scene3d) scene3d.setSpeechEnergy(energy);
    },
    onQueueChange: ({ isSpeaking, pendingCount }) => {
      if (isSpeaking) {
        ttsQueueBadge.className = 'tts-queue-badge speaking';
        ttsQueueBadge.textContent = pendingCount > 0 ? `🔊 Konuşuyor · Kuyruk: ${pendingCount}` : '🔊 Konuşuyor';
      } else {
        ttsQueueBadge.className = 'tts-queue-badge';
        ttsQueueBadge.textContent = 'Hazır';
      }
    }
  });

  // TikTok LIVE Köprüsü & Demo Simülasyonu
  const bridge = new LiveBridge({
    onStatusChange: (status, msg) => {
      const liveStatusEl = document.getElementById('live-panel-status');
      const liveBadgeEl = document.getElementById('live-status-badge');

      if (status === 'connected') {
        statusPill.className = 'status-pill live';
        statusLabel.textContent = 'CANLI BAĞLANTI';
        liveStatusEl.textContent = 'Gerçek TikTok LIVE Bağlı';
        liveBadgeEl.textContent = 'CANLI';
        liveBadgeEl.className = 'badge-online';
      } else if (status === 'connecting') {
        statusPill.className = 'status-pill demo';
        statusLabel.textContent = 'BAĞLANIYOR...';
        liveStatusEl.textContent = msg;
        liveBadgeEl.textContent = 'BAĞLANIYOR';
        liveBadgeEl.className = 'badge-offline';
      } else {
        statusPill.className = 'status-pill demo';
        statusLabel.textContent = 'DEMO MODU';
        liveStatusEl.textContent = msg || 'Bağlı Değil (Demo Modu Aktif)';
        liveBadgeEl.textContent = 'ÇEVRİMDIŞI';
        liveBadgeEl.className = 'badge-offline';
      }
    },
    onGiftEvent: (evt) => {
      enqueueGift(evt.user, evt.gift, evt.count);
    },
    onLog: (line) => {
      const logBox = document.getElementById('live-log');
      const row = document.createElement('div');
      const t = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      row.textContent = `[${t}] ${line}`;
      logBox.prepend(row);
      while (logBox.children.length > 40) {
        logBox.removeChild(logBox.lastChild);
      }
    }
  });

  function loadThreeJsWithTimeout(timeoutMs = 1600) {
    if (typeof THREE !== 'undefined') return Promise.resolve(true);
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      const timer = setTimeout(() => done(false), timeoutMs);
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js';
      s.onload = () => {
        clearTimeout(timer);
        done(typeof THREE !== 'undefined');
      };
      s.onerror = () => {
        const s2 = document.createElement('script');
        s2.async = true;
        s2.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        s2.onload = () => {
          clearTimeout(timer);
          done(typeof THREE !== 'undefined');
        };
        s2.onerror = () => {
          clearTimeout(timer);
          done(false);
        };
        document.head.appendChild(s2);
      };
      document.head.appendChild(s);
    });
  }

  function init3DScene() {
    loadThreeJsWithTimeout(1200).then(() => {
      try {
        scene3d = createScene(canvas, {
          onSlimePoke: () => {
            audio.unlockAudio();
            audio.playSquish();
            const d = buildSituationDialogue('poke');
            audio.enqueueDialogue(d, 'happy', 'low');
          }
        });
        scene3d.syncSlimeState(slimeState);
      } catch (err) {
        engineErrorText.textContent = '3D sahne başlatılamadı: ' + err.message;
        engineError.classList.remove('hidden');
      }
    });
  }

  // Hediye Kuyruğu
  function enqueueGift(user, gift, count = 1) {
    if (!gift) return;
    if (giftQueue.length > 40) giftQueue.shift();
    giftQueue.push({ user: user || 'izleyici', gift, count: Math.max(1, count) });
    processGiftQueue();
  }

  function processGiftQueue() {
    if (isProcessingGift || giftQueue.length === 0) return;
    isProcessingGift = true;

    const item = giftQueue.shift();
    executeGiftEvent(item.user, item.gift, item.count);

    setTimeout(() => {
      isProcessingGift = false;
      processGiftQueue();
    }, 680);
  }

  function showBigBanner(text) {
    bigGiftBanner.textContent = text;
    bigGiftBanner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      bigGiftBanner.classList.add('hidden');
    }, 2800);
  }

  function executeGiftEvent(user, gift, count) {
    const cleanUser = (user || 'izleyici').replace(/^@/, '');
    slimeState.recordGift(cleanUser, gift, count);

    let blockedCount = 0;
    let waterHitCount = 0;
    let reactionMood = 'happy';
    let treasureNames = [];

    gift.actions.forEach((act) => {
      if (act.type === 'shield') {
        const added = act.amount * count;
        slimeState.addShield(added);
        reactionMood = 'celebrate';
        audio.playBigGiftFanfare();
        if (scene3d) scene3d.triggerShieldBlock();
        shieldBadge.classList.add('bump');
        setTimeout(() => shieldBadge.classList.remove('bump'), 300);
      } else if (act.type === 'water') {
        const totalAttacks = act.amount * count;
        for (let i = 0; i < totalAttacks; i++) {
          const res = slimeState.processWaterAttack();
          if (res.blocked) blockedCount++;
          else waterHitCount++;
        }

        if (waterHitCount === 0 && blockedCount > 0) {
          reactionMood = 'celebrate';
          audio.playShieldBlock();
          if (scene3d) scene3d.triggerWaterAttack(true);
        } else {
          reactionMood = 'dodge';
          audio.playSplash();
          if (scene3d) scene3d.triggerWaterAttack(false);
        }
      } else if (act.type === 'ingredient') {
        const totalAmount = act.amount * count;
        const ing = INGREDIENTS[act.ingredientId];
        slimeState.addIngredient(act.ingredientId, totalAmount);

        if (ing) {
          reactionMood = ing.mood === 'annoyed' ? 'annoyed' : gift.bigGift ? 'celebrate' : 'happy';
          if (scene3d) {
            scene3d.spawnIngredientEffect(ing.dropColor, Math.min(28, 8 + totalAmount * 2));
            scene3d.triggerStir(1.5);
            scene3d.setCharacterReaction(reactionMood, 2.2);
          }
          if (act.ingredientId === 'sim') audio.playSparkle();
          else if (gift.bigGift) audio.playBigGiftFanfare();
          else audio.playSquish();
        }
      } else if (act.type === 'sparkle') {
        slimeState.addSparkleBoost(count);
        reactionMood = 'celebrate';
        audio.playSparkle();
        if (scene3d) {
          scene3d.spawnIngredientEffect(0xfde047, 24);
          scene3d.setCharacterReaction('celebrate', 2.4);
        }
      } else if (act.type === 'treasure') {
        const totalPicked = slimeState.pickRandomIngredients(act.amount * count);
        reactionMood = 'celebrate';
        audio.playBigGiftFanfare();
        if (scene3d) {
          totalPicked.slice(0, 6).forEach((ing) => {
            scene3d.spawnIngredientEffect(ing.dropColor, 5);
          });
          scene3d.triggerStir(2.0);
          scene3d.setCharacterReaction('celebrate', 2.5);
        }
        treasureNames = [...new Set(totalPicked.map((i) => i.name))];
      }
    });

    // Hediye Tepki Veritabanından kişiselleştirilmiş Türkçe diyalog üret
    const dialogue = buildGiftDialogue({
      user: cleanUser,
      gift,
      count,
      waterBlocked: blockedCount,
      waterHit: waterHitCount,
      treasureNames
    });

    if (gift.bigGift || count >= 5) {
      showBigBanner(`${gift.emoji} @${cleanUser} → ${count}x ${gift.name} (${gift.effectLabel})!`);
    }

    // Diyaloğu sıraya al (büyük hediyeler normal öncelikte sıraya girer, bozulma paniği acil eklenir)
    audio.enqueueDialogue(dialogue, reactionMood, 'normal');

    const ruined = slimeState.getRuinedState();
    if (ruined && ruined !== slimeState.lastRuinedState) {
      slimeState.lastRuinedState = ruined;
      if (scene3d) scene3d.setCharacterReaction('panic', 3.0);
      const panicDialogue = buildSituationDialogue(ruined === 'liquid' ? 'panicLiquid' : 'panicHard');
      audio.enqueueDialogue(panicDialogue, 'panic', 'urgent');
    } else if (!ruined) {
      slimeState.lastRuinedState = null;
    }

    prependFeedItem(cleanUser, gift, count, blockedCount > 0 && waterHitCount === 0);

    if (scene3d) {
      scene3d.syncSlimeState(slimeState);
    }
    refreshHUD();
  }

  function executeDirectIngredient(ingredientId) {
    const ing = INGREDIENTS[ingredientId];
    if (!ing) return;

    audio.unlockAudio();

    if (ing.isWater) {
      let blocked = 0;
      let hit = 0;
      for (let i = 0; i < selectedQty; i++) {
        const res = slimeState.processWaterAttack();
        if (res.blocked) blocked++;
        else hit++;
      }
      if (hit === 0 && blocked > 0) {
        audio.playShieldBlock();
        if (scene3d) scene3d.triggerWaterAttack(true);
        audio.enqueueDialogue(
          `Su sıktın ama kalkan engelledi! Kalan kalkan: ${slimeState.shields}`,
          'celebrate',
          'normal'
        );
      } else {
        audio.playSplash();
        if (scene3d) scene3d.triggerWaterAttack(false);
        audio.enqueueDialogue(`${selectedQty} ${ing.unit} su eklendi! Slime sulanıyor!`, 'dodge', 'normal');
      }
    } else {
      slimeState.addIngredient(ingredientId, selectedQty);
      const mood = ing.mood === 'annoyed' ? 'annoyed' : 'happy';
      if (ingredientId === 'sim') audio.playSparkle();
      else audio.playSquish();

      if (scene3d) {
        scene3d.spawnIngredientEffect(ing.dropColor, Math.min(24, 6 + selectedQty * 2));
        scene3d.triggerStir(1.3);
        scene3d.setCharacterReaction(mood, 1.8);
      }
      audio.enqueueDialogue(`${selectedQty} ${ing.unit} ${ing.name} kaseye eklendi!`, mood, 'normal');
    }

    const ruined = slimeState.getRuinedState();
    if (ruined && ruined !== slimeState.lastRuinedState) {
      slimeState.lastRuinedState = ruined;
      if (scene3d) scene3d.setCharacterReaction('panic', 2.8);
      const panicDialogue = buildSituationDialogue(ruined === 'liquid' ? 'panicLiquid' : 'panicHard');
      audio.enqueueDialogue(panicDialogue, 'panic', 'urgent');
    } else if (!ruined) {
      slimeState.lastRuinedState = null;
    }

    if (scene3d) scene3d.syncSlimeState(slimeState);
    refreshHUD();
  }

  function prependFeedItem(user, gift, count, isBlocked) {
    const el = document.createElement('div');
    el.className = 'feed-item';
    el.innerHTML = `
      <span>${gift.emoji}</span>
      <span class="feed-user">@${escapeHtml(user)}</span>
      <span>${escapeHtml(gift.name)}${count > 1 ? ` x${count}` : ''}</span>
      ${isBlocked ? '<span class="feed-tag">KALKAN!</span>' : ''}
    `;
    recentGiftsList.prepend(el);
    while (recentGiftsList.children.length > 3) {
      recentGiftsList.removeChild(recentGiftsList.lastChild);
    }
  }

  function refreshHUD() {
    shieldCountEl.textContent = String(slimeState.shields);
    shieldBadge.classList.toggle('active', slimeState.shields > 0);

    const colInfo = slimeState.getColorInfo();
    colorSwatch.style.background = colInfo.hex;
    colorNameEl.textContent = colInfo.name;

    const consInfo = slimeState.getConsistencyInfo();
    consistencyLabelEl.textContent = consInfo.label;
    consistencyFillEl.style.width = `${Math.round(consInfo.percent)}%`;

    if (activeDrawerTab === 'ingredients') renderIngredientsUsage();
    if (activeDrawerTab === 'leaderboard') renderLeaderboard();
    if (activeDrawerTab === 'live') updateTtsEngineStatusLabel();
  }

  function updateTtsEngineStatusLabel() {
    const el = document.getElementById('tts-engine-label');
    if (!el) return;
    const info = audio.getEngineInfo();
    el.textContent = `Aktif Motor: ${info.label}`;
  }

  function renderGiftButtons() {
    const grid = document.getElementById('gift-buttons-grid');
    grid.innerHTML = '';
    GIFTS.forEach((gift) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gift-card-btn';
      if (gift.category === 'shield') btn.classList.add('shield-card');
      if (gift.category === 'water') btn.classList.add('water-card');

      btn.innerHTML = `
        <span class="gift-emoji">${gift.emoji}</span>
        <div class="gift-info">
          <strong>${escapeHtml(gift.name)}</strong>
          <small><span class="gift-coins">🪙 ${gift.coins}</span> · ${escapeHtml(gift.effectLabel)}</small>
        </div>
      `;
      btn.addEventListener('click', () => {
        audio.unlockAudio();
        const user = document.getElementById('demo-username').value.trim() || 'slime_sever34';
        enqueueGift(user, gift, selectedQty);
      });
      grid.appendChild(btn);
    });
  }

  function renderManualIngredients() {
    const grid = document.getElementById('manual-ingredients-grid');
    grid.innerHTML = '';
    Object.values(INGREDIENTS).forEach((ing) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gift-card-btn';
      btn.innerHTML = `
        <span class="gift-emoji">${ing.emoji}</span>
        <div class="gift-info">
          <strong>${escapeHtml(ing.name)}</strong>
          <small>+${selectedQty} ${escapeHtml(ing.unit)} ekle</small>
        </div>
      `;
      btn.addEventListener('click', () => executeDirectIngredient(ing.id));
      grid.appendChild(btn);
    });
  }

  function renderIngredientsUsage() {
    const statsWrap = document.getElementById('slime-stats-bars');
    const metrics = [
      { label: 'Kıvam (Yoğunluk)', val: slimeState.viscosity },
      { label: 'Kabarık Hacim', val: slimeState.fluffiness },
      { label: 'Parlaklık', val: slimeState.gloss },
      { label: 'Sim / Parıltı', val: slimeState.glitter }
    ];
    statsWrap.innerHTML = metrics
      .map(
        (m) => `
      <div class="stat-box">
        <div class="stat-box-head">
          <span>${m.label}</span>
          <strong>%${Math.round(m.val)}</strong>
        </div>
        <div class="stat-bar"><span style="width:${Math.round(m.val)}%"></span></div>
      </div>`
      )
      .join('');

    const usageEl = document.getElementById('ingredients-usage-list');
    usageEl.innerHTML = Object.values(INGREDIENTS)
      .map((ing) => {
        const qty = slimeState.counts[ing.id] || 0;
        return `
        <div class="usage-item ${qty > 0 ? 'has-amount' : ''}">
          <span>${ing.emoji} ${escapeHtml(ing.name)}</span>
          <strong>${qty} ${escapeHtml(ing.unit)}</strong>
        </div>`;
      })
      .join('');
  }

  function renderLeaderboard() {
    const leaders = slimeState.getTopGifters(10);
    const lbEl = document.getElementById('leaderboard-list');
    if (leaders.length === 0) {
      lbEl.innerHTML = '<div class="empty-note">Henüz hediye gönderen olmadı. Demo panelinden ilk hediyeyi gönder!</div>';
    } else {
      lbEl.innerHTML = leaders
        .map(
          (row, idx) => `
        <div class="leader-row">
          <div><span class="leader-rank">#${idx + 1}</span>@${escapeHtml(row.user)}</div>
          <strong>🪙 ${row.coins.toLocaleString('tr-TR')} (${row.count}x)</strong>
        </div>`
        )
        .join('');
    }

    const recentEl = document.getElementById('full-recent-list');
    if (slimeState.recentGifts.length === 0) {
      recentEl.innerHTML = '<div class="empty-note">Son hediye geçmişi boş.</div>';
    } else {
      recentEl.innerHTML = slimeState.recentGifts
        .map(
          (g) => `
        <div class="leader-row">
          <div>${g.emoji} <strong>@${escapeHtml(g.user)}</strong> → ${escapeHtml(g.giftName)} x${g.count}</div>
          <small style="color:var(--text-dim)">${g.time}</small>
        </div>`
        )
        .join('');
    }
  }

  function openDrawer(tabName) {
    activeDrawerTab = tabName;
    const titles = {
      gifts: '🎁 Hediyeler & Demo Laboratuvarı',
      ingredients: '🧪 Slime Malzeme Durumu',
      leaderboard: '🏆 En Çok Gönderenler',
      live: '📡 TikTok LIVE & Ses Ayarları'
    };
    drawerTitle.textContent = titles[tabName] || 'Panel';
    Object.keys(panels).forEach((key) => {
      panels[key].classList.toggle('hidden', key !== tabName);
    });

    if (tabName === 'ingredients') renderIngredientsUsage();
    if (tabName === 'leaderboard') renderLeaderboard();
    if (tabName === 'live') updateTtsEngineStatusLabel();

    drawerBackdrop.classList.remove('hidden');
    drawerSheet.classList.remove('hidden');
  }

  function closeDrawer() {
    activeDrawerTab = null;
    drawerBackdrop.classList.add('hidden');
    drawerSheet.classList.add('hidden');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindUIEvents() {
    document.getElementById('btn-open-gifts').addEventListener('click', () => openDrawer('gifts'));
    document.getElementById('btn-open-ingredients').addEventListener('click', () => openDrawer('ingredients'));
    document.getElementById('btn-open-leaderboard').addEventListener('click', () => openDrawer('leaderboard'));
    document.getElementById('btn-open-live').addEventListener('click', () => openDrawer('live'));
    statusPill.addEventListener('click', () => openDrawer('live'));

    document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);
    drawerBackdrop.addEventListener('click', closeDrawer);

    // Karıştır butonu
    document.getElementById('btn-stir').addEventListener('click', () => {
      audio.unlockAudio();
      audio.playSquish();
      if (scene3d) {
        scene3d.triggerStir(1.8);
        scene3d.jiggleVel += 0.35;
      }
      audio.enqueueDialogue(buildSituationDialogue('stir'), 'happy', 'low');
    });

    // Ses aç/kapa
    btnSound.addEventListener('click', () => {
      audio.unlockAudio();
      const nextMute = !audio.muted;
      audio.setMuted(nextMute);
      btnSound.textContent = nextMute ? '🔇' : '🔊';
    });

    // Yeni Slime (Sıfırla)
    document.getElementById('btn-reset-slime').addEventListener('click', () => {
      audio.unlockAudio();
      slimeState.reset();
      recentGiftsList.innerHTML = '';
      if (scene3d) {
        scene3d.syncSlimeState(slimeState);
        scene3d.setCharacterReaction('happy', 1.6);
      }
      refreshHUD();
      audio.enqueueDialogue(buildSituationDialogue('reset'), 'happy', 'urgent');
    });

    // Adet çarpanı (x1, x3, x5, x10)
    document.querySelectorAll('#qty-pills .qty-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectedQty = parseInt(pill.dataset.qty, 10) || 1;
        document.querySelectorAll('#qty-pills .qty-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        renderManualIngredients();
      });
    });

    // Alt sekme geçişi (Hediyeler / Doğrudan Malzeme)
    const subGiftsBtn = document.getElementById('subtab-gifts-btn');
    const subLabBtn = document.getElementById('subtab-lab-btn');
    const giftGrid = document.getElementById('gift-buttons-grid');
    const labGrid = document.getElementById('manual-ingredients-grid');

    subGiftsBtn.addEventListener('click', () => {
      subGiftsBtn.classList.add('active');
      subLabBtn.classList.remove('active');
      giftGrid.classList.remove('hidden');
      labGrid.classList.add('hidden');
    });

    subLabBtn.addEventListener('click', () => {
      subLabBtn.classList.add('active');
      subGiftsBtn.classList.remove('active');
      labGrid.classList.remove('hidden');
      giftGrid.classList.add('hidden');
    });

    // Otomatik Demo Yayın Simülasyonu toggle
    const simBtn = document.getElementById('btn-toggle-demo-sim');
    simBtn.addEventListener('click', () => {
      audio.unlockAudio();
      if (bridge.isDemoRunning) {
        bridge.stopDemoSimulation();
        simBtn.textContent = 'Başlat';
        simBtn.classList.remove('running');
      } else {
        bridge.startDemoSimulation();
        simBtn.textContent = 'Durdur';
        simBtn.classList.add('running');
      }
    });

    // Gerçek WebSocket Bağlantı Butonları
    document.getElementById('btn-ws-connect').addEventListener('click', () => {
      audio.unlockAudio();
      const url = document.getElementById('ws-url-input').value;
      bridge.connectWebSocket(url);
    });

    document.getElementById('btn-ws-disconnect').addEventListener('click', () => {
      bridge.disconnectWebSocket();
    });

    // Türkçe TTS Ayarları ve Test Kontrolleri
    const rateSlider = document.getElementById('tts-rate-slider');
    const pitchSlider = document.getElementById('tts-pitch-slider');
    const rateVal = document.getElementById('tts-rate-val');
    const pitchVal = document.getElementById('tts-pitch-val');

    rateSlider.addEventListener('input', () => {
      const rate = parseFloat(rateSlider.value);
      rateVal.textContent = `${rate.toFixed(2)}x`;
      audio.setVoiceSettings({ rate });
    });

    pitchSlider.addEventListener('input', () => {
      const pitch = parseFloat(pitchSlider.value);
      pitchVal.textContent = pitch.toFixed(2);
      audio.setVoiceSettings({ pitch });
    });

    document.getElementById('btn-test-tts').addEventListener('click', () => {
      audio.unlockAudio();
      const user = (document.getElementById('demo-username').value || 'slime_sever34').replace(/^@+/, '');
      const spokenUser = window.REACTION_DB.formatUserForSpeech(user);
      if (scene3d) scene3d.setCharacterReaction('happy', 2.0);
      audio.enqueueDialogue(
        {
          subtitle: `Teşekkürler @${user}! Türkçe seslendirme ve diyalog kuyruğu sorunsuz çalışıyor!`,
          spoken: `Teşekkürler ${spokenUser}! Türkçe seslendirme ve diyalog kuyruğu sorunsuz çalışıyor!`
        },
        'happy',
        'normal'
      );
    });

    document.getElementById('btn-clear-tts-queue').addEventListener('click', () => {
      audio.clearQueue();
    });
  }

  function bootstrap() {
    renderGiftButtons();
    renderManualIngredients();
    bindUIEvents();
    refreshHUD();
    init3DScene();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
