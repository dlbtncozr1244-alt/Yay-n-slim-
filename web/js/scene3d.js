/**
 * Slime Ustası LIVE - Three.js 3D Laboratuvar, Karakter, Cam Kase ve Dinamik Slime Motoru
 */

window.Scene3D = (function () {
  class SlimeLabScene {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.callbacks = callbacks;
      this.isReady = false;
      this.clock = null;

      // Animasyon durumları
      this.charState = 'idle';
      this.charStateTimer = 0;
      this.speechEnergy = 0;
      this.blinkTimer = 2.5;
      this.isBlinking = false;

      // Slime fizik & görsel hedef değerleri
      this.slimeTarget = {
        r: 132 / 255,
        g: 238 / 255,
        b: 212 / 255,
        viscosity: 52,
        fluffiness: 18,
        gloss: 68,
        glitter: 8,
        elasticity: 64,
        shields: 0
      };
      this.slimeCurrentColor = new THREE.Color(0x84eed4);
      this.jigglePos = 0;
      this.jiggleVel = 0;
      this.stirAmount = 0;
      this.stirAngle = 0;
      this.shieldFlash = 0;

      // Dokunmatik esneme / dürtme (stretch & poke)
      this.pokePoint = new THREE.Vector3(0, 0.7, 0);
      this.pokeStrength = 0;
      this.pokeTargetStrength = 0;
      this.stretchHeight = 0;
      this.isDraggingSlime = false;
      this.pointerNdc = new THREE.Vector2();
      this.raycaster = new THREE.Raycaster();

      // Düşen malzeme / parçacık efektleri
      this.particles = [];
      this.splashDrops = [];

      this._initThree();
      this._buildLaboratory();
      this._buildBowlAndShield();
      this._buildSlime();
      this._buildCharacter();
      this._bindTouchInteractions();

      this.isReady = true;
      this.clock = new THREE.Clock();
      this._animate();
    }

    _initThree() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x110b24);
      this.scene.fog = new THREE.FogExp2(0x110b24, 0.055);

      const width = this.canvas.clientWidth || 390;
      const height = this.canvas.clientHeight || 844;

      // Dikey 9:16 mobil ekran için optimize edilmiş kamera kadrajı
      this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 45);
      this.camera.position.set(0, 2.35, 5.15);
      this.camera.lookAt(0, 1.05, -0.25);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      // Stüdyo & Laboratuvar Işıklandırması
      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 0.85);
      this.scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
      keyLight.position.set(2.8, 5.8, 4.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 15;
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.001;
      this.scene.add(keyLight);

      // TikTok LIVE tarzı çift neon kenar ışığı (cyan & pembe)
      const cyanRim = new THREE.PointLight(0x22d3ee, 1.6, 10);
      cyanRim.position.set(-2.8, 2.7, -1.5);
      this.scene.add(cyanRim);

      const pinkRim = new THREE.PointLight(0xf43f5e, 1.5, 10);
      pinkRim.position.set(2.9, 2.6, -1.4);
      this.scene.add(pinkRim);

      // Kase altı yumuşak parlama ışığı
      this.bowlGlow = new THREE.PointLight(0x84eed4, 0.65, 4.5);
      this.bowlGlow.position.set(0, 0.55, 0.45);
      this.scene.add(this.bowlGlow);

      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      if (!this.renderer || !this.camera) return;
      const parent = this.canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;
      if (width <= 0 || height <= 0) return;

      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
    }

    _buildLaboratory() {
      const labGroup = new THREE.Group();

      // Parlak laboratuvar tezgahı
      const tableMat = new THREE.MeshStandardMaterial({
        color: 0x1e2438,
        roughness: 0.25,
        metalness: 0.35
      });
      const table = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 5.2), tableMat);
      table.position.set(0, -0.3, -0.5);
      table.receiveShadow = true;
      labGroup.add(table);

      // Tezgah ön neon şeridi
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(10, 0.035, 0.04), stripMat);
      frontStrip.position.set(0, 0.0, 2.11);
      labGroup.add(frontStrip);

      // Tezgah üstü ince laboratuvar karosu çizgileri
      const grid = new THREE.GridHelper(9, 18, 0x334155, 0x243047);
      grid.position.set(0, 0.005, -0.5);
      labGroup.add(grid);

      // Arka Laboratuvar Duvarı
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0x161230,
        roughness: 0.78,
        metalness: 0.1
      });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), wallMat);
      backWall.position.set(0, 3.3, -3.2);
      backWall.receiveShadow = true;
      labGroup.add(backWall);

      // Duvar rafları (sol ve sağ)
      const shelfMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.3,
        metalness: 0.5
      });
      [-1.7, 1.7].forEach((sx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.45), shelfMat);
        shelf.position.set(sx, 2.45, -2.95);
        shelf.castShadow = true;
        labGroup.add(shelf);
      });

      // Sol rafta renkli kimyasal şişeler
      const bottleColors = [0xec4899, 0x38bdf8, 0x4ade80, 0xfacc15];
      bottleColors.forEach((col, i) => {
        const bx = -2.3 + i * 0.4;
        const bottleGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.12, 0.36, 16),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.25,
            roughness: 0.2
          })
        );
        const neck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.055, 0.12, 12),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, transparent: true, opacity: 0.7 })
        );
        neck.position.y = 0.23;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.05, 12),
          new THREE.MeshStandardMaterial({ color: 0x0f172a })
        );
        cap.position.y = 0.3;
        bottleGroup.add(body, neck, cap);
        bottleGroup.position.set(bx, 2.68, -2.95);
        labGroup.add(bottleGroup);
      });

      // Sağ rafta Erlenmeyer balon ve tüp standı
      const flaskBody = new THREE.Mesh(
        new THREE.ConeGeometry(0.19, 0.36, 20),
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x9333ea,
          emissiveIntensity: 0.35,
          roughness: 0.15
        })
      );
      flaskBody.position.set(1.25, 2.68, -2.95);
      labGroup.add(flaskBody);

      const rackBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.08, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x475569 })
      );
      rackBase.position.set(2.0, 2.53, -2.95);
      labGroup.add(rackBase);

      [0x22d3ee, 0xf472b6, 0xa3e635].forEach((c, idx) => {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.38, 12),
          new THREE.MeshStandardMaterial({
            color: c,
            emissive: c,
            emissiveIntensity: 0.4,
            roughness: 0.15
          })
        );
        tube.position.set(1.75 + idx * 0.24, 2.75, -2.95);
        labGroup.add(tube);
      });

      // Tezgah kenarında minik laboratuvar tüpü ve dekoratif kupa
      const neonRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.025, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
      );
      neonRing.rotation.x = Math.PI / 2;
      neonRing.position.set(0, 0.02, 0.32);
      labGroup.add(neonRing);

      // Arka duvarda parlak "LAB" ekran paneli
      const monitorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.85, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      monitorFrame.position.set(0, 3.25, -3.14);
      const monitorScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.26, 0.7),
        new THREE.MeshBasicMaterial({ color: 0x0c2440 })
      );
      monitorScreen.position.set(0, 3.25, -3.105);
      labGroup.add(monitorFrame, monitorScreen);

      this.scene.add(labGroup);
    }

    _buildBowlAndShield() {
      this.bowlGroup = new THREE.Group();
      this.bowlGroup.position.set(0, 0, 0.32);

      // Kase tabanı metalik halka
      const baseRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.92, 0.12, 36),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          metalness: 0.75,
          roughness: 0.25
        })
      );
      baseRing.position.y = 0.06;
      baseRing.castShadow = true;
      baseRing.receiveShadow = true;
      this.bowlGroup.add(baseRing);

      // Cam kase profili (LatheGeometry) - büyük şeffaf borosilikat kase
      const points = [
        new THREE.Vector2(0.0, 0.1),
        new THREE.Vector2(0.75, 0.11),
        new THREE.Vector2(1.06, 0.35),
        new THREE.Vector2(1.22, 0.78),
        new THREE.Vector2(1.26, 1.18),
        new THREE.Vector2(1.29, 1.24),
        new THREE.Vector2(1.22, 1.24),
        new THREE.Vector2(1.18, 0.78),
        new THREE.Vector2(1.0, 0.36),
        new THREE.Vector2(0.7, 0.16),
        new THREE.Vector2(0.0, 0.15)
      ];
      const bowlGeo = new THREE.LatheGeometry(points, 48);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f7ff,
        transparent: true,
        opacity: 0.24,
        roughness: 0.06,
        metalness: 0.08,
        reflectivity: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.bowlMesh = new THREE.Mesh(bowlGeo, glassMat);
      this.bowlMesh.renderOrder = 3;
      this.bowlGroup.add(this.bowlMesh);

      // Kase ağız parıltı halkası
      const rimMesh = new THREE.Mesh(
        new THREE.TorusGeometry(1.255, 0.026, 14, 56),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          roughness: 0.08,
          metalness: 0.2,
          transparent: true,
          opacity: 0.72
        })
      );
      rimMesh.rotation.x = Math.PI / 2;
      rimMesh.position.y = 1.24;
      rimMesh.renderOrder = 4;
      this.bowlGroup.add(rimMesh);

      // Su Kalkanı Enerji Kubbesi (Shields > 0 olduğunda aktifleşir)
      const shieldGeo = new THREE.SphereGeometry(1.52, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.68);
      this.shieldMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        wireframe: false,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.shieldDome = new THREE.Mesh(shieldGeo, this.shieldMat);
      this.shieldDome.position.y = 0.22;
      this.shieldDome.renderOrder = 5;

      this.shieldWireMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        wireframe: true,
        depthWrite: false
      });
      this.shieldWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.54, 1),
        this.shieldWireMat
      );
      this.shieldWire.position.y = 0.68;
      this.shieldWire.renderOrder = 5;

      this.bowlGroup.add(this.shieldDome, this.shieldWire);
      this.scene.add(this.bowlGroup);
    }

    _buildSlime() {
      // Yüksek çözünürlüklü deforme edilebilir Slime kütlesi
      this.slimeBaseGeo = new THREE.SphereGeometry(0.98, 42, 30);
      this.slimeBasePositions = new Float32Array(this.slimeBaseGeo.attributes.position.array);

      this.slimeMat = new THREE.MeshPhysicalMaterial({
        color: this.slimeCurrentColor,
        roughness: 0.18,
        metalness: 0.05,
        clearcoat: 0.88,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.92
      });

      this.slimeMesh = new THREE.Mesh(this.slimeBaseGeo, this.slimeMat);
      this.slimeMesh.position.set(0, 0.56, 0.32);
      this.slimeMesh.castShadow = true;
      this.slimeMesh.receiveShadow = true;
      this.slimeMesh.renderOrder = 2;
      this.scene.add(this.slimeMesh);

      // 3D Sim / Parıltı Parçacıkları
      const glitterCount = 120;
      const gPos = new Float32Array(glitterCount * 3);
      this.glitterSeeds = [];
      for (let i = 0; i < glitterCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const r = 0.2 + Math.random() * 0.72;
        const y = -0.22 + Math.random() * 0.56;
        gPos[i * 3] = Math.cos(theta) * r;
        gPos[i * 3 + 1] = y;
        gPos[i * 3 + 2] = Math.sin(theta) * r;
        this.glitterSeeds.push({ theta, r, y, speed: 0.6 + Math.random() * 1.4, phase: Math.random() * 6.28 });
      }
      const glitterGeo = new THREE.BufferGeometry();
      glitterGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
      this.glitterMat = new THREE.PointsMaterial({
        color: 0xfffbeb,
        size: 0.065,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.glitterPoints = new THREE.Points(glitterGeo, this.glitterMat);
      this.glitterPoints.position.copy(this.slimeMesh.position);
      this.glitterPoints.renderOrder = 2;
      this.scene.add(this.glitterPoints);
    }

    _buildCharacter() {
      // Özgün genç laboratuvar karakteri: "Efe"
      this.character = new THREE.Group();
      this.character.position.set(0, 0.0, -1.42);

      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c39b, roughness: 0.58 });
      const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
      const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.55 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x271914, roughness: 0.65 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.7, transparent: true, opacity: 0.45 });

      // Gövde Grubu
      this.charTorso = new THREE.Group();
      this.charTorso.position.y = 1.15;

      const torsoCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.25, 20), coatMat);
      torsoCore.castShadow = true;
      this.charTorso.add(torsoCore);

      // İç tişört/hoodie yakası
      const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.25), hoodieMat);
      innerShirt.position.set(0, 0.12, 0.32);
      this.charTorso.add(innerShirt);

      // Laboratuvar önlük yakaları
      const lapelGeo = new THREE.BoxGeometry(0.14, 0.55, 0.08);
      const lapelL = new THREE.Mesh(lapelGeo, coatMat);
      lapelL.position.set(-0.18, 0.32, 0.41);
      lapelL.rotation.z = 0.22;
      const lapelR = new THREE.Mesh(lapelGeo, coatMat);
      lapelR.position.set(0.18, 0.32, 0.41);
      lapelR.rotation.z = -0.22;
      this.charTorso.add(lapelL, lapelR);

      // Yaka kartı
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.11, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.2 })
      );
      badge.position.set(-0.26, 0.18, 0.44);
      this.charTorso.add(badge);

      // Boyun
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.24, 14), skinMat);
      neck.position.set(0, 0.7, 0);
      this.charTorso.add(neck);

      // KAFA GRUBU
      this.charHead = new THREE.Group();
      this.charHead.position.set(0, 1.05, 0.02);

      const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), skinMat);
      headSphere.scale.set(0.96, 1.05, 0.96);
      headSphere.castShadow = true;
      this.charHead.add(headSphere);

      // Kulaklar
      [-0.4, 0.4].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), skinMat);
        ear.position.set(ex, -0.02, 0);
        ear.scale.set(0.6, 1.0, 0.7);
        this.charHead.add(ear);
      });

      // Saçlar (enerjik dağınık tutamlar)
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.445, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      hairCap.position.set(0, 0.05, -0.03);
      hairCap.rotation.x = -0.2;
      this.charHead.add(hairCap);

      const spikes = [
        [0, 0.46, 0.12, 0.16, 0.26, 0.18, 0.3],
        [-0.18, 0.43, 0.15, 0.14, 0.22, 0.15, 0.45],
        [0.19, 0.44, 0.14, 0.14, 0.24, 0.15, -0.4],
        [-0.31, 0.34, 0.05, 0.12, 0.18, 0.15, 0.7],
        [0.32, 0.34, 0.05, 0.12, 0.18, 0.15, -0.7]
      ];
      spikes.forEach(([x, y, z, rx, ry, rz, rotZ]) => {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(rx, ry, 10), hairMat);
        tuft.position.set(x, y, z);
        tuft.rotation.set(0.25, 0, rotZ);
        this.charHead.add(tuft);
      });

      // Alında şık koruyucu laboratuvar gözlüğü
      const goggleFrameMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 });
      const goggleLensMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.58,
        roughness: 0.1,
        metalness: 0.2
      });
      const goggleGroup = new THREE.Group();
      [-0.16, 0.16].forEach((gx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 10, 20), goggleFrameMat);
        ring.position.set(gx, 0.32, 0.37);
        ring.rotation.x = -0.35;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), goggleLensMat);
        lens.position.set(gx, 0.32, 0.375);
        lens.rotation.x = -0.35;
        goggleGroup.add(ring, lens);
      });
      const goggleBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), goggleFrameMat);
      goggleBridge.position.set(0, 0.33, 0.38);
      goggleGroup.add(goggleBridge);
      this.charHead.add(goggleGroup);

      // Gözler + Göz Kapakları
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const irisMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      this.eyelids = [];
      this.eyebrows = [];

      [-0.145, 0.145].forEach((ex, idx) => {
        const eyeBg = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), whiteMat);
        eyeBg.position.set(ex, 0.05, 0.355);
        eyeBg.scale.set(1, 1.12, 0.55);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), irisMat);
        pupil.position.set(ex, 0.045, 0.39);
        pupil.scale.set(1, 1.05, 0.5);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), whiteMat);
        glint.position.set(ex + 0.018, 0.068, 0.412);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.09), skinMat);
        lid.position.set(ex, 0.12, 0.38);
        this.eyelids.push(lid);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.045), hairMat);
        brow.position.set(ex, 0.175, 0.39);
        this.eyebrows.push(brow);

        this.charHead.add(eyeBg, pupil, glint, lid, brow);
      });

      // Burun & Yanaklar
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), skinMat);
      nose.position.set(0, -0.03, 0.42);
      nose.scale.set(0.9, 0.85, 1.15);
      this.charHead.add(nose);

      [-0.23, 0.23].forEach((cx) => {
        const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.065, 14), cheekMat);
        cheek.position.set(cx, -0.075, 0.385);
        cheek.rotation.y = cx < 0 ? -0.35 : 0.35;
        this.charHead.add(cheek);
      });

      // Animasyonlu Ağız & Çene
      this.mouthGroup = new THREE.Group();
      this.mouthGroup.position.set(0, -0.175, 0.385);
      const mouthOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0x7f1d1d })
      );
      mouthOuter.scale.set(1.2, 0.35, 0.45);
      const tongue = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfb7185 })
      );
      tongue.position.set(0, -0.025, 0.015);
      tongue.scale.set(1.1, 0.45, 0.5);
      this.mouthGroup.add(mouthOuter, tongue);
      this.charHead.add(this.mouthGroup);

      this.charTorso.add(this.charHead);

      // KOLLAR + KARIŞTIRMA KAŞIĞI (SPATULA)
      this.leftArm = new THREE.Group();
      this.leftArm.position.set(-0.5, 0.42, 0.05);
      const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.105, 0.65, 12), coatMat);
      lSleeve.position.set(0, -0.28, 0.12);
      lSleeve.rotation.x = -0.45;
      const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), skinMat);
      lHand.position.set(0, -0.58, 0.28);
      this.leftArm.add(lSleeve, lHand);
      this.charTorso.add(this.leftArm);

      this.rightArm = new THREE.Group();
      this.rightArm.position.set(0.5, 0.42, 0.05);
      const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.105, 0.65, 12), coatMat);
      rSleeve.position.set(0, -0.28, 0.14);
      rSleeve.rotation.x = -0.55;
      const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), skinMat);
      rHand.position.set(0, -0.58, 0.32);
      this.rightArm.add(rSleeve, rHand);

      // Spatula / Karıştırma Kaşığı
      this.spatula = new THREE.Group();
      this.spatula.position.set(0, -0.58, 0.36);
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.92, 10),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 })
      );
      stick.rotation.x = Math.PI / 2.4;
      stick.position.set(0, -0.1, 0.36);
      const paddle = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.03, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.25 })
      );
      paddle.rotation.x = Math.PI / 2.4;
      paddle.position.set(0, -0.26, 0.78);
      this.spatula.add(stick, paddle);
      this.rightArm.add(this.spatula);

      this.charTorso.add(this.rightArm);
      this.character.add(this.charTorso);
      this.scene.add(this.character);
    }

    _bindTouchInteractions() {
      const updatePointer = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onDown = (e) => {
        const pt = e.touches ? e.touches[0] : e;
        updatePointer(pt.clientX, pt.clientY);
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hits = this.raycaster.intersectObject(this.slimeMesh, false);
        if (hits.length > 0) {
          this.isDraggingSlime = true;
          this.pokePoint.copy(hits[0].point).sub(this.slimeMesh.position);
          this.pokeTargetStrength = 1.0;
          this.jiggleVel += 0.45;
          if (this.callbacks.onSlimePoke) this.callbacks.onSlimePoke();
        }
      };

      const onMove = (e) => {
        if (!this.isDraggingSlime) return;
        const pt = e.touches ? e.touches[0] : e;
        updatePointer(pt.clientX, pt.clientY);
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hits = this.raycaster.intersectObject(this.slimeMesh, false);
        if (hits.length > 0) {
          this.pokePoint.copy(hits[0].point).sub(this.slimeMesh.position);
        }
        this.stretchHeight = Math.min(0.68, Math.max(0.12, (this.pointerNdc.y + 0.35) * 0.85));
      };

      const onUp = () => {
        if (this.isDraggingSlime) {
          this.isDraggingSlime = false;
          this.pokeTargetStrength = 0;
          this.jiggleVel -= 0.55;
        }
      };

      this.canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    syncSlimeState(state) {
      const [r, g, b] = state.rgb;
      this.slimeTarget.r = r / 255;
      this.slimeTarget.g = g / 255;
      this.slimeTarget.b = b / 255;
      this.slimeTarget.viscosity = state.viscosity;
      this.slimeTarget.fluffiness = state.fluffiness;
      this.slimeTarget.gloss = state.gloss;
      this.slimeTarget.glitter = state.glitter;
      this.slimeTarget.elasticity = state.elasticity;
      this.slimeTarget.shields = state.shields;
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
      if (this.charState === 'idle') {
        this.setCharacterReaction('stir', duration);
      }
    }

    triggerShieldBlock() {
      this.shieldFlash = 1.0;
      this.setCharacterReaction('celebrate', 2.4);
      // Kalkan çarpma kıvılcımları
      this.spawnIngredientEffect(0x38bdf8, 18, true);
    }

    triggerWaterAttack(blocked) {
      if (blocked) {
        this.triggerShieldBlock();
        return;
      }
      this.setCharacterReaction('dodge', 1.8);
      this.spawnIngredientEffect(0x38bdf8, 22, false);
      this.jiggleVel += 0.65;
    }

    spawnIngredientEffect(colorHex, count = 12, bounceOffShield = false) {
      const geo = new THREE.SphereGeometry(0.065, 8, 8);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.25,
        roughness: 0.2
      });

      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.random() * 0.65;
        mesh.position.set(
          Math.cos(angle) * rad,
          2.6 + Math.random() * 0.9,
          0.32 + Math.sin(angle) * rad
        );
        const scale = 0.65 + Math.random() * 0.85;
        mesh.scale.setScalar(scale);

        const vx = bounceOffShield ? (Math.cos(angle) * 2.4) : (Math.random() - 0.5) * 0.5;
        const vy = bounceOffShield ? -2.2 : -3.2 - Math.random() * 1.4;
        const vz = bounceOffShield ? (Math.sin(angle) * 2.4) : (Math.random() - 0.5) * 0.5;

        this.scene.add(mesh);
        this.splashDrops.push({
          mesh,
          vx,
          vy,
          vz,
          life: 1.4,
          bounceOffShield,
          bounced: false
        });
      }
    }

    _updateDrops(dt) {
      for (let i = this.splashDrops.length - 1; i >= 0; i--) {
        const d = this.splashDrops[i];
        d.vy -= 6.5 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.life -= dt;

        if (d.bounceOffShield && !d.bounced && d.mesh.position.y < 1.65) {
          d.bounced = true;
          d.vy = Math.abs(d.vy) * 0.55 + 1.2;
          d.vx *= 1.8;
          d.vz *= 1.8;
        } else if (!d.bounceOffShield && d.mesh.position.y <= 0.72) {
          this.jiggleVel += 0.04;
          d.life = 0;
        }

        if (d.life <= 0 || d.mesh.position.y < 0.05) {
          this.scene.remove(d.mesh);
          this.splashDrops.splice(i, 1);
        }
      }
    }

    _updateSlime(dt, elapsed) {
      // Renk geçişi
      const targetCol = new THREE.Color(this.slimeTarget.r, this.slimeTarget.g, this.slimeTarget.b);
      this.slimeCurrentColor.lerp(targetCol, Math.min(1, dt * 4.5));
      this.slimeMat.color.copy(this.slimeCurrentColor);
      this.bowlGlow.color.copy(this.slimeCurrentColor);

      // Parlaklık & pürüzlülük
      const targetRoughness = Math.max(0.05, Math.min(0.75, 1.0 - this.slimeTarget.gloss / 105));
      this.slimeMat.roughness += (targetRoughness - this.slimeMat.roughness) * dt * 4;
      this.slimeMat.clearcoat = this.slimeTarget.gloss / 100;

      // Sıvılaştıkça hafif yarı saydamlaşma
      const targetOpacity = this.slimeTarget.viscosity < 25 ? 0.8 : 0.94;
      this.slimeMat.opacity += (targetOpacity - this.slimeMat.opacity) * dt * 3;

      // Sim parıltıları
      const glitterNorm = this.slimeTarget.glitter / 100;
      this.glitterMat.opacity = 0.06 + glitterNorm * 0.88;
      this.glitterMat.size = 0.04 + glitterNorm * 0.065;

      const gPos = this.glitterPoints.geometry.attributes.position;
      for (let i = 0; i < this.glitterSeeds.length; i++) {
        const s = this.glitterSeeds[i];
        const swirl = this.stirAmount > 0 ? elapsed * 2.2 : elapsed * 0.35;
        const a = s.theta + swirl * s.speed * 0.35;
        const puff = 1 + (this.slimeTarget.fluffiness / 100) * 0.22;
        gPos.array[i * 3] = Math.cos(a) * s.r * puff;
        gPos.array[i * 3 + 1] = s.y + Math.sin(elapsed * 2 + s.phase) * 0.04 + this.jigglePos * 0.25;
        gPos.array[i * 3 + 2] = Math.sin(a) * s.r * puff;
      }
      gPos.needsUpdate = true;

      // Jiggle yay fiziği
      const stiffness = 24 + (this.slimeTarget.viscosity / 100) * 28;
      const damping = 4.2 + (this.slimeTarget.viscosity / 100) * 3.5;
      const force = -stiffness * this.jigglePos - damping * this.jiggleVel;
      this.jiggleVel += force * dt;
      this.jigglePos += this.jiggleVel * dt;

      // Dürtme / Esneme geçişi
      this.pokeStrength += (this.pokeTargetStrength - this.pokeStrength) * Math.min(1, dt * 10);
      if (!this.isDraggingSlime) {
        this.stretchHeight *= Math.max(0, 1 - dt * 7);
      }

      if (this.stirAmount > 0) {
        this.stirAmount = Math.max(0, this.stirAmount - dt);
        this.stirAngle += dt * 7.5;
      }

      // Köpük kabarma hacmi
      const fluffScale = 1 + (this.slimeTarget.fluffiness / 100) * 0.25;
      const elasticityFactor = 0.6 + (this.slimeTarget.elasticity / 100) * 0.6;
      const liquidFactor = Math.max(0.15, 1.15 - this.slimeTarget.viscosity / 95);

      const posAttr = this.slimeBaseGeo.attributes.position;
      const baseArr = this.slimeBasePositions;

      for (let i = 0; i < posAttr.count; i++) {
        const bx = baseArr[i * 3];
        const by = baseArr[i * 3 + 1];
        const bz = baseArr[i * 3 + 2];

        // Kase içi doğal form: alt kısım kaseye oturur, üst kısım dalgalı yüzeydir
        let x = bx * fluffScale;
        let z = bz * fluffScale;
        let y = by * (0.48 + (this.slimeTarget.fluffiness / 100) * 0.26);

        if (y < -0.32) {
          y = -0.32 + (y + 0.32) * 0.25;
        }

        // Dalga deformasyonu (sıvılaştıkça hızlı dalga, sertleştikçe az dalga)
        const wave =
          Math.sin(bx * 3.4 + elapsed * (2.0 + liquidFactor * 2.5)) *
          Math.cos(bz * 3.2 - elapsed * 1.8) *
          0.055 *
          liquidFactor;

        // Karıştırma girdabı
        if (this.stirAmount > 0 && by > -0.1) {
          const dist = Math.sqrt(bx * bx + bz * bz);
          const swirlPower = Math.min(1, this.stirAmount) * 0.32 * (1 - dist * 0.45);
          const ang = Math.atan2(bz, bx) + swirlPower * 2.0;
          const nx = Math.cos(ang) * dist * fluffScale;
          const nz = Math.sin(ang) * dist * fluffScale;
          x = nx;
          z = nz;
          y += Math.sin(dist * 6 - this.stirAngle) * 0.055 * Math.min(1, this.stirAmount);
        }

        // Dokunmatik uzama (Stretch!)
        if (this.pokeStrength > 0.01 && by > -0.1) {
          const dx = bx - this.pokePoint.x;
          const dz = bz - this.pokePoint.z;
          const d2 = dx * dx + dz * dz;
          const pull = Math.exp(-d2 * 4.5) * this.pokeStrength * (0.38 + this.stretchHeight) * elasticityFactor;
          y += pull;
          x -= dx * pull * 0.22;
          z -= dz * pull * 0.22;
        }

        // Jiggle squash & stretch
        const squash = 1 - this.jigglePos * 0.25;
        const stretch = 1 + this.jigglePos * 0.45;
        x *= squash;
        z *= squash;
        y = y * stretch + (by > 0 ? wave : 0);

        // Kase duvarından taşmayı sınırlayan yumuşak sınır
        const radial = Math.sqrt(x * x + z * z);
        if (radial > 1.12) {
          const clampRatio = 1.12 / radial;
          x *= clampRatio;
          z *= clampRatio;
        }

        posAttr.array[i * 3] = x;
        posAttr.array[i * 3 + 1] = y;
        posAttr.array[i * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
      this.slimeBaseGeo.computeVertexNormals();

      // Su Kalkanı kubbe güncellemesi
      if (this.shieldFlash > 0) {
        this.shieldFlash = Math.max(0, this.shieldFlash - dt * 2.2);
      }
      const hasShield = this.slimeTarget.shields > 0;
      const targetDomeOpacity = hasShield ? 0.14 + Math.sin(elapsed * 3) * 0.03 + this.shieldFlash * 0.45 : this.shieldFlash * 0.4;
      const targetWireOpacity = hasShield ? 0.28 + this.shieldFlash * 0.55 : this.shieldFlash * 0.5;
      this.shieldMat.opacity += (targetDomeOpacity - this.shieldMat.opacity) * Math.min(1, dt * 8);
      this.shieldWireMat.opacity += (targetWireOpacity - this.shieldWireMat.opacity) * Math.min(1, dt * 8);
      this.shieldWire.rotation.y += dt * 0.45;
    }

    _updateCharacter(dt, elapsed) {
      if (this.charStateTimer > 0) {
        this.charStateTimer -= dt;
        if (this.charStateTimer <= 0) {
          this.charState = 'idle';
        }
      }

      // Göz kırpma
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.12 : 2.2 + Math.random() * 2.8;
      }
      const lidScaleY = this.isBlinking ? 7.5 : 1.0;
      this.eyelids.forEach((lid) => {
        lid.scale.y = lidScaleY;
        lid.position.y = this.isBlinking ? 0.06 : 0.12;
      });

      // Konuşma ağzı animasyonu (speechEnergy + hafif ifade)
      const mouthOpen = 0.28 + this.speechEnergy * (0.75 + Math.sin(elapsed * 24) * 0.28);
      this.mouthGroup.scale.y = Math.max(0.22, Math.min(1.8, mouthOpen));
      this.mouthGroup.scale.x = 1.0 + this.speechEnergy * 0.18;

      // Varsayılan hedefler
      let bodyY = 1.15 + Math.sin(elapsed * 2.4) * 0.025;
      let bodyX = 0;
      let bodyRotZ = 0;
      let bodyRotY = 0;
      let headRotX = 0.14 + Math.sin(elapsed * 1.4) * 0.04;
      let headRotY = Math.sin(elapsed * 0.9) * 0.08;
      let headRotZ = 0;
      let lArmRotX = -0.15 + Math.sin(elapsed * 2.2) * 0.08;
      let lArmRotZ = -0.12;
      let rArmRotX = -0.25 + Math.cos(elapsed * 2.2) * 0.08;
      let rArmRotZ = 0.1;
      let browY = 0.175;
      let browTilt = 0;

      if (this.charState === 'stir') {
        bodyY = 1.12 + Math.sin(elapsed * 6) * 0.02;
        headRotX = 0.28;
        rArmRotX = -0.78;
        rArmRotZ = Math.sin(elapsed * 8) * 0.25;
        lArmRotX = -0.45;
      } else if (this.charState === 'happy') {
        bodyY = 1.18 + Math.abs(Math.sin(elapsed * 8)) * 0.12;
        headRotZ = Math.sin(elapsed * 6) * 0.12;
        lArmRotX = -2.2 + Math.sin(elapsed * 10) * 0.25;
        lArmRotZ = -0.35;
        rArmRotX = -1.9 + Math.cos(elapsed * 10) * 0.25;
        rArmRotZ = 0.3;
        browY = 0.205;
      } else if (this.charState === 'celebrate') {
        bodyY = 1.2 + Math.abs(Math.sin(elapsed * 9.5)) * 0.18;
        bodyRotY = Math.sin(elapsed * 4.5) * 0.35;
        lArmRotX = -2.65;
        lArmRotZ = -0.45;
        rArmRotX = -2.65;
        rArmRotZ = 0.45;
        browY = 0.215;
      } else if (this.charState === 'annoyed') {
        headRotY = Math.sin(elapsed * 14) * 0.26;
        headRotX = -0.05;
        lArmRotX = -1.15;
        lArmRotZ = -0.55;
        rArmRotX = -1.15;
        rArmRotZ = 0.55;
        browY = 0.145;
        browTilt = 0.28;
      } else if (this.charState === 'dodge') {
        bodyX = Math.sin(elapsed * 9) * 0.52;
        bodyRotZ = -bodyX * 0.45;
        headRotX = -0.18;
        lArmRotX = -2.1;
        lArmRotZ = 0.3;
        rArmRotX = -2.1;
        rArmRotZ = -0.3;
        browY = 0.21;
      } else if (this.charState === 'panic') {
        bodyY = 1.17 + Math.abs(Math.sin(elapsed * 14)) * 0.08;
        headRotY = Math.sin(elapsed * 18) * 0.32;
        lArmRotX = -2.3 + Math.sin(elapsed * 18) * 0.45;
        rArmRotX = -2.3 - Math.sin(elapsed * 18) * 0.45;
        lArmRotZ = -0.4;
        rArmRotZ = 0.4;
        browY = 0.22;
        browTilt = -0.2;
      }

      const lerpRate = Math.min(1, dt * 11);
      this.charTorso.position.y += (bodyY - this.charTorso.position.y) * lerpRate;
      this.charTorso.position.x += (bodyX - this.charTorso.position.x) * lerpRate;
      this.charTorso.rotation.z += (bodyRotZ - this.charTorso.rotation.z) * lerpRate;
      this.charTorso.rotation.y += (bodyRotY - this.charTorso.rotation.y) * lerpRate;

      this.charHead.rotation.x += (headRotX - this.charHead.rotation.x) * lerpRate;
      this.charHead.rotation.y += (headRotY - this.charHead.rotation.y) * lerpRate;
      this.charHead.rotation.z += (headRotZ - this.charHead.rotation.z) * lerpRate;

      this.leftArm.rotation.x += (lArmRotX - this.leftArm.rotation.x) * lerpRate;
      this.leftArm.rotation.z += (lArmRotZ - this.leftArm.rotation.z) * lerpRate;
      this.rightArm.rotation.x += (rArmRotX - this.rightArm.rotation.x) * lerpRate;
      this.rightArm.rotation.z += (rArmRotZ - this.rightArm.rotation.z) * lerpRate;

      this.eyebrows[0].position.y = browY;
      this.eyebrows[1].position.y = browY;
      this.eyebrows[0].rotation.z = -browTilt;
      this.eyebrows[1].rotation.z = browTilt;
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this._updateDrops(dt);
      this._updateSlime(dt, elapsed);
      this._updateCharacter(dt, elapsed);

      this.renderer.render(this.scene, this.camera);
    }
  }

  function createScene(canvas, callbacks = {}) {
    if (typeof THREE !== 'undefined') {
      try {
        return new SlimeLabScene(canvas, callbacks);
      } catch (err) {
        console.warn('WebGL Three.js başlatılamadı, yedek 3D sahneye geçiliyor:', err);
      }
    }
    if (window.Fallback3D && window.Fallback3D.FallbackLabScene) {
      return new window.Fallback3D.FallbackLabScene(canvas, callbacks);
    }
    throw new Error('3D sahne motoru yüklenemedi.');
  }

  return { SlimeLabScene, createScene };
})();
