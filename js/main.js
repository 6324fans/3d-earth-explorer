/* eslint-disable */
/**
 * 3D 地球 · 世界地标探索
 * ------------------------------------------------------------------
 * 依赖：three.js r128（js/vendor/three.min.js + OrbitControls.js）
 * 数据：js/data.js 中的 window.LOCATIONS
 *
 * 交互说明：
 *  - 拖动旋转 / 滚轮缩放（OrbitControls）
 *  - 鼠标悬停地标   → 跟随鼠标显示中英双语介绍卡片
 *  - 点击地标 / 底部导航 → 相机飞行定位并固定卡片（可点 × 关闭）
 *  - 无操作数秒后地球自动缓慢旋转
 */
(function () {
  'use strict';

  var EARTH_RADIUS = 1;
  var MARKER_ALTITUDE = 1.005;      // 地标略高于地表，避免穿模
  var FACING_LIMIT = 0.15;          // 朝向系数低于该值的地标不可交互（在地球背面）
  var AUTO_ROTATE_RESUME_MS = 4000; // 无操作多久后恢复自转

  var container = document.getElementById('globe');
  var cardEl = document.getElementById('card');
  var loadingEl = document.getElementById('loading');

  // ---------- 依赖检查 ----------
  if (typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined') {
    loadingEl.classList.add('done');
    var missing = document.createElement('div');
    missing.className = 'webgl-error';
    missing.innerHTML = '缺少 three.js 运行库（js/vendor/ 目录不完整），无法渲染 3D 地球。<br>' +
      'three.js runtime is missing under js/vendor/, so the 3D Earth cannot start.';
    document.body.appendChild(missing);
    return;
  }

  // ---------- WebGL 可用性检查 ----------
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    loadingEl.classList.add('done');
    var err = document.createElement('div');
    err.className = 'webgl-error';
    err.innerHTML = '当前浏览器不支持 WebGL，无法渲染 3D 地球。<br>' +
      'Your browser does not support WebGL, so the 3D Earth cannot be rendered.';
    document.body.appendChild(err);
    return;
  }

  // ---------- 基础场景 ----------
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.copy(latLonToVector3(30, 106, 3.2)); // 初始视角对准东亚

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);

  var ambient = new THREE.AmbientLight(0xffffff, 0.62);
  scene.add(ambient);
  // 平行光挂在相机上：无论转到哪，观察面永远被照亮
  var sun = new THREE.DirectionalLight(0xffffff, 1.0);
  camera.add(sun);
  sun.position.set(2.5, 2, 2.5);
  sun.target.position.set(0, 0, 0);
  scene.add(camera);
  scene.add(sun.target);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.7;
  controls.maxDistance = 7;
  controls.rotateSpeed = 0.45;
  controls.zoomSpeed = 0.8;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;

  // ---------- 纹理加载 ----------
  var manager = new THREE.LoadingManager();
  var pctEl = document.getElementById('loadingPct');
  var barEl = document.getElementById('loadingBarInner');
  manager.onProgress = function (url, loaded, total) {
    var pct = total ? Math.round((loaded / total) * 100) : 0;
    pctEl.textContent = pct + '%';
    barEl.style.width = pct + '%';
  };
  manager.onLoad = hideLoading;
  manager.onError = function (url) { console.warn('[Earth] 纹理加载失败:', url); };
  setTimeout(hideLoading, 12000); // 兜底：即使个别纹理失败也不卡在加载页

  function hideLoading() { loadingEl.classList.add('done'); }

  var texLoader = new THREE.TextureLoader(manager);
  var earthMat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    specular: 0x333333,
    shininess: 18
  });
  texLoader.load('assets/textures/earth_atmos_2048.jpg', function (t) {
    t.encoding = THREE.sRGBEncoding;
    earthMat.map = t;
    earthMat.needsUpdate = true;
  }, undefined, function () {
    // 兜底：纹理缺失时退化为纯色地球 + 经纬网
    earthMat.color.setHex(0x1c4d8f);
    earthMat.needsUpdate = true;
    earthGroup.add(buildGraticule());
  });
  texLoader.load('assets/textures/earth_normal_2048.jpg', function (t) {
    earthMat.normalMap = t;
    earthMat.normalScale = new THREE.Vector2(0.85, 0.85);
    earthMat.needsUpdate = true;
  }, undefined, function () {});
  texLoader.load('assets/textures/earth_specular_2048.jpg', function (t) {
    earthMat.specularMap = t;
    earthMat.needsUpdate = true;
  }, undefined, function () {});

  // ---------- 地球本体 ----------
  var earthGroup = new THREE.Group();
  scene.add(earthGroup);

  var earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS, 64, 64), earthMat);
  earthGroup.add(earth);

  // 云层（可选素材，加载失败则跳过）
  new THREE.TextureLoader().load('assets/textures/earth_clouds_1024.png', function (t) {
    var clouds = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_RADIUS * 1.012, 64, 64),
      new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.55, depthWrite: false })
    );
    clouds.name = 'clouds';
    earthGroup.add(clouds);
  }, undefined, function () {});

  // 大气辉光（菲涅尔着色器，背面渲染 + 加色混合）
  var atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.15, 64, 64),
    new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0x4f8dff) } },
      vertexShader: [
        'varying vec3 vNormal;',
        'void main() {',
        '  vNormal = normalize(normalMatrix * normal);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 glowColor;',
        'varying vec3 vNormal;',
        'void main() {',
        '  float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);',
        '  gl_FragColor = vec4(glowColor, 1.0) * intensity;',
        '}'
      ].join('\n'),
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    })
  );
  scene.add(atmosphere);

  // ---------- 星空背景 ----------
  scene.add(buildStars(2400, 40, 90, 0x9db4ff, 0.7));
  scene.add(buildStars(900, 30, 60, 0xffffff, 0.45));

  function buildStars(count, rMin, rMax, color, size) {
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var r = rMin + Math.random() * (rMax - rMin);
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({
      color: color, size: size, sizeAttenuation: true,
      transparent: true, opacity: 0.85, depthWrite: false
    }));
  }

  // 纹理缺失时的经纬网兜底
  function buildGraticule() {
    var group = new THREE.Group();
    var mat = new THREE.LineBasicMaterial({ color: 0x7fb4ff, transparent: true, opacity: 0.25 });
    var i, j, pts, geo;
    for (i = -60; i <= 60; i += 30) { // 纬线
      pts = [];
      for (j = 0; j <= 96; j++) pts.push(latLonToVector3(i, (j / 96) * 360 - 180, 1.001));
      geo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(geo, mat));
    }
    for (i = 0; i < 180; i += 30) { // 经线
      pts = [];
      for (j = 0; j <= 96; j++) pts.push(latLonToVector3((j / 96) * 180 - 90, i, 1.001));
      geo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(geo, mat));
    }
    return group;
  }

  // ---------- 经纬度 → 三维坐标 ----------
  function latLonToVector3(lat, lon, radius) {
    var phi = (90 - lat) * Math.PI / 180;
    var theta = (lon + 180) * Math.PI / 180;
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  // ---------- 地标 ----------
  var glowTexture = buildGlowTexture();
  var markers = [];
  var hitMeshes = [];

  (window.LOCATIONS || []).forEach(function (loc, i) {
    var dir = latLonToVector3(loc.lat, loc.lon, 1).normalize();
    var group = new THREE.Group();
    group.position.copy(dir).multiplyScalar(MARKER_ALTITUDE);
    group.lookAt(dir.clone().multiplyScalar(2)); // +Z 朝外

    var dotMat = new THREE.MeshBasicMaterial({ color: 0xffd267, transparent: true });
    var dot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 16), dotMat);
    group.add(dot);

    var ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd267, transparent: true, opacity: 0.5,
      side: THREE.DoubleSide, depthWrite: false
    });
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.016, 0.021, 40), ringMat);
    ring.position.z = 0.002;
    group.add(ring);

    var spriteMat = new THREE.SpriteMaterial({
      map: glowTexture, color: 0xffd267, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var sprite = new THREE.Sprite(spriteMat);
    sprite.scale.setScalar(0.085);
    sprite.position.z = 0.004;
    group.add(sprite);

    // 放大的透明命中球，让悬停更好命中
    var hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hit.userData.locationId = loc.id;
    group.add(hit);

    earthGroup.add(group);
    markers.push({
      loc: loc, index: i, dir: dir, group: group,
      dot: dot, dotMat: dotMat, ring: ring, ringMat: ringMat,
      sprite: sprite, spriteMat: spriteMat, hit: hit,
      facing: 1, hoverScale: 1
    });
    hitMeshes.push(hit);
  });

  function buildGlowTexture() {
    var size = 128;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255, 224, 150, 1)');
    g.addColorStop(0.35, 'rgba(255, 210, 103, 0.55)');
    g.addColorStop(1, 'rgba(255, 210, 103, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  function markerById(id) {
    for (var i = 0; i < markers.length; i++) if (markers[i].loc.id === id) return markers[i];
    return null;
  }

  // ---------- 语音朗读（Web Speech API，使用系统语音） ----------
  var speechOK = 'speechSynthesis' in window;
  // 按优先级挑选自然度高的语音，避免浏览器随机分配机械声/口音声
  var VOICE_PREFS = {
    en: ['Google US English', 'Samantha', 'Alex', 'Google UK English Female', 'Daniel', 'Karen', 'Moira'],
    zh: ['Google 普通话（中国大陆）', 'Google 普通话', 'Tingting', '婷婷', 'Lili', 'Meijia', 'Sinji']
  };
  var voicePick = { en: null, zh: null, logged: false };

  function refreshVoices() {
    if (!speechOK) return;
    var vs = window.speechSynthesis.getVoices();
    if (!vs || !vs.length) return;
    voicePick.en = findVoice(vs, VOICE_PREFS.en, 'en');
    voicePick.zh = findVoice(vs, VOICE_PREFS.zh, 'zh');
    if (!voicePick.logged) {
      voicePick.logged = true;
      console.info('[Earth] 语音选择: EN =', voicePick.en && voicePick.en.name,
        '| ZH =', voicePick.zh && voicePick.zh.name,
        '（可用 EarthApp.voices() 查看全部，EarthApp.setVoice("en","名字") 手动更换）');
    }
  }

  function findVoice(vs, prefs, langPrefix) {
    var i, j;
    for (i = 0; i < prefs.length; i++) {
      for (j = 0; j < vs.length; j++) {
        if (vs[j].name && vs[j].name.indexOf(prefs[i]) !== -1) return vs[j];
      }
    }
    for (j = 0; j < vs.length; j++) {
      var lg = (vs[j].lang || '').replace('_', '-').toLowerCase();
      if (lg.indexOf(langPrefix) === 0) return vs[j];
    }
    return null;
  }

  if (speechOK) {
    refreshVoices(); // Chrome 首次可能为空，voiceschanged 后再取
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }

  function speak(text, lang) {
    if (!speechOK || !text) return;
    try {
      if (!voicePick.en && !voicePick.zh) refreshVoices();
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      var v = lang.indexOf('zh') === 0 ? voicePick.zh : voicePick.en;
      if (v) { u.voice = v; u.lang = v.lang || lang; }
      u.rate = 0.9;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 静默降级 */ }
  }
  function speakByMode(zh, en) {
    // 按当前界面语言选择朗读语种：纯英文界面读英文，其余读中文
    if (document.documentElement.dataset.lang === 'en') speak(en, 'en-US');
    else speak(zh, 'zh-CN');
  }

  // ---------- 三维坐标 → 经纬度（国家拾取用） ----------
  function vecToLatLon(p) {
    var n = p.clone().normalize();
    var lat = 90 - Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)) * 180 / Math.PI;
    var theta = Math.atan2(n.z, -n.x) * 180 / Math.PI;
    var lon = ((theta - 180) % 360 + 540) % 360 - 180;
    return { lat: lat, lon: lon };
  }

  // ---------- 大洋标签（Sprite 文字，点击可发音） ----------
  var oceanMarkers = [];
  var oceanHitObjs = [];
  (window.OCEANS || []).forEach(function (o) {
    var dir = latLonToVector3(o.lat, o.lon, 1).normalize();
    var sprite = buildTextSprite(o.zh, o.en);
    sprite.position.copy(dir).multiplyScalar(1.03);
    sprite.userData.oceanId = o.id;
    earthGroup.add(sprite);
    oceanMarkers.push({ data: o, dir: dir, sprite: sprite });
    oceanHitObjs.push(sprite);
  });

  function buildTextSprite(zh, en) {
    var w = 512, h = 192;
    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(20, 60, 160, 0.9)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(214, 232, 255, 0.96)';
    ctx.font = '600 60px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(zh, w / 2, 86);
    ctx.font = '500 30px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = 'rgba(176, 200, 240, 0.9)';
    ctx.fillText(en, w / 2, 136);
    var tex = new THREE.CanvasTexture(canvas);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false });
    var sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.42, 0.1575, 1);
    return sprite;
  }

  // ---------- 国家边界层（world-atlas 110m TopoJSON） ----------
  var geoFeatures = [];        // { name, zh, polys: [{outer, holes, bbox}] }
  var highlightLines = null;   // 选中国家的高亮边界
  var geoReady = false;

  (function initGeoLayer() {
    if (typeof topojson === 'undefined' || !window.fetch) return;
    fetch('assets/geo/countries-110m.json?v=3')
      .then(function (r) { return r.json(); })
      .then(function (topo) {
        var fc = topojson.feature(topo, topo.objects.countries);
        var segs = [];
        fc.features.forEach(function (f) {
          var name = (f.properties && f.properties.name) || '';
          var geom = f.geometry;
          if (!geom) return;
          var polys = geom.type === 'Polygon' ? [geom.coordinates]
                    : geom.type === 'MultiPolygon' ? geom.coordinates : [];
          var rec = { name: name, zh: (window.COUNTRY_ZH || {})[name] || '', polys: [] };
          polys.forEach(function (rings) {
            if (!rings.length) return;
            rec.polys.push({
              outer: rings[0],
              holes: rings.slice(1),
              bbox: ringBBox(rings[0])
            });
            rings.forEach(function (ring) { pushRingSegments(ring, segs); });
          });
          geoFeatures.push(rec);
        });
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs), 3));
        var lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
          color: 0x86c8ff, transparent: true, opacity: 0.32, depthWrite: false
        }));
        lines.renderOrder = 1;
        earthGroup.add(lines);
        geoReady = true;
      })
      .catch(function (e) { console.warn('[Earth] 国家边界数据加载失败:', e); });
  })();

  function pushRingSegments(ring, segs) {
    var prev = null;
    for (var i = 0; i < ring.length; i++) {
      var v = latLonToVector3(ring[i][1], ring[i][0], 1.002);
      if (prev) { segs.push(prev.x, prev.y, prev.z, v.x, v.y, v.z); }
      prev = v;
    }
  }

  function ringBBox(ring) {
    var minX = 999, minY = 999, maxX = -999, maxY = -999;
    for (var i = 0; i < ring.length; i++) {
      var x = ring[i][0], y = ring[i][1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return [minX, minY, maxX, maxY];
  }

  function pointInRing(lon, lat, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1];
      var xj = ring[j][0], yj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) &&
          (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  function countryAt(lon, lat) {
    for (var i = 0; i < geoFeatures.length; i++) {
      var f = geoFeatures[i];
      for (var p = 0; p < f.polys.length; p++) {
        var poly = f.polys[p];
        var b = poly.bbox;
        if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
        if (!pointInRing(lon, lat, poly.outer)) continue;
        var inHole = false;
        for (var h = 0; h < poly.holes.length; h++) {
          if (pointInRing(lon, lat, poly.holes[h])) { inHole = true; break; }
        }
        if (!inHole) return f;
      }
    }
    return null;
  }

  function highlightCountry(feature) {
    clearHighlight();
    if (!feature) return;
    highlightLines = new THREE.Group();
    feature.polys.forEach(function (poly) {
      [poly.outer].concat(poly.holes).forEach(function (ring) {
        var pts = [];
        for (var i = 0; i < ring.length; i++) {
          pts.push(latLonToVector3(ring[i][1], ring[i][0], 1.004));
        }
        var geo = new THREE.BufferGeometry().setFromPoints(pts);
        highlightLines.add(new THREE.Line(geo, new THREE.LineBasicMaterial({
          color: 0xffd267, transparent: true, opacity: 0.95, depthWrite: false
        })));
      });
    });
    highlightLines.renderOrder = 2;
    earthGroup.add(highlightLines);
  }

  function clearHighlight() {
    if (!highlightLines) return;
    earthGroup.remove(highlightLines);
    highlightLines.traverse(function (obj) { if (obj.geometry) obj.geometry.dispose(); });
    highlightLines = null;
  }

  // ---------- 交互状态 ----------
  var raycaster = new THREE.Raycaster();
  var pointerNdc = new THREE.Vector2(-10, -10);
  var mouse = { x: -100, y: -100 };
  var hovered = null;       // 当前悬停的 marker
  var hoveredOcean = null;  // 当前悬停的大洋标签
  var pinned = null;        // 当前固定卡片的 marker
  var cardLocId = null;     // 卡片当前渲染的地点，避免重复刷 DOM
  var flight = null;        // 相机飞行动画状态
  var resumeTimer = null;
  var pointerDownPos = null;
  var lastCountryPickAt = 0;   // 国家悬停拾取节流
  var currentGeo = null;       // 当前打开的国家/大洋弹窗数据
  var labelName = null;        // 悬停国名标签当前内容缓存

  renderer.domElement.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });
  renderer.domElement.addEventListener('pointerleave', function () {
    pointerNdc.set(-10, -10);
    setHovered(null);
  });
  renderer.domElement.addEventListener('pointerdown', function (e) {
    pointerDownPos = { x: e.clientX, y: e.clientY, t: Date.now() };
  });
  renderer.domElement.addEventListener('pointerup', function (e) {
    if (!pointerDownPos) return;
    var dx = e.clientX - pointerDownPos.x;
    var dy = e.clientY - pointerDownPos.y;
    var isClick = (dx * dx + dy * dy) < 36 && (Date.now() - pointerDownPos.t) < 500;
    pointerDownPos = null;
    if (!isClick) return;
    // 点击优先级：地标 > 大洋标签 > 国家区域 > 空白（关闭弹层）
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    var m = pickMarker();
    if (m) {
      closeGeoPop();
      selectLocation(m.loc.id, false);
      return;
    }
    var o = pickOcean();
    if (o) {
      showGeoPop({ kind: 'ocean', zh: o.data.zh, en: o.data.en }, e.clientX, e.clientY);
      return;
    }
    var c = pickCountry();
    if (c) {
      showGeoPop({ kind: 'country', zh: c.zh || c.name, en: c.name, feature: c }, e.clientX, e.clientY);
      return;
    }
    if (pinned) closeCard();
    closeGeoPop();
  });

  controls.addEventListener('start', function () {
    container.classList.add('grabbing');
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
  });
  controls.addEventListener('end', function () {
    container.classList.remove('grabbing');
    scheduleAutoRotate();
  });

  function scheduleAutoRotate() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(function () {
      if (!pinned && !hovered && !flight && !currentGeo) controls.autoRotate = true;
    }, AUTO_ROTATE_RESUME_MS);
  }

  function pickMarker() {
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObjects(hitMeshes, false);
    for (var i = 0; i < hits.length; i++) {
      var m = markerById(hits[i].object.userData.locationId);
      if (m && m.facing > FACING_LIMIT) return m;
    }
    return null;
  }

  function pickOcean() {
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObjects(oceanHitObjs, false);
    for (var i = 0; i < hits.length; i++) {
      var id = hits[i].object.userData.oceanId;
      for (var j = 0; j < oceanMarkers.length; j++) {
        var om = oceanMarkers[j];
        if (om.data.id === id && om.dir.dot(camDir) > 0.1) return om;
      }
    }
    return null;
  }

  function pickCountry() {
    if (!geoReady) return null;
    raycaster.setFromCamera(pointerNdc, camera);
    var hits = raycaster.intersectObject(earth, false);
    if (!hits.length) return null;
    var ll = vecToLatLon(hits[0].point);
    return countryAt(ll.lon, ll.lat);
  }

  function setHovered(m) {
    if (hovered === m) return;
    hovered = m;
    container.classList.toggle('pointing', !!m);
    if (m) {
      controls.autoRotate = false;
      clearTimeout(resumeTimer);
    } else {
      scheduleAutoRotate();
    }
  }

  // ---------- 信息卡片 ----------
  var cardImg = document.getElementById('cardImg');
  var cardFigure = cardImg.parentElement;
  cardImg.addEventListener('error', function () {
    // 照片缺失时自动降级到同名 SVG 插图；SVG 也没有才隐藏图片区
    if (/\.jpg$/i.test(cardImg.getAttribute('src') || '')) {
      cardImg.src = cardImg.getAttribute('src').replace(/\.jpg$/i, '.svg');
    } else {
      cardFigure.classList.add('no-img');
    }
  });
  cardImg.addEventListener('load', function () { cardFigure.classList.remove('no-img'); });

  function setCardContent(loc) {
    if (cardLocId === loc.id) return;
    cardLocId = loc.id;
    document.getElementById('cardNameZh').textContent = loc.name.zh;
    document.getElementById('cardNameEn').textContent = loc.name.en;
    document.getElementById('cardCountryZh').textContent = loc.country.zh;
    document.getElementById('cardCountryEn').textContent = loc.country.en;
    document.getElementById('cardIntroZh').textContent = loc.intro.zh;
    document.getElementById('cardIntroEn').textContent = loc.intro.en;
    document.getElementById('cardCredit').textContent = loc.credit || '';
    cardImg.src = loc.image;
    cardImg.alt = loc.name.zh + ' ' + loc.name.en;
    var tags = document.getElementById('cardTags');
    tags.innerHTML = '';
    (loc.tags || []).forEach(function (tag) {
      var li = document.createElement('li');
      var zh = document.createElement('span'); zh.className = 'zh'; zh.textContent = tag.zh;
      var en = document.createElement('span'); en.className = 'en'; en.textContent = tag.en;
      li.appendChild(document.createTextNode((tag.icon || '✨') + ' '));
      li.appendChild(zh);
      li.appendChild(en);
      tags.appendChild(li);
    });
  }

  function showCardAt(x, y, anchorRight) {
    cardEl.hidden = false;
    // 需要先渲染一帧才能拿到尺寸，宽高兜底
    var w = cardEl.offsetWidth || 316;
    var h = cardEl.offsetHeight || 380;
    var left = anchorRight ? x + 22 : x + 18;
    var top = y - (anchorRight ? h * 0.35 : -18);
    if (left + w > window.innerWidth - 10) left = x - w - 22;
    if (left < 10) left = 10;
    if (top + h > window.innerHeight - 10) top = window.innerHeight - h - 10;
    if (top < 10) top = 10;
    cardEl.style.left = left + 'px';
    cardEl.style.top = top + 'px';
    cardEl.classList.add('visible');
  }

  function hideCard() {
    // 仅隐藏，不清空 cardLocId：内容缓存由 setCardContent 按 id 去重
    cardEl.classList.remove('visible');
  }

  document.getElementById('cardClose').addEventListener('click', closeCard);

  function closeCard() {
    pinned = null;
    cardEl.classList.remove('pinned');
    hideCard();
    setChipActive(null);
    scheduleAutoRotate();
  }

  // 地标卡片发音按钮（固定卡片时可点击）
  document.getElementById('speakZhBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    var m = markerById(cardLocId);
    if (m) speak(m.loc.name.zh + '，' + m.loc.country.zh, 'zh-CN');
  });
  document.getElementById('speakEnBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    var m = markerById(cardLocId);
    if (m) speak(m.loc.name.en + ', ' + m.loc.country.en, 'en-US');
  });

  // ---------- 国家 / 大洋 弹窗 ----------
  var geoPopEl = document.getElementById('geoPop');
  var countryLabelEl = document.getElementById('countryLabel');
  document.getElementById('geoPopClose').addEventListener('click', closeGeoPop);
  document.getElementById('geoSpeakZh').addEventListener('click', function () {
    if (currentGeo) speak(currentGeo.zh || currentGeo.en, 'zh-CN');
  });
  document.getElementById('geoSpeakEn').addEventListener('click', function () {
    if (currentGeo) speak(currentGeo.en, 'en-US');
  });

  function showGeoPop(info, x, y) {
    currentGeo = info;
    document.getElementById('geoPopType').textContent =
      info.kind === 'ocean' ? '大洋 · OCEAN' : '国家/地区 · COUNTRY';
    document.getElementById('geoPopZh').textContent = info.zh || info.en;
    document.getElementById('geoPopEn').textContent = info.en;
    highlightCountry(info.feature || null);
    updateCountryLabel(null);
    geoPopEl.hidden = false;
    var w = geoPopEl.offsetWidth || 240;
    var h = geoPopEl.offsetHeight || 160;
    var left = x + 16, top = y + 12;
    if (left + w > window.innerWidth - 10) left = x - w - 16;
    if (top + h > window.innerHeight - 10) top = window.innerHeight - h - 10;
    if (left < 10) left = 10;
    if (top < 10) top = 10;
    geoPopEl.style.left = left + 'px';
    geoPopEl.style.top = top + 'px';
    geoPopEl.classList.add('visible');
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
    speakByMode(info.zh || info.en, info.en); // 点击即发音
  }

  function closeGeoPop() {
    if (!currentGeo) return;
    currentGeo = null;
    geoPopEl.classList.remove('visible');
    geoPopEl.hidden = true;
    clearHighlight();
    scheduleAutoRotate();
  }

  function updateCountryLabel(f) {
    if (!f || currentGeo) {
      if (labelName !== null) {
        labelName = null;
        countryLabelEl.hidden = true;
      }
      return;
    }
    if (labelName !== f.name) {
      labelName = f.name;
      countryLabelEl.innerHTML = '';
      var zh = document.createElement('span');
      zh.className = 'zh';
      zh.textContent = f.zh || f.name;
      var en = document.createElement('span');
      en.className = 'en';
      en.textContent = f.name;
      countryLabelEl.appendChild(zh);
      countryLabelEl.appendChild(en);
      countryLabelEl.hidden = false;
    }
    var lw = countryLabelEl.offsetWidth || 110;
    var left = mouse.x + 14;
    if (left + lw > window.innerWidth - 8) left = mouse.x - lw - 14;
    countryLabelEl.style.left = left + 'px';
    countryLabelEl.style.top = (mouse.y + 18) + 'px';
  }

  // ---------- 相机飞行 ----------
  function flyTo(lat, lon, done) {
    var radius = THREE.MathUtils.clamp(camera.position.length(), 2.2, 3.4);
    var fromDir = camera.position.clone().normalize();
    var toDir = latLonToVector3(lat, lon, 1).normalize();
    if (fromDir.dot(toDir) < -0.999) toDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.05);
    flight = {
      fromDir: fromDir, toDir: toDir,
      fromRadius: camera.position.length(), toRadius: radius,
      start: performance.now(), duration: 1200, done: done
    };
    controls.enabled = false;
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
  }

  function updateFlight(now) {
    if (!flight) return;
    var t = Math.min((now - flight.start) / flight.duration, 1);
    var k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // easeInOutCubic
    var dir = flight.fromDir.clone().lerp(flight.toDir, k).normalize();
    var radius = flight.fromRadius + (flight.toRadius - flight.fromRadius) * k;
    camera.position.copy(dir.multiplyScalar(radius));
    camera.lookAt(0, 0, 0);
    if (t >= 1) {
      var done = flight.done;
      flight = null;
      controls.enabled = true;
      if (done) done();
    }
  }

  // ---------- 底部导航 ----------
  var chipsNav = document.getElementById('chips');
  (window.LOCATIONS || []).forEach(function (loc) {
    var btn = document.createElement('button');
    btn.className = 'chip';
    btn.dataset.id = loc.id;
    var zh = document.createElement('span'); zh.className = 'zh'; zh.textContent = loc.name.zh;
    var en = document.createElement('span'); en.className = 'en'; en.textContent = loc.name.en;
    btn.appendChild(zh);
    btn.appendChild(en);
    btn.addEventListener('click', function () { selectLocation(loc.id, true); });
    chipsNav.appendChild(btn);
  });

  function setChipActive(id) {
    var chips = chipsNav.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', chips[i].dataset.id === id);
    }
  }

  function selectLocation(id, fly) {
    var m = markerById(id);
    if (!m) return;
    closeGeoPop();
    pinned = m;
    setCardContent(m.loc);
    cardEl.classList.add('pinned');
    setChipActive(id);
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
    if (fly) flyTo(m.loc.lat, m.loc.lon);
  }

  // ---------- 语言切换 ----------
  var langButtons = document.querySelectorAll('[data-set-lang]');
  langButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.documentElement.dataset.lang = btn.dataset.setLang;
      langButtons.forEach(function (b) { b.classList.toggle('active', b === btn); });
    });
  });

  // ---------- file:// 协议提示 ----------
  if (location.protocol === 'file:') {
    var tip = document.getElementById('fileProtocolTip');
    tip.hidden = false;
    tip.addEventListener('click', function () { tip.hidden = true; });
  }

  // ---------- 主循环 ----------
  var clock = new THREE.Clock();
  var camDir = new THREE.Vector3();
  var markerScreen = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    var now = performance.now();
    var t = clock.getElapsedTime();

    updateFlight(now);
    controls.update();

    camDir.copy(camera.position).normalize();

    // 地标：背面淡出 + 脉冲动画 + 悬停放大
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      m.facing = m.dir.dot(camDir);
      var fade = THREE.MathUtils.clamp((m.facing - 0.06) / 0.22, 0, 1);
      m.group.visible = fade > 0.02;
      if (!m.group.visible) continue;

      var pulse = (t * 0.85 + m.index * 0.37) % 1;
      m.ring.scale.setScalar(1 + pulse * 1.15);
      m.ringMat.opacity = (1 - pulse) * 0.55 * fade;
      m.dotMat.opacity = fade;
      m.spriteMat.opacity = fade * (0.5 + 0.22 * Math.sin(t * 2.2 + m.index));

      var targetScale = (hovered === m || pinned === m) ? 1.65 : 1;
      m.hoverScale += (targetScale - m.hoverScale) * 0.18;
      m.dot.scale.setScalar(m.hoverScale);
    }

    // 大洋标签：背面淡出
    for (i = 0; i < oceanMarkers.length; i++) {
      var om = oceanMarkers[i];
      var of = THREE.MathUtils.clamp((om.dir.dot(camDir) - 0.02) / 0.2, 0, 1);
      om.sprite.material.opacity = 0.85 * of;
      om.sprite.visible = of > 0.03;
    }

    // 悬停检测（飞行中不检测）：地标 > 大洋 > 国家名标签
    if (!flight && pointerNdc.x > -5) {
      var hm = pickMarker();
      setHovered(hm);
      hoveredOcean = hm ? null : pickOcean();
      container.classList.toggle('pointing', !!(hm || hoveredOcean));
      if (!hm && !hoveredOcean && geoReady && now - lastCountryPickAt > 120) {
        lastCountryPickAt = now;
        updateCountryLabel(pickCountry());
      } else if (hm || hoveredOcean) {
        updateCountryLabel(null);
      }
    } else {
      updateCountryLabel(null);
    }

    // 卡片显示逻辑
    if (pinned) {
      setCardContent(pinned.loc);
      if (pinned.facing > 0.05) {
        markerScreen.copy(pinned.group.position).project(camera);
        var sx = (markerScreen.x + 1) / 2 * window.innerWidth;
        var sy = (-markerScreen.y + 1) / 2 * window.innerHeight;
        showCardAt(sx, sy, true);
      } else {
        hideCard(); // 转到背面时暂时隐藏，转回来自动恢复
      }
    } else if (hovered) {
      setCardContent(hovered.loc);
      showCardAt(mouse.x, mouse.y, false);
    } else {
      hideCard();
    }

    renderer.render(scene, camera);
  }
  animate();

  // ---------- 自适应 ----------
  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- 调试 / 测试接口 ----------
  window.EarthApp = {
    flyTo: function (id) {
      var m = markerById(id);
      if (m) flyTo(m.loc.lat, m.loc.lon);
    },
    pin: function (id) { selectLocation(id, true); },
    close: closeCard,
    screenPos: function (id) {
      var m = markerById(id);
      if (!m) return null;
      var v = m.group.position.clone().project(camera);
      return {
        x: (v.x + 1) / 2 * window.innerWidth,
        y: (-v.y + 1) / 2 * window.innerHeight,
        facing: m.facing
      };
    },
    state: function () {
      return {
        hovered: hovered ? hovered.loc.id : null,
        pinned: pinned ? pinned.loc.id : null,
        flying: !!flight,
        markers: markers.length,
        geoReady: geoReady,
        countries: geoFeatures.length,
        geoPop: currentGeo ? currentGeo.en : null
      };
    },
    speak: speak,
    voices: function () {
      if (!speechOK) return [];
      return window.speechSynthesis.getVoices().map(function (v) {
        var tag = '';
        if (voicePick.en === v) tag = '  <- 当前EN';
        if (voicePick.zh === v) tag = '  <- 当前ZH';
        return v.name + ' (' + v.lang + ')' + tag;
      });
    },
    setVoice: function (key, name) {
      if (!speechOK || (key !== 'en' && key !== 'zh')) return false;
      var vs = window.speechSynthesis.getVoices();
      for (var i = 0; i < vs.length; i++) {
        if (vs[i].name.indexOf(name) !== -1) {
          voicePick[key] = vs[i];
          speak(key === 'zh' ? '你好，这是新的中文声音' : 'Hello, this is the new English voice', key === 'zh' ? 'zh-CN' : 'en-US');
          return vs[i].name;
        }
      }
      return false;
    },
    countryAt: function (lon, lat) {
      var c = countryAt(lon, lat);
      return c ? { zh: c.zh, en: c.name } : null;
    },
    openCountry: function (enName) {
      for (var i = 0; i < geoFeatures.length; i++) {
        if (geoFeatures[i].name === enName) {
          showGeoPop({
            kind: 'country',
            zh: geoFeatures[i].zh || enName,
            en: enName,
            feature: geoFeatures[i]
          }, window.innerWidth / 2, window.innerHeight / 2);
          return true;
        }
      }
      return false;
    },
    openOcean: function (id) {
      for (var i = 0; i < oceanMarkers.length; i++) {
        if (oceanMarkers[i].data.id === id) {
          var o = oceanMarkers[i].data;
          showGeoPop({ kind: 'ocean', zh: o.zh, en: o.en },
            window.innerWidth / 2, window.innerHeight / 2);
          return true;
        }
      }
      return false;
    }
  };
})();
