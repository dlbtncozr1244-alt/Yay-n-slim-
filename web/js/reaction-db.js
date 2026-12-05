/**
 * Slime Ustası LIVE - Türkçe Hediye & Durum Tepki Veritabanı
 * Her hediye, kullanıcı adı kişiselleştirmesi ve ruh hali için zengin diyalog havuzu.
 */

window.REACTION_DB = (function () {
  const recentPickMemory = {};

  /**
   * Kullanıcı adını seslendirme (TTS) için doğal okunuşa dönüştürür.
   * Örn: "slime_sever34" -> "slime sever 34"
   */
  function formatUserForSpeech(rawUser) {
    const clean = String(rawUser || 'izleyici').replace(/^@+/, '').trim();
    if (!clean) return 'dostum';
    return clean
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Aynı cümlenin üst üste tekrar etmesini önleyerek havuzdan rastgele cümle seçer.
   */
  function pickNonRepeating(poolKey, templates) {
    if (!templates || templates.length === 0) return '';
    if (templates.length === 1) return templates[0];

    const lastIdx = recentPickMemory[poolKey];
    let idx = Math.floor(Math.random() * templates.length);
    if (idx === lastIdx) {
      idx = (idx + 1) % templates.length;
    }
    recentPickMemory[poolKey] = idx;
    return templates[idx];
  }

  // Hediye bazlı tepki veritabanı
  const GIFT_REACTIONS = {
    lol: [
      'Teşekkürler {user}! LOL ile kaseye 1 kaşık sim döküldü, ışıl ışıl olduk!',
      'Vay {user}, harikasın! LOL geldi, slime disko topu gibi parlıyor!',
      'Çok sağ ol {user}! Bu simler slimea yıldız tozu kattı!'
    ],
    minik_allik: [
      'Teşekkürler {user}! Minik Allık ile slime pamuk şeker pembesine döndü!',
      'Bayıldım {user}! Tam istediğim tatlı pembe ton geldi!',
      'Harikasın {user}! Pembe boya kaseyi şenlendirdi!'
    ],
    parfum: [
      'Teşekkürler {user}! Parfüm sıktın, kase mis gibi köpük bulutu oldu!',
      'Oh mis gibi oldu {user}! Köpük ekledikçe slime pofuduklaşıyor!',
      'Çok sağ ol {user}! Laboratuvar parfüm ve köpük doldu!'
    ],
    keci_sokak_muzigi: [
      'Teşekkürler {user}! Keçi Sokak Müziği ile efsane mavi boya geldi!',
      'Meee! Çok sağ ol {user}, ritimle beraber mavi boyayı bastık!',
      'Süpersin {user}! Mavi tonu kaseye çok yakıştı!'
    ],
    asiri_tepki: [
      'Teşekkürler {user}! Aşırı Tepki geldi, köpükler kabardıkça kabarıyor!',
      'Aaa {user} çok sağ ol! Kase köpükle dolup taşıyor!',
      'Harikasın {user}! Bu köpük slimeı bulut gibi yaptı!'
    ],
    kontrol_altinda: [
      'Kral {user}, teşekkürler! Kontrol Altında ile 1 su kalkanı devreye girdi!',
      'Çok sağ ol {user}! Kalkan aktif, şimdi su saldırıları düşünsün!',
      'Süpersin {user}! Kaseyi koruyan su kalkanımız hazır!'
    ],
    muhafiz_yemini: [
      'Efsane {user}, çok teşekkürler! Muhafız Yemini ile tam 5 su kalkanı geldi!',
      'İnanılmazsın {user}! 5 kalkanla kase artık geçilmez bir kale!',
      'Büyük destek {user}! Muhafız Yemini sayesinde sular bizi durduramaz!'
    ],
    corgi: [
      'Teşekkürler {user}! Tatlı Corgi geldi ama patisiyle kaseye un döktü!',
      'Çok sağ ol {user}! Corgi ile 1 kaşık un eklendi, kıvam koyulaşıyor!',
      'Hav hav! Sağ ol {user}, unumuz geldi, kıvam toparlanıyor!'
    ],
    cay: [
      'Teşekkürler {user}! İnce belli bardakta çay geldi, slime biraz demlendi!',
      'Afiyet olsun {user}! Tavşan kanı çay kaseye karıştı!',
      'Çok sağ ol {user}! Çay molası verdik ama slimeın rengi değişti!'
    ],
    turk_kahvesi: [
      'Teşekkürler {user}! Türk Kahvesi için çok sağ ol, kırk yıl hatırı var!',
      'Mis gibi kahve geldi {user}! Slime da bizim gibi uyandı!',
      'Çok teşekkürler {user}! Kaseye bir kaşık Türk kahvesi karıştı!'
    ],
    donat: [
      'Teşekkürler {user}! Donat şekeriyle slime tatlı tatlı parladı!',
      'Çok sağ ol {user}! Donat geldi, şekerler kaseyi parlattı!',
      'Harikasın {user}! Şeker takviyesi slimea enerji verdi!'
    ],
    baklava: [
      'Teşekkürler {user}! Çıtır Baklava geldi, şerbet şekeri slimea karıştı!',
      'Çok sağ ol {user}! Baklava şekeriyle kase ışıldadı!',
      'Afiyet olsun {user}! Tatlı hediyen kaseyi süsledi!'
    ],
    dondurma: [
      'Teşekkürler {user}! Dondurma ile kaseye yumuşacık köpük düştü!',
      'Buz gibi sürpriz için sağ ol {user}! Köpük slimea çok yakıştı!',
      'Çok teşekkürler {user}! Dondurma köpüğü kabartıyor!'
    ],
    kebap: [
      'Vaay {user}, Kebap için dev teşekkürler! Ama usta kaseye 5 kaşık ketçap boşalttı!',
      'İnanamıyorum {user}! Kebap şöleni var ama kase kıpkırmızı ketçap oldu!',
      'Çok büyük hediye {user}, teşekkürler! 5 kaşık ketçapla ortalık karıştı!'
    ],
    zurafa: [
      'Dev hediye için teşekkürler {user}! Zürafa geldi ve 5 kaşık dev köpük bastı!',
      'Çok sağ ol {user}! Zürafa sayesinde kase dev köpük dağına döndü!',
      'Harikasın {user}! 5 kaşık köpükle bulut slime yapıyoruz!'
    ],
    yukselen_yildiz: [
      'Teşekkürler {user}! Yükselen Yıldız ile slime galaksi gibi parıldıyor!',
      'Çok sağ ol {user}! Yıldız tozu yağdı, kase ışıl ışıl!',
      'Muhteşemsin {user}! Slimeın parıltısı tavan yaptı!'
    ],
    hazine_kutusu: [
      'Büyük sürpriz {user}, teşekkürler! Hazine Kutusundan rastgele 5 malzeme fışkırdı!',
      'Çok sağ ol {user}! Hazine Kutusu açıldı, kase tam bir deney alanına döndü!',
      'Vay canına {user}! Kutudan çıkan 5 sürpriz malzeme kaseye karıştı!'
    ]
  };

  // Su saldırısı tepkileri (Kalkanlı ve Kalkansız)
  const WATER_REACTIONS = {
    blocked: [
      'Hahaa! Teşekkürler kalkan! {user} su sıktı ama su kalkanı tam blokladı!',
      'Sıfır hasar! {user} su yolladı ama kalkanımız kaya gibi durdu!',
      'Kalkan devrede! {user} gönderdiğin su damlası kaseye giremedi!'
    ],
    partial: [
      '{user} tam {count} su saldırısı yolladı! {blocked} tanesini kalkan tuttu ama {hit} tanesi kaseye girdi!',
      'Dikkat! {user} arka arkaya su sıktı; kalkan {blocked} saldırıyı kesti ama {hit} fıs su kaçtı!'
    ],
    hit: [
      'Eyvah! {user} su sıktı, kaçın üstüm ıslandı! Slime sulanıyor!',
      'Yapma {user}! Su geldikçe kafamı eğiyorum ama kase çorbaya dönecek!',
      'Aaa {user} su fışkırttı! Kıvam kaçmadan katılaştırıcı lazım!'
    ]
  };

  // Özel durum tepkileri (Panik, Karıştırma, Dürtme, Hoşgeldin)
  const SITUATION_REACTIONS = {
    panicLiquid: [
      'Eyvah! Slime tamamen suya döndü! Acil un, nişasta veya boraks ekleyin!',
      'Panik zamanı! Kase çorba oldu, kurtarmak için kıvam koyulaştırıcı lazım!'
    ],
    panicHard: [
      'İmdat! Slime taş gibi kaskatı oldu! Hemen su, tutkal veya sıvı sabun atın!',
      'Kaskatı kesildi! Kaşık dönmüyor, acil yumuşatmamız lazım!'
    ],
    stir: [
      'Güzelce karıştırıyorum, kıvam harika oturuyor!',
      'Vızz diye karıştırıyoruz! Bakalım renk nasıl oturacak!',
      'Tam kıvamına gelene kadar çevirmeye devam!'
    ],
    poke: [
      'Oo nasıl da esniyor, dokusuna bayıldım!',
      'Bıngıl bıngıl! Elastik kıvamı test ediyoruz!',
      'Sündür bakalım! Tutkalı bol olunca böyle uzuyor!'
    ],
    reset: [
      'Tertemiz yeni slime kasesi hazır! Hadi baştan harika bir tarif yapalım!',
      'Kaseyi sıfırladık! Bakalım bu yayında neler karışacak?'
    ]
  };

  /**
   * Hediye olayı için kullanıcı adını içeren doğal Türkçe cümle üretir.
   */
  function buildGiftDialogue({ user, gift, count = 1, waterBlocked = 0, waterHit = 0, treasureNames = [] }) {
    const displayUser = '@' + String(user || 'izleyici').replace(/^@+/, '');
    const spokenUser = formatUserForSpeech(user);

    let template = '';
    if (gift.category === 'water') {
      if (waterHit === 0 && waterBlocked > 0) {
        template = pickNonRepeating('water_blocked', WATER_REACTIONS.blocked);
      } else if (waterBlocked > 0 && waterHit > 0) {
        template = pickNonRepeating('water_partial', WATER_REACTIONS.partial);
      } else {
        template = pickNonRepeating('water_hit', WATER_REACTIONS.hit);
      }
    } else if (gift.id === 'hazine_kutusu' && treasureNames.length > 0) {
      const listStr = treasureNames.slice(0, 4).join(', ');
      template = `Büyük sürpriz {user}, teşekkürler! Hazine Kutusundan ${listStr} ve sürprizler kaseye döküldü!`;
    } else {
      const pool = GIFT_REACTIONS[gift.id] || [
        'Teşekkürler {user}! {gift} hediyesi için çok sağ ol!'
      ];
      template = pickNonRepeating(`gift_${gift.id}`, pool);
    }

    const fillVars = (str, userToken) => {
      let out = str
        .replace(/\{user\}/g, userToken)
        .replace(/\{gift\}/g, gift.name)
        .replace(/\{count\}/g, String(count))
        .replace(/\{blocked\}/g, String(waterBlocked))
        .replace(/\{hit\}/g, String(waterHit));

      if (count > 1 && gift.category !== 'water') {
        out = `${count} tane ${gift.name}! ` + out;
      }
      return out;
    };

    return {
      subtitle: fillVars(template, displayUser),
      spoken: fillVars(template, spokenUser)
    };
  }

  function buildSituationDialogue(key) {
    const pool = SITUATION_REACTIONS[key] || ['Harika gidiyoruz!'];
    const text = pickNonRepeating(`sit_${key}`, pool);
    return { subtitle: text, spoken: text };
  }

  return {
    GIFT_REACTIONS,
    WATER_REACTIONS,
    SITUATION_REACTIONS,
    formatUserForSpeech,
    buildGiftDialogue,
    buildSituationDialogue
  };
})();
