# Slime Ustası LIVE — Bağımsız Web Yayınlama (Hosting) ve TikTok LIVE Köprü Rehberi

Bu `web/` klasöründeki tüm dosyalar (`index.html`, `css/style.css`, `js/*.js`, `manifest.webmanifest`) **tamamen bağımsız** HTML, CSS ve JavaScript dosyalarıdır. Derleme (build) gerektirmez ve doğrudan telefonda Chrome üzerinden açılabilir.

## 1. Ücretsiz Web Hosting Üzerinde Yayınlama
Aşağıdaki ücretsiz servislerden birine yalnızca `web/` klasörünü yüklemeniz yeterlidir:

- **Netlify Drop (En Hızlı):** `https://app.netlify.com/drop` adresine gidin ve `web/` klasörünü sürükleyip bırakın. Anında `https://...netlify.app` bağlantısı oluşur; telefondan Chrome ile açabilirsiniz.
- **GitHub Pages:** Yeni bir GitHub reposu açıp `web/` klasörünün içindekileri ana dizine yükleyin → `Settings > Pages > Deploy from branch` seçin.
- **Vercel / Cloudflare Pages:** `web/` klasörünü statik site olarak yükleyin.

## 2. Gerçek TikTok LIVE Köprüsü Kurulumu
Tarayıcılar güvenlik kısıtlaması nedeniyle doğrudan TikTok LIVE WebSocket akışına bağlanamaz. Kendi canlı yayınınızdaki hediyeleri oyuna aktarmak için bilgisayarınızda küçük bir Node.js köprüsü çalıştırabilirsiniz:

```bash
mkdir tiktok-slime-bridge && cd tiktok-slime-bridge
npm init -y
npm install tiktok-live-connector ws
```

`server.js` dosyası:
```js
const { WebcastPushConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');

const TIKTOK_USERNAME = 'KENDI_TIKTOK_KULLANICI_ADINIZ';
const wss = new WebSocket.Server({ port: 8081 });
const tiktok = new WebcastPushConnection(TIKTOK_USERNAME);

wss.on('connection', (ws) => {
  console.log('Oyun bağlandı');
});

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  });
}

tiktok.connect().then(() => {
  console.log('TikTok LIVE bağlantısı kuruldu:', TIKTOK_USERNAME);
}).catch(console.error);

tiktok.on('gift', (data) => {
  if (data.giftType === 1 && !data.repeatEnd) return;
  broadcast({
    type: 'gift',
    user: data.uniqueId,
    giftName: data.giftName,
    count: data.repeatCount || 1
  });
});
```

Ardından oyundaki **📡 Canlı** sekmesinden `ws://localhost:8081` (veya telefonunuz için `wss://...` tünel adresi) ile bağlanabilirsiniz.
