/**
 * Slime Ustası LIVE - Malzemeler ve TikTok LIVE Hediye Eşleştirmeleri
 * Tüm renkler, fiziksel etkiler ve Türkçe tepki şablonları.
 */

window.SLIME_DATA = (function () {
  const INGREDIENTS = {
    tutkal: {
      id: 'tutkal',
      name: 'Tutkal',
      unit: 'kaşık',
      emoji: '🧴',
      color: [235, 240, 248],
      colorWeight: 0.12,
      viscosity: +4,
      fluffiness: 0,
      gloss: +8,
      glitter: 0,
      elasticity: +12,
      mood: 'happy',
      dropColor: 0xeef4ff
    },
    su: {
      id: 'su',
      name: 'Su',
      unit: 'fıs',
      emoji: '💧',
      color: [120, 205, 255],
      colorWeight: 0.04,
      viscosity: -12,
      fluffiness: -4,
      gloss: +5,
      glitter: 0,
      elasticity: -6,
      mood: 'dodge',
      dropColor: 0x38bdf8,
      isWater: true
    },
    boraks: {
      id: 'boraks',
      name: 'Boraks',
      unit: 'kaşık',
      emoji: '🧪',
      color: [220, 245, 255],
      colorWeight: 0.05,
      viscosity: +14,
      fluffiness: -3,
      gloss: -4,
      glitter: 0,
      elasticity: +5,
      mood: 'neutral',
      dropColor: 0xcffafe
    },
    un: {
      id: 'un',
      name: 'Un',
      unit: 'kaşık',
      emoji: '🌾',
      color: [248, 240, 222],
      colorWeight: 0.18,
      viscosity: +10,
      fluffiness: +2,
      gloss: -14,
      glitter: 0,
      elasticity: -5,
      mood: 'annoyed',
      dropColor: 0xfef3c7
    },
    kopuk: {
      id: 'kopuk',
      name: 'Tıraş Köpüğü',
      unit: 'kaşık',
      emoji: '☁️',
      color: [255, 255, 255],
      colorWeight: 0.14,
      viscosity: -1,
      fluffiness: +14,
      gloss: -6,
      glitter: 0,
      elasticity: +4,
      mood: 'happy',
      dropColor: 0xffffff
    },
    sim: {
      id: 'sim',
      name: 'Sim',
      unit: 'kaşık',
      emoji: '✨',
      color: null,
      colorWeight: 0,
      viscosity: +1,
      fluffiness: 0,
      gloss: +10,
      glitter: +18,
      elasticity: 0,
      mood: 'happy',
      dropColor: 0xfde047
    },
    boya_kirmizi: {
      id: 'boya_kirmizi',
      name: 'Kırmızı Boya',
      unit: 'doz',
      emoji: '🔴',
      color: [239, 68, 68],
      colorWeight: 0.42,
      viscosity: 0,
      fluffiness: 0,
      gloss: +2,
      glitter: 0,
      elasticity: 0,
      mood: 'happy',
      dropColor: 0xef4444
    },
    boya_mavi: {
      id: 'boya_mavi',
      name: 'Mavi Boya',
      unit: 'doz',
      emoji: '🔵',
      color: [59, 130, 246],
      colorWeight: 0.42,
      viscosity: 0,
      fluffiness: 0,
      gloss: +2,
      glitter: 0,
      elasticity: 0,
      mood: 'happy',
      dropColor: 0x3b82f6
    },
    boya_yesil: {
      id: 'boya_yesil',
      name: 'Yeşil Boya',
      unit: 'doz',
      emoji: '🟢',
      color: [34, 197, 94],
      colorWeight: 0.42,
      viscosity: 0,
      fluffiness: 0,
      gloss: +2,
      glitter: 0,
      elasticity: 0,
      mood: 'happy',
      dropColor: 0x22c55e
    },
    boya_pembe: {
      id: 'boya_pembe',
      name: 'Pembe Boya',
      unit: 'doz',
      emoji: '🩷',
      color: [244, 114, 182],
      colorWeight: 0.42,
      viscosity: 0,
      fluffiness: 0,
      gloss: +3,
      glitter: +2,
      elasticity: 0,
      mood: 'happy',
      dropColor: 0xf472b6
    },
    ketcap: {
      id: 'ketcap',
      name: 'Ketçap',
      unit: 'kaşık',
      emoji: '🍅',
      color: [200, 32, 32],
      colorWeight: 0.35,
      viscosity: -4,
      fluffiness: -2,
      gloss: +4,
      glitter: 0,
      elasticity: -4,
      mood: 'annoyed',
      dropColor: 0xdc2626
    },
    hardal: {
      id: 'hardal',
      name: 'Hardal',
      unit: 'kaşık',
      emoji: '🟡',
      color: [217, 168, 22],
      colorWeight: 0.35,
      viscosity: -2,
      fluffiness: -1,
      gloss: +2,
      glitter: 0,
      elasticity: -3,
      mood: 'annoyed',
      dropColor: 0xeab308
    },
    tuz: {
      id: 'tuz',
      name: 'Tuz',
      unit: 'kaşık',
      emoji: '🧂',
      color: [245, 245, 245],
      colorWeight: 0.05,
      viscosity: -7,
      fluffiness: -6,
      gloss: -5,
      glitter: +3,
      elasticity: -8,
      mood: 'annoyed',
      dropColor: 0xf8fafc
    },
    seker: {
      id: 'seker',
      name: 'Şeker',
      unit: 'kaşık',
      emoji: '🍬',
      color: [255, 248, 240],
      colorWeight: 0.06,
      viscosity: +2,
      fluffiness: +2,
      gloss: +8,
      glitter: +5,
      elasticity: +3,
      mood: 'happy',
      dropColor: 0xfef9c3
    },
    sivi_sabun: {
      id: 'sivi_sabun',
      name: 'Sıvı Sabun',
      unit: 'pompa',
      emoji: '🧼',
      color: [167, 243, 208],
      colorWeight: 0.14,
      viscosity: -3,
      fluffiness: +7,
      gloss: +9,
      glitter: 0,
      elasticity: +2,
      mood: 'happy',
      dropColor: 0x6ee7b7
    },
    sampuan: {
      id: 'sampuan',
      name: 'Şampuan',
      unit: 'kaşık',
      emoji: '🫧',
      color: [196, 181, 253],
      colorWeight: 0.14,
      viscosity: -2,
      fluffiness: +8,
      gloss: +10,
      glitter: +2,
      elasticity: +3,
      mood: 'happy',
      dropColor: 0xc4b5fd
    },
    yag: {
      id: 'yag',
      name: 'Yağ',
      unit: 'kaşık',
      emoji: '🫗',
      color: [250, 215, 95],
      colorWeight: 0.16,
      viscosity: -6,
      fluffiness: -3,
      gloss: +16,
      glitter: 0,
      elasticity: -6,
      mood: 'annoyed',
      dropColor: 0xfacc15
    },
    nisasta: {
      id: 'nisasta',
      name: 'Nişasta',
      unit: 'kaşık',
      emoji: '🥣',
      color: [252, 250, 245],
      colorWeight: 0.16,
      viscosity: +11,
      fluffiness: +3,
      gloss: -12,
      glitter: 0,
      elasticity: -3,
      mood: 'neutral',
      dropColor: 0xfafaf9
    },
    sut: {
      id: 'sut',
      name: 'Süt',
      unit: 'bardak',
      emoji: '🥛',
      color: [252, 252, 255],
      colorWeight: 0.22,
      viscosity: -8,
      fluffiness: 0,
      gloss: +4,
      glitter: 0,
      elasticity: -4,
      mood: 'annoyed',
      dropColor: 0xffffff
    },
    yumurta: {
      id: 'yumurta',
      name: 'Yumurta',
      unit: 'adet',
      emoji: '🥚',
      color: [253, 212, 72],
      colorWeight: 0.28,
      viscosity: -5,
      fluffiness: +2,
      gloss: +7,
      glitter: 0,
      elasticity: -5,
      mood: 'annoyed',
      dropColor: 0xfbbf24
    },
    kahve: {
      id: 'kahve',
      name: 'Kahve',
      unit: 'kaşık',
      emoji: '☕',
      color: [110, 68, 38],
      colorWeight: 0.32,
      viscosity: -3,
      fluffiness: 0,
      gloss: -2,
      glitter: +1,
      elasticity: -2,
      mood: 'neutral',
      dropColor: 0x78350f
    },
    krema: {
      id: 'krema',
      name: 'Krema',
      unit: 'kaşık',
      emoji: '🍦',
      color: [255, 246, 230],
      colorWeight: 0.18,
      viscosity: +2,
      fluffiness: +9,
      gloss: +6,
      glitter: 0,
      elasticity: +4,
      mood: 'happy',
      dropColor: 0xfef3c7
    },
    cay: {
      id: 'cay',
      name: 'Çay',
      unit: 'bardak',
      emoji: '🍵',
      color: [168, 88, 32],
      colorWeight: 0.25,
      viscosity: -6,
      fluffiness: -1,
      gloss: +3,
      glitter: 0,
      elasticity: -2,
      mood: 'happy',
      dropColor: 0xb45309
    }
  };

  /**
   * TikTok LIVE Hediye Eşleştirmeleri (Tüm kesinleşen ve diğer hediyeler)
   */
  const GIFTS = [
    // Kesinleşen eşleştirmeler
    {
      id: 'lol',
      name: 'LOL',
      coins: 20,
      emoji: '😂',
      category: 'confirmed',
      effectLabel: '1 kaşık sim',
      actions: [{ type: 'ingredient', ingredientId: 'sim', amount: 1 }],
      reactions: [
        '@{user} LOL attı! Kase disko topuna döndü, parlıyoruz!',
        '@{user} süpersin! Simler yağdı, slime ışıl ışıl oldu!'
      ]
    },
    {
      id: 'minik_allik',
      name: 'Minik Allık',
      coins: 20,
      emoji: '🌸',
      category: 'confirmed',
      effectLabel: '1 doz pembe boya',
      actions: [{ type: 'ingredient', ingredientId: 'boya_pembe', amount: 1 }],
      reactions: [
        '@{user} Minik Allık gönderdi! Slime pamuk şeker pembesine döndü!',
        'Off @{user}, tam tatlı pembe oldu! Bayıldım!'
      ]
    },
    {
      id: 'parfum',
      name: 'Parfüm',
      coins: 20,
      emoji: '🧴',
      category: 'confirmed',
      effectLabel: '1 kaşık köpük',
      actions: [{ type: 'ingredient', ingredientId: 'kopuk', amount: 1 }],
      reactions: [
        '@{user} Parfüm sıktı! Mis gibi köpük bulutuna dönüştü!',
        '@{user} sağ ol! Laboratuvar mis koktu, köpük pofuduk oldu!'
      ]
    },
    {
      id: 'keci_sokak_muzigi',
      name: 'Keçi Sokak Müziği',
      coins: 20,
      emoji: '🐐',
      category: 'confirmed',
      effectLabel: '1 doz mavi boya',
      actions: [{ type: 'ingredient', ingredientId: 'boya_mavi', amount: 1 }],
      reactions: [
        '@{user} Keçi Sokak Müziği ile mavi boya bastı! Ritme bak!',
        'Meee! @{user} mavi boyayı yapıştırdı, harika renk!'
      ]
    },
    {
      id: 'asiri_tepki',
      name: 'Aşırı Tepki',
      coins: 5,
      emoji: '🤯',
      category: 'confirmed',
      effectLabel: '1 kaşık köpük',
      actions: [{ type: 'ingredient', ingredientId: 'kopuk', amount: 1 }],
      reactions: [
        '@{user} Aşırı Tepki verdi! Köpükler fışkırıyor!',
        'Aaa @{user}! Köpüğü ekledim, slime kabardıkça kabarıyor!'
      ]
    },

    // Su Kalkanı Hediyeleri
    {
      id: 'kontrol_altinda',
      name: 'Kontrol Altında',
      coins: 1500,
      emoji: '🛡️',
      category: 'shield',
      bigGift: true,
      effectLabel: '+1 Su Kalkanı',
      actions: [{ type: 'shield', amount: 1 }],
      reactions: [
        'KRAL @{user}! Kontrol Altında ile 1 su kalkanı aktif! Şimdi sular düşünsün!',
        '@{user} kalkanı çekti! Bir sonraki su saldırısı duvara çarpacak!'
      ]
    },
    {
      id: 'muhafiz_yemini',
      name: 'Muhafız Yemini',
      coins: 4999,
      emoji: '⚔️',
      category: 'shield',
      bigGift: true,
      effectLabel: '+5 Su Kalkanı',
      actions: [{ type: 'shield', amount: 5 }],
      reactions: [
        'EFSANE @{user}!! Muhafız Yemini ile TAM 5 SU KALKANI geldi! Kase kale gibi oldu!',
        'OOO @{user} ortalığı yaktı! 5 kalkanla artık su işlemez bize!'
      ]
    },

    // Su Saldırısı Hediyeleri
    {
      id: 'gul',
      name: 'Gül',
      coins: 1,
      emoji: '🌹',
      category: 'water',
      effectLabel: '1 fıs su',
      actions: [{ type: 'water', amount: 1 }],
      reactionsBlocked: [
        'Hahaa! @{user} gül ile su sıktı ama KALKAN ENGELLEDİ! Sıfır hasar!',
        '@{user} su yolladı ama kalkanımız kaya gibi! Teşekkürler kalkan!'
      ],
      reactionsHit: [
        'Eyvah! @{user} gül attı, su geliyor! Kaçın üstüm ıslandı!',
        '@{user} yapma su ekleme, slime çorbaya dönecek!'
      ]
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      coins: 1,
      emoji: '🎵',
      category: 'water',
      effectLabel: '1 fıs su',
      actions: [{ type: 'water', amount: 1 }],
      reactionsBlocked: [
        '@{user} TikTok suyu fırlattı ama KALKAN BLOĞU geldi! Çok rahat!',
        'Kalkan devrede @{user}! Bu su damlası kaseye giremedi!'
      ],
      reactionsHit: [
        'Aaa @{user} TikTok suyu fışkırttı! Kafamı eğdim ama kaseye girdi!',
        '@{user} dur! Her TikTok hediyesi slimeı sulandırıyor!'
      ]
    },

    // Diğer Hediyeler
    {
      id: 'corgi',
      name: 'Corgi',
      coins: 299,
      emoji: '🐶',
      category: 'special',
      bigGift: true,
      effectLabel: '1 kaşık un',
      actions: [{ type: 'ingredient', ingredientId: 'un', amount: 1 }],
      reactions: [
        '@{user} tatlı Corgi yolladı! Ama köpek un çuvalını devirdi, un yağdı!',
        'Hav hav! @{user} Corgi ile 1 kaşık un ekledi, kıvam koyulaşıyor!'
      ]
    },
    {
      id: 'cay',
      name: 'Çay',
      coins: 50,
      emoji: '🍵',
      category: 'food',
      effectLabel: '1 bardak çay',
      actions: [{ type: 'ingredient', ingredientId: 'cay', amount: 1 }],
      reactions: [
        '@{user} ince belli bardakta çay ikram etti! Ama slimea döktük, afiyet olsun!',
        'Tavşan kanı çay @{user}’dan! Slime mis gibi demlendi!'
      ]
    },
    {
      id: 'turk_kahvesi',
      name: 'Türk Kahvesi',
      coins: 5,
      emoji: '☕',
      category: 'food',
      effectLabel: '1 kaşık kahve',
      actions: [{ type: 'ingredient', ingredientId: 'kahve', amount: 1 }],
      reactions: [
        '@{user} Türk Kahvesi gönderdi! Kırk yıl hatırı var ama slime kahveye döndü!',
        'Orta şekerli kahve @{user}’dan! Slime kendine geldi, uyandı!'
      ]
    },
    {
      id: 'donat',
      name: 'Donat',
      coins: 30,
      emoji: '🍩',
      category: 'food',
      effectLabel: '1 kaşık şeker',
      actions: [{ type: 'ingredient', ingredientId: 'seker', amount: 1 }],
      reactions: [
        '@{user} Donat attı! Şekerler kaseye döküldü, ışıl ışıl parladı!',
        'Mmm @{user}! Donat şekeri slimeı tatlı tatlı parlattı!'
      ]
    },
    {
      id: 'baklava',
      name: 'Baklava',
      coins: 2,
      emoji: '🍯',
      category: 'food',
      effectLabel: '1 kaşık şeker',
      actions: [{ type: 'ingredient', ingredientId: 'seker', amount: 1 }],
      reactions: [
        '@{user} çıtır Baklava yolladı! Şerbet şekeri slimea karıştı!',
        'Antep fıstığı yok ama @{user}’dan şahane baklava şekeri geldi!'
      ]
    },
    {
      id: 'dondurma',
      name: 'Dondurma',
      coins: 1,
      emoji: '🍦',
      category: 'food',
      effectLabel: '1 kaşık köpük',
      actions: [{ type: 'ingredient', ingredientId: 'kopuk', amount: 1 }],
      reactions: [
        '@{user} Dondurma gönderdi! Kaseye yumuşacık köpük düştü!',
        'Buz gibi dondurma @{user}’dan! Slime pofuduk oldu!'
      ]
    },
    {
      id: 'kebap',
      name: 'Kebap',
      coins: 2800,
      emoji: '🥙',
      category: 'special',
      bigGift: true,
      effectLabel: '5 kaşık ketçap',
      actions: [{ type: 'ingredient', ingredientId: 'ketcap', amount: 5 }],
      reactions: [
        'VAAAY @{user} KEBAP ATTI! Ama usta ketçap şişesini boşalttı, TAM 5 KAŞIK KETÇAP!!',
        'İnanamıyorum @{user}!! Kebap şöleni var ama kase kıpkırmızı ketçap oldu!'
      ]
    },
    {
      id: 'zurafa',
      name: 'Zürafa',
      coins: 1000,
      emoji: '🦒',
      category: 'special',
      bigGift: true,
      effectLabel: '5 kaşık köpük',
      actions: [{ type: 'ingredient', ingredientId: 'kopuk', amount: 5 }],
      reactions: [
        'DEV HEDİYE @{user}!! Zürafa geldi ve 5 kaşık dev köpük bastı! Kase taşıyor!',
        '@{user} Zürafa ile köpük patlaması yaşattı! Bulut slime geliyor!'
      ]
    },
    {
      id: 'yukselen_yildiz',
      name: 'Yükselen Yıldız',
      coins: 99,
      emoji: '🌟',
      category: 'special',
      bigGift: true,
      effectLabel: 'Slime parıltısı',
      actions: [{ type: 'sparkle', amount: 1 }],
      reactions: [
        '@{user} Yükselen Yıldız gönderdi! Slime galaksi gibi parıldıyor!',
        'Yıldız tozu yağdı @{user}! Kase resmen parlıyor!'
      ]
    },
    {
      id: 'hazine_kutusu',
      name: 'Hazine Kutusu',
      coins: 500,
      emoji: '🧰',
      category: 'special',
      bigGift: true,
      effectLabel: 'Rastgele 5 malzeme',
      actions: [{ type: 'treasure', amount: 5 }],
      reactions: [
        '@{user} HAZİNE KUTUSU açtı!! İçinden rastgele 5 sürpriz malzeme çıktı!',
        'BÜYÜK SÜRPRİZ @{user}!! Kaseye 5 tane rastgele malzeme boca edildi!'
      ]
    }
  ];

  // Hazine kutusunda seçilebilecek tüm mutfak & laboratuvar malzemeleri
  const TREASURE_POOL = Object.keys(INGREDIENTS).filter((id) => id !== 'su');

  const DEMO_USERS = [
    'slime_sever34',
    'efe_fan_tr',
    'ayse_nur',
    'kaaan_live',
    'zeynep_pop',
    'mert_oyunda',
    'pelinsu_99',
    'baran_bey',
    'deniz_yildizi',
    'uzayli_kedi'
  ];

  function findGiftByNameOrId(nameOrId) {
    if (!nameOrId) return null;
    const norm = String(nameOrId)
      .toLowerCase()
      .replace(/[ıİ]/g, 'i')
      .replace(/[şŞ]/g, 's')
      .replace(/[ğĞ]/g, 'g')
      .replace(/[üÜ]/g, 'u')
      .replace(/[öÖ]/g, 'o')
      .replace(/[çÇ]/g, 'c')
      .trim();

    for (const g of GIFTS) {
      const gId = g.id.replace(/_/g, ' ');
      const gName = g.name
        .toLowerCase()
        .replace(/[ıİ]/g, 'i')
        .replace(/[şŞ]/g, 's')
        .replace(/[ğĞ]/g, 'g')
        .replace(/[üÜ]/g, 'u')
        .replace(/[öÖ]/g, 'o')
        .replace(/[çÇ]/g, 'c');
      if (norm === g.id || norm === gId || norm === gName) {
        return g;
      }
    }

    // İngilizce / TikTok resmi ad alias'ları
    const aliases = {
      rose: 'gul',
      'tiktok': 'tiktok',
      perfume: 'parfum',
      'tiny blush': 'minik_allik',
      'goat street music': 'keci_sokak_muzigi',
      'overreact': 'asiri_tepki',
      'turkish coffee': 'turk_kahvesi',
      tea: 'cay',
      doughnut: 'donat',
      donut: 'donat',
      'ice cream': 'dondurma',
      'ice cream cone': 'dondurma',
      kebab: 'kebap',
      giraffe: 'zurafa',
      'rising star': 'yukselen_yildiz',
      'treasure box': 'hazine_kutusu',
      'under control': 'kontrol_altinda',
      'guardian oath': 'muhafiz_yemini'
    };
    if (aliases[norm]) {
      return GIFTS.find((g) => g.id === aliases[norm]) || null;
    }
    return null;
  }

  return {
    INGREDIENTS,
    GIFTS,
    TREASURE_POOL,
    DEMO_USERS,
    findGiftByNameOrId
  };
})();
