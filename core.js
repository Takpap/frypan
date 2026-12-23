import * as THREE from 'three';

export const HUD_W = 720;
export const HUD_H = 1560;

// ---------- 常量（1:1 保留原版物理与视觉参数） ----------
const GRID = 256;
const SPAN = 1.05;
const DROPS = 1;
const POUR_GAP = 0.09;
const POUR_SETTLE = 1;
const WET_R = 0.18;
const POOL_R = 0.33;
const POOL_EDGE = 0.35;
const POOL_SOFT = 0.12;
const POOL_RES = 192;
const GRAVITY = 8;
const DAMP = 2.6;
const BOUNCE = 0.05;
const WALL_GAP = 1.2;
const REPEL_D = 0.1;
const REPEL_K = 28;
const COHERE_D = 0.19;
const COHERE_K = 3;
const STEP = 1 / 120;
const TILT_FOLLOW = 14;
const TILT_ANGLE = 0.32;
const FX_SWIRL = 0.9;
const FX_SWIRL_TILT = 0.4;
const FX_SHINE = 0.45;
const FX_SHINE_W = 6;
const FX_OUT = 0.3;
const FX_IN = 0.4;
const FX_SLIDE = 3.5;
const FX_BLEND = 0.35;
const HINT_FROM = 0.99;
const HINT_DELAY = 2;
const HINT_R = 0.07;
const HINT_ALPHA = 0.75;
const HINT_RES = 128;
const RESULT_DELAY = 0.3;
const DRY_BRIGHT = 1.15;
const FILM_TINT_THIN = 0.24;
const FILM_TINT_THICK = 0.44;
const WET_DARK = 0.28;
const THICK_ADD = 0.004;
const THICK_BUMP = 0.006;
const SHEEN_ELEV = 0.9;
const SHEEN_AZIM = -0.25;
const SHEEN_POW = 80;
const SHEEN_STR = 0.045;
const GLINT_POW = 500;
const GLINT_STR = 0.55;
const FILM_RES = 512;
const FILM_SOFT = 0.3;
const POOL_ALPHA = 0.6;
const POOL_THICK = 0.8;
const POOL_BUMP = 0.05;
const BUTTER_W = 0.3;
const BUTTER_D = 0.21;
const BUTTER_H = 0.12;
const BUTTER_ROUND = 0.03;
const BUTTER_FLAT = 0.4;
const THIN_FROM = 0.05;
const THIN_COLOR = 0.93;
const THIN_BUMP = 0.95;
const THIN_SIZE = 0.14;
const ROUGH_DRY = 0.75;
const ROUGH_FILM = 0.26;
const ROUGH_FILM_THICK = 0.16;
const ROUGH_POOL = 0.12;
const FLARE = 0.1;
const WALL_H = 0.09;
const LIP = 0.035;
const LIP_UP = 0.015;
const BASE_K = 0.07;
const BASE_H = 0.05;
const SURF_ENV = 0.22;
const TILE_IN = 0.55;
const TILE_OUT = 0.9;
const TILE_HANDLE = 0.25;
const OUT_BRIGHT = 1.5;
const SEG_LEN = 0.03;
const HANDLE_L = 1.0;
const HANDLE_R0 = 0.05;
const HANDLE_R1 = 0.068;
const HANDLE_FLAT = 0.62;
const HANDLE_RISE = 0.2;
const COUNTER_Y = -0.74;
const WALL_Z = -3.2;
const ROOM_W = 12;
const COUNTER_D = 8.5;
const ROOM_WALL_H = 5;
const TILE_WALL = 1.4;
const TILE_WOOD = 1.8;
const COOKTOP_W = 3.0;
const COOKTOP_D = 2.6;
const COOKTOP_T = 0.04;
const GRATE_Y = -0.45;
const GRATE_R = 0.78;
const GRATE_ARMS = 5;
const BURNER_R = 0.28;
const GLASS_ENV = 0.9;
const SHADOW_SIZE = 1024;
const CAM_FOV = 40;
const CAM_ELEV = 0.88;
const VIEW_W = 2.5;
const VIEW_H = 3.6;
const LOOK_Z = 0.25;
const LOOK_UP = 0.05;

export const COL = {
  bg: '#ece7df',
  fg: '#2b2520',
  sub: '#6f665c',
  panel: '#f7f3ed',
  accent: '#b5761a',
  accentFg: '#ffffff',
  outTint: '#d0d2d8',
  inTint: '#ffffff',
  handleTint: '#ffffff',
  metal: '#b9bcc2',
  woodTint: '#a89a8c',
  cooktop: '#101012',
  iron: '#4a4a4e',
  oil: '#8f6624',
  pool: '#8c5d14',
  butter: '#c9a646',
  hint: '#ff3d6e',
};

export const PAN_NAMES = ['圆形锅', '方形锅', '心形锅'];

function circlePts() {
  const a = [];
  for (let k = 0; k < 96; k++) {
    const t = k / 96 * Math.PI * 2;
    a.push([0.95 * Math.cos(t), 0.95 * Math.sin(t)]);
  }
  return a;
}

function roundRectPts(x, y, w, h, r) {
  const a = [];
  const corners = [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ];
  for (const [ccx, ccy, s] of corners) {
    for (let k = 0; k <= 8; k++) {
      const t = (s + k / 8 * 90) * Math.PI / 180;
      a.push([ccx + r * Math.cos(t), ccy + r * Math.sin(t)]);
    }
  }
  return a;
}

const HEART_S = 0.95 / 16;
function heartPts() {
  const a = [];
  for (let k = 0; k < 200; k++) {
    const t = k / 200 * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    a.push([x * HEART_S, (y - 2.5) * HEART_S]);
  }
  return a;
}

function densify(pts) {
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / SEG_LEN));
    for (let k = 0; k < n; k++) {
      out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    }
  });
  return out;
}

function loft(pts, rings, tile) {
  const n = pts.length, m = n + 1, pos = [], uv = [], idx = [];
  let vlen = 0;
  rings.forEach(([k, h], r) => {
    if (r) vlen += Math.hypot(k - rings[r - 1][0], h - rings[r - 1][1]);
    let ulen = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y] = pts[i % n];
      if (i) ulen += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) * k;
      pos.push(x * k, h, y * k);
      uv.push(ulen / tile, vlen / tile);
    }
  });
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const a = r * m + i, b = a + 1, c = a + m, d = b + m;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  for (let r = 0; r < rings.length; r++) {
    const a = r * m, b = r * m + n;
    const v = new THREE.Vector3().fromBufferAttribute(nr, a)
      .add(new THREE.Vector3().fromBufferAttribute(nr, b)).normalize();
    nr.setXYZ(a, v.x, v.y, v.z);
    nr.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

function closestOnEdge(x, y, pts) {
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [ax, ay] = pts[i], [qx, qy] = pts[(i + 1) % n];
    const dx = qx - ax, dy = qy - ay, l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t, py = ay + dy * t, d2 = (px - x) ** 2 + (py - y) ** 2;
    if (d2 < best) { best = d2; bx = px; by = py; }
  }
  return { x: bx, y: by };
}

function insidePoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function createCore(canvas, audio) {
  const PANS = [
    { pts: circlePts(), handleY: 0.95 },
    { pts: roundRectPts(-0.7, -0.95, 1.4, 1.9, 0.1), handleY: 0.95 },
    { pts: heartPts(), handleY: 14.5 * HEART_S },
  ];

  const CELL = 2 * SPAN / GRID;
  for (const pan of PANS) {
    pan.inside = new Uint8Array(GRID * GRID);
    let n = 0;
    for (let j = 0; j < GRID; j++) {
      const y = -SPAN + (j + 0.5) * CELL;
      for (let i = 0; i < GRID; i++) {
        const x = -SPAN + (i + 0.5) * CELL;
        if (insidePoly(x, y, pan.pts)) {
          pan.inside[j * GRID + i] = 1;
          n++;
        }
      }
    }
    pan.insideCount = n;
  }

  // ---------- 3D Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(COL.bg);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.1, 50);

  // r160 physically-based light intensities calibrated for rich PBR contrast
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 1.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.position.set(-1.5, 4, 2);
  scene.add(sun);

  // Environment reflection
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x5a5650);
    const panel = (w, h, c, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      env.add(m);
    };
    panel(4, 3, 0xffffff, -0.5, 5, 0.5, Math.PI / 2, 0);
    panel(3, 4, 0xb8b0a4, -5, 1.5, 0, 0, Math.PI / 2);
    panel(3, 4, 0x8c857a, 5, 1.5, 0, 0, Math.PI / 2);
    panel(5, 3, 0xd8d0c4, 0, 1.5, 5, 0, 0);
    panel(7, 4.5, 0xffffff, 0, 5, -4.5, 0, 0);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    pm.dispose();
  }

  // ---------- Offscreen 2D HUD Overlay (OrthographicCamera) ----------
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = HUD_W;
  hudCanvas.height = HUD_H;
  const hudCtx = hudCanvas.getContext('2d');
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;
  hudTex.minFilter = THREE.LinearFilter;
  hudTex.magFilter = THREE.LinearFilter;
  hudTex.generateMipmaps = false;

  const hudScene = new THREE.Scene();
  const hudCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  hudCamera.position.z = 1;
  const hudMat = new THREE.MeshBasicMaterial({
    map: hudTex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  hudMat.name = 'hud_overlay_mat';
  const hudMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), hudMat);
  hudScene.add(hudMesh);

  // ---------- Film / Pool / Hint CanvasTextures ----------
  const filmCv = document.createElement('canvas');
  filmCv.width = filmCv.height = FILM_RES;
  const filmCtx = filmCv.getContext('2d');
  const filmImg = filmCtx.createImageData(FILM_RES, FILM_RES);
  for (let k = 0; k < FILM_RES * FILM_RES * 4; k++) filmImg.data[k] = 255;
  for (let k = 3; k < FILM_RES * FILM_RES * 4; k += 4) filmImg.data[k] = 0;

  let dirtyI0 = 0, dirtyI1 = GRID - 1, dirtyJ0 = 0, dirtyJ1 = GRID - 1;
  const markAll = () => { dirtyI0 = 0; dirtyI1 = GRID - 1; dirtyJ0 = 0; dirtyJ1 = GRID - 1; };
  const markCell = (i, j) => {
    if (dirtyI0 > dirtyI1) { dirtyI0 = dirtyI1 = i; dirtyJ0 = dirtyJ1 = j; return; }
    if (i < dirtyI0) dirtyI0 = i;
    if (i > dirtyI1) dirtyI1 = i;
    if (j < dirtyJ0) dirtyJ0 = j;
    if (j > dirtyJ1) dirtyJ1 = j;
  };

  const poolCv = document.createElement('canvas');
  poolCv.width = poolCv.height = POOL_RES;
  const poolCtx = poolCv.getContext('2d');
  const poolImg = poolCtx.createImageData(POOL_RES, POOL_RES);
  const poolField = new Float32Array(POOL_RES * POOL_RES);

  const filmTex = new THREE.CanvasTexture(filmCv);
  const poolTex = new THREE.CanvasTexture(poolCv);

  const hintCv = document.createElement('canvas');
  hintCv.width = hintCv.height = HINT_RES;
  const hintCtx = hintCv.getContext('2d');
  const hintImg = hintCtx.createImageData(HINT_RES, HINT_RES);
  const hintField = new Float32Array(HINT_RES * HINT_RES);
  const hintTex = new THREE.CanvasTexture(hintCv);

  let hintBuiltAt = -1;
  let hintSince = 0;

  for (const t of [filmTex, poolTex]) {
    t.repeat.set(1 / (2 * SPAN), 1 / (2 * SPAN));
    t.offset.set(0.5, 0.5);
    t.anisotropy = 4;
  }

  const f3 = v => v.toFixed(3);
  const texLoader = new THREE.TextureLoader();
  function loadTiled(src, rep = 1) {
    const t = texLoader.load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep);
    t.anisotropy = 4;
    return t;
  }

  const texDry = loadTiled('./assets/tex_inner.jpg');
  const matSurf = new THREE.MeshStandardMaterial({
    map: filmTex,
    roughness: 1,
    metalness: 0.15,
    envMapIntensity: SURF_ENV,
  });
  matSurf.name = 'pan_surface_mat';

  const shineU = { pos: { value: -1 }, str: { value: 0 } };
  const poolAmtU = { value: 1 };
  matSurf.onBeforeCompile = sh => {
    sh.uniforms.poolMap = { value: poolTex };
    sh.uniforms.shinePos = shineU.pos;
    sh.uniforms.shineStr = shineU.str;
    sh.uniforms.poolAmt = poolAmtU;
    sh.uniforms.hintMap = { value: hintTex };
    sh.uniforms.hintCol = { value: new THREE.Color(COL.hint) };
    sh.uniforms.dryMap = { value: texDry };
    sh.uniforms.oilCol = { value: new THREE.Color(COL.oil) };
    sh.uniforms.poolCol = { value: new THREE.Color(COL.pool) };
    sh.fragmentShader =
      'uniform sampler2D poolMap;\nuniform sampler2D dryMap;\nuniform float shinePos;\nuniform float shineStr;\nuniform float poolAmt;\nuniform sampler2D hintMap;\nuniform vec3 hintCol;\nuniform vec3 oilCol;\nuniform vec3 poolCol;\n' +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `vec4 filmS = texture2D(map, vMapUv);
          float filmA = filmS.a;
          float filmT = filmS.r;
          float poolA = texture2D(poolMap, vMapUv).a;
          vec3 dryCol = texture2D(dryMap, vMapUv * ${f3(2 * SPAN / TILE_IN)}).rgb;
          vec3 dryLit = dryCol * ${f3(DRY_BRIGHT)};
          vec3 wetCol = mix(dryCol * ${f3(WET_DARK)}, oilCol, mix(${f3(FILM_TINT_THIN)}, ${f3(FILM_TINT_THICK)}, filmT));
          vec3 baseCol = mix(dryLit, wetCol, filmA);
          float thick = texture2D(poolMap, vMapUv).r;
          diffuseColor.rgb = mix(baseCol, mix(baseCol, poolCol, ${f3(POOL_ALPHA)} * (0.4 + 0.6 * thick) * (1.0 - ${f3(THIN_COLOR)} * (1.0 - poolAmt))), poolA);`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            float oilH = thick * ${f3(POOL_BUMP)} * (1.0 - ${f3(THIN_BUMP)} * (1.0 - poolAmt)) + filmT * ${f3(THICK_BUMP)};
            vec3 oilSx = dFdx(-vViewPosition);
            vec3 oilSy = dFdy(-vViewPosition);
            vec3 oilR1 = cross(oilSy, normal);
            vec3 oilR2 = cross(normal, oilSx);
            float oilDet = dot(oilSx, oilR1);
            vec3 oilGrad = sign(oilDet) * (dFdx(oilH) * oilR1 + dFdy(oilH) * oilR2);
            normal = normalize(abs(oilDet) * normal - oilGrad);
          }`
        )
        .replace(
          '#include <tonemapping_fragment>',
          `{
            vec3 oilV = normalize(vViewPosition);
            vec3 oilRef = reflect(-oilV, normal);
            vec3 oilLamp = normalize((viewMatrix * vec4(${f3(Math.cos(SHEEN_ELEV) * Math.sin(SHEEN_AZIM))}, ${f3(Math.sin(SHEEN_ELEV))}, ${f3(-Math.cos(SHEEN_ELEV) * Math.cos(SHEEN_AZIM))}, 0.0)).xyz);
            float oilDot = max(dot(oilRef, oilLamp), 0.0);
            float oilWet = max(filmA * (0.55 + 0.45 * filmT), poolA);
            gl_FragColor.rgb += vec3(${f3(SHEEN_STR)} * pow(oilDot, ${f3(SHEEN_POW)}) + ${f3(GLINT_STR)} * pow(oilDot, ${f3(GLINT_POW)})) * oilWet;
            float oilBand = exp(-pow((vMapUv.x - vMapUv.y + 1.0 - shinePos) * ${f3(FX_SHINE_W)}, 2.0));
            gl_FragColor.rgb += vec3(shineStr * oilBand) * oilWet;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, hintCol, texture2D(hintMap, vMapUv).a * ${f3(HINT_ALPHA)});
          }
          #include <tonemapping_fragment>`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = mix(mix(${f3(ROUGH_DRY)}, mix(${f3(ROUGH_FILM)}, ${f3(ROUGH_FILM_THICK)}, filmT), filmA), ${f3(ROUGH_POOL)}, poolA);`
        );
  };

  const texInner = loadTiled('./assets/tex_inner.jpg');
  const texOuter = loadTiled('./assets/tex_outer.jpg');
  const texHandle = loadTiled('./assets/tex_handle.jpg');
  const matInner = new THREE.MeshStandardMaterial({ map: texInner, color: COL.inTint, roughness: ROUGH_DRY, metalness: 0.15, side: THREE.DoubleSide });
  const matOuter = new THREE.MeshStandardMaterial({ map: texOuter, color: new THREE.Color(COL.outTint).multiplyScalar(OUT_BRIGHT), roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide });
  const matUnder = new THREE.MeshStandardMaterial({ map: loadTiled('./assets/tex_outer.jpg', 1 / TILE_OUT), color: matOuter.color, roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide });
  texHandle.repeat.set(2 * Math.PI * HANDLE_R1 / TILE_HANDLE, HANDLE_L / TILE_HANDLE);
  const matHandle = new THREE.MeshStandardMaterial({ map: texHandle, color: COL.handleTint, roughness: 0.5, metalness: 0.05 });
  const matMetal = new THREE.MeshStandardMaterial({ map: loadTiled('./assets/tex_outer.jpg', 2), color: COL.metal, roughness: 0.3, metalness: 1 });

  const toShape = (pts, s = 1) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, -y * s)));
  const layFlat = geo => { geo.rotateX(-Math.PI / 2); return geo; };

  const panRoot = new THREE.Group();
  scene.add(panRoot);
  for (const pan of PANS) {
    const g = new THREE.Group();
    const pts = densify(pan.pts);
    const top = 1 + FLARE, lip = top + LIP;
    g.add(new THREE.Mesh(layFlat(new THREE.ShapeGeometry(toShape(pts))), matSurf));
    g.add(new THREE.Mesh(loft(pts, [[1, 0], [1 + FLARE * 0.08, WALL_H * 0.1], [1 + FLARE * 0.5, WALL_H * 0.5], [top, WALL_H]], TILE_IN), matInner));
    g.add(new THREE.Mesh(loft(pts, [
      [top, WALL_H], [top + LIP * 0.5, WALL_H + LIP_UP], [lip, WALL_H], [top + LIP * 0.6, WALL_H - 0.03],
      [1 + BASE_K + 0.02, 0], [1 + BASE_K, -BASE_H * 0.7], [1 + BASE_K - 0.03, -BASE_H],
    ], TILE_OUT), matOuter));
    const under = new THREE.Mesh(layFlat(new THREE.ShapeGeometry(toShape(pts, 1 + BASE_K - 0.03))), matUnder);
    under.position.y = -BASE_H;
    under.rotation.x = Math.PI;
    under.rotation.y = Math.PI;
    g.add(under);

    const z0 = pan.handleY * (1 + FLARE * 0.6 + BASE_K * 0.4);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.16), matMetal);
    bracket.position.set(0, WALL_H * 0.55, z0 + 0.04);
    g.add(bracket);
    const arm = new THREE.Group();
    arm.position.set(0, WALL_H * 0.55, z0 + 0.1);
    arm.rotation.x = -HANDLE_RISE;
    const shaft = new THREE.CylinderGeometry(HANDLE_R1, HANDLE_R0, HANDLE_L, 28, 1, false);
    shaft.rotateX(Math.PI / 2);
    shaft.translate(0, 0, HANDLE_L / 2);
    shaft.scale(1, HANDLE_FLAT, 1);
    arm.add(new THREE.Mesh(shaft, matHandle));
    const tip = new THREE.SphereGeometry(HANDLE_R1, 28, 14);
    tip.scale(1, HANDLE_FLAT, 1);
    tip.translate(0, 0, HANDLE_L);
    arm.add(new THREE.Mesh(tip, matHandle));
    const collar = new THREE.CylinderGeometry(HANDLE_R0 * 1.15, HANDLE_R0 * 1.15, 0.08, 28);
    collar.rotateX(Math.PI / 2);
    collar.translate(0, 0, 0.02);
    collar.scale(1, HANDLE_FLAT, 1);
    arm.add(new THREE.Mesh(collar, matMetal));
    g.add(arm);

    g.visible = false;
    panRoot.add(g);
    pan.group = g;
  }

  // Kitchen scene
  {
    const kitchen = new THREE.Group();
    scene.add(kitchen);
    const texWood = loadTiled('./assets/tex_counter.jpg');
    texWood.repeat.set(ROOM_W / TILE_WOOD, COUNTER_D / TILE_WOOD);
    const counter = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W, COUNTER_D),
      new THREE.MeshStandardMaterial({ map: texWood, color: COL.woodTint, roughness: 0.55, metalness: 0 })
    );
    counter.rotation.x = -Math.PI / 2;
    counter.position.set(0, COUNTER_Y, WALL_Z + COUNTER_D / 2);
    counter.receiveShadow = true;
    kitchen.add(counter);

    const texWall = loadTiled('./assets/tex_wall.jpg');
    texWall.repeat.set(ROOM_W / TILE_WALL, ROOM_WALL_H / TILE_WALL);
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_W, ROOM_WALL_H),
      new THREE.MeshStandardMaterial({ map: texWall, roughness: 0.25, metalness: 0 })
    );
    wall.position.set(0, COUNTER_Y + ROOM_WALL_H / 2, WALL_Z);
    wall.receiveShadow = true;
    kitchen.add(wall);

    const cooktop = new THREE.Mesh(
      new THREE.BoxGeometry(COOKTOP_W, COOKTOP_T, COOKTOP_D),
      new THREE.MeshStandardMaterial({ color: COL.cooktop, roughness: 0.04, metalness: 0.2, envMapIntensity: GLASS_ENV })
    );
    cooktop.position.set(0, COUNTER_Y + COOKTOP_T / 2, 0.1);
    cooktop.receiveShadow = true;
    kitchen.add(cooktop);

    const iron = new THREE.MeshStandardMaterial({ color: COL.iron, roughness: 0.85, metalness: 0.3 });
    const topY = COUNTER_Y + COOKTOP_T;
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(BURNER_R, BURNER_R * 1.15, 0.1, 40), iron);
    burner.position.y = topY + 0.05;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(BURNER_R * 0.7, BURNER_R * 0.75, 0.05, 40), iron);
    cap.position.y = topY + 0.125;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(GRATE_R, 0.035, 10, 64), iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = topY + 0.04;
    kitchen.add(burner, cap, ring);
    for (let k = 0; k < GRATE_ARMS; k++) {
      const a = k / GRATE_ARMS * Math.PI * 2 + Math.PI / 2;
      const arm = new THREE.Group();
      arm.rotation.y = -a;
      const len = GRATE_R - BURNER_R * 1.3;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), iron);
      bar.position.set(BURNER_R * 1.3 + len / 2, GRATE_Y - 0.025, 0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, GRATE_Y - topY, 0.06), iron);
      post.position.set(GRATE_R, (GRATE_Y + topY) / 2, 0);
      arm.add(bar, post);
      kitchen.add(arm);
    }
    kitchen.traverse(o => { if (o.isMesh && o !== counter && o !== wall) { o.castShadow = true; o.receiveShadow = true; } });
  }

  // Butter block
  const butter = (() => {
    const w = BUTTER_W - BUTTER_ROUND * 2, d = BUTTER_D - BUTTER_ROUND * 2, r = BUTTER_ROUND;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, -d / 2 - r);
    sh.lineTo(w / 2, -d / 2 - r); sh.absarc(w / 2, -d / 2, r, -Math.PI / 2, 0, false);
    sh.lineTo(w / 2 + r, d / 2); sh.absarc(w / 2, d / 2, r, 0, Math.PI / 2, false);
    sh.lineTo(-w / 2, d / 2 + r); sh.absarc(-w / 2, d / 2, r, Math.PI / 2, Math.PI, false);
    sh.lineTo(-w / 2 - r, -d / 2); sh.absarc(-w / 2, -d / 2, r, Math.PI, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: BUTTER_H - BUTTER_ROUND * 2,
      bevelEnabled: true,
      bevelThickness: BUTTER_ROUND,
      bevelSize: BUTTER_ROUND * 0.6,
      bevelSegments: 4,
      curveSegments: 6,
    });
    g.translate(0, 0, BUTTER_ROUND);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL.butter, roughness: 0.55, metalness: 0 }));
    panRoot.add(m);
    return m;
  })();
  panRoot.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------- Game State ----------
  let state = 'ready';
  let panIdx = 0;
  let covered = new Uint8Array(GRID * GRID);
  let filmThick = new Float32Array(GRID * GRID);
  let painted = 0;
  let drops = [];
  let elapsed = 0;
  let runStart = 0;
  let fxT = 0;
  let fxSwitched = false;
  let fxFromX = 0, fxFromY = 0;
  let tiltX = 0, tiltY = 0;
  let acc = 0;
  let bestTime = Infinity;
  let isNewRecord = false;
  let showResultCard = false;

  // Load best record from dy cloud archive
  async function loadBest() {
    try {
      if (window.dy && typeof window.dy.loadArchive === 'function') {
        const data = await window.dy.loadArchive();
        if (data && typeof data.bestTime === 'number' && data.bestTime > 0 && Number.isFinite(data.bestTime)) {
          bestTime = data.bestTime;
        }
      }
    } catch (_) {}
  }

  function saveBest(t) {
    if (t < bestTime) {
      bestTime = t;
      isNewRecord = true;
      try {
        if (window.dy && typeof window.dy.saveArchive === 'function') {
          window.dy.saveArchive({ bestTime });
        }
      } catch (_) {}
    } else {
      isNewRecord = false;
    }
  }

  loadBest();

  const pan = () => PANS[panIdx];
  const nowTime = () => elapsed + (state === 'playing' ? (performance.now() - runStart) / 1000 : 0);

  function insideAt(x, y) {
    const i = Math.floor((x + SPAN) / CELL), j = Math.floor((y + SPAN) / CELL);
    if (i < 0 || j < 0 || i >= GRID || j >= GRID) return false;
    return pan().inside[j * GRID + i] === 1;
  }

  function stepDrops(dt) {
    const n = drops.length;
    for (let a = 0; a < n; a++) {
      const p = drops[a];
      for (let b = a + 1; b < n; b++) {
        const q = drops[b];
        const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 >= COHERE_D * COHERE_D || d2 < 1e-10) continue;
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d;
        const f = d < REPEL_D ? -REPEL_K * (1 - d / REPEL_D) : COHERE_K * (d - REPEL_D) / (COHERE_D - REPEL_D);
        p.vx += ux * f * dt; p.vy += uy * f * dt;
        q.vx -= ux * f * dt; q.vy -= uy * f * dt;
      }
    }
    const damp = Math.exp(-DAMP * dt);
    for (const p of drops) {
      p.vx = (p.vx + tiltX * GRAVITY * dt) * damp;
      p.vy = (p.vy + tiltY * GRAVITY * dt) * damp;
      let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if (!insideAt(nx, ny)) {
        const pts = pan().pts, c = closestOnEdge(nx, ny, pts);
        let ux = c.x - nx, uy = c.y - ny;
        if (insidePoly(nx, ny, pts)) { ux = -ux; uy = -uy; }
        const ul = Math.hypot(ux, uy);
        if (ul > 1e-9) { ux /= ul; uy /= ul; }
        else { const l = Math.hypot(nx, ny) || 1; ux = -nx / l; uy = -ny / l; }
        nx = c.x + ux * CELL * WALL_GAP;
        ny = c.y + uy * CELL * WALL_GAP;
        const vn = p.vx * ux + p.vy * uy;
        if (vn < 0) {
          p.vx -= (1 + BOUNCE) * vn * ux; p.vy -= (1 + BOUNCE) * vn * uy;
          if (audio && state === 'playing' && vn < -0.8) audio.bump(Math.min(1, -vn / 3));
        }
        if (!insideAt(nx, ny)) { nx = p.x; ny = p.y; }
      }
      p.x = nx; p.y = ny;
    }
  }

  function wet(ax, ay, bx, by) {
    const reach = WET_R + CELL * Math.SQRT1_2;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach + SPAN) / CELL));
    const i1 = Math.min(GRID - 1, Math.floor((Math.max(ax, bx) + reach + SPAN) / CELL));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach + SPAN) / CELL));
    const j1 = Math.min(GRID - 1, Math.floor((Math.max(ay, by) + reach + SPAN) / CELL));
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const ins = pan().inside, r2 = reach * reach;
    for (let j = j0; j <= j1; j++) {
      const y = -SPAN + (j + 0.5) * CELL;
      for (let i = i0; i <= i1; i++) {
        const k = j * GRID + i;
        if (covered[k] && filmThick[k] >= 1) continue;
        const x = -SPAN + (i + 0.5) * CELL;
        let t = len2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + dx * t - x, ey = ay + dy * t - y, e2 = ex * ex + ey * ey;
        if (e2 > r2) continue;
        if (!covered[k]) {
          covered[k] = 1;
          if (ins[k]) painted++;
        }
        filmThick[k] = Math.min(1, filmThick[k] + THICK_ADD * (1 - e2 / r2));
        markCell(i, j);
      }
    }
  }

  function pour() {
    const pts = [];
    for (let j = -8; j <= 8; j++) {
      for (let i = -8; i <= 8; i++) {
        const x = (i + (j & 1) * 0.5) * POUR_GAP, y = j * POUR_GAP * Math.sqrt(3) / 2;
        if (insideAt(x, y)) pts.push({ x, y, vx: 0, vy: 0 });
      }
    }
    pts.sort((a, b) => (a.x * a.x + a.y * a.y) - (b.x * b.x + b.y * b.y));
    drops = pts.slice(0, DROPS);
    const tx = tiltX, ty = tiltY;
    tiltX = tiltY = 0;
    for (let k = 0; k < POUR_SETTLE / STEP; k++) stepDrops(STEP);
    for (const d of drops) { d.vx = d.vy = 0; }
    tiltX = tx; tiltY = ty;
    for (const d of drops) wet(d.x, d.y, d.x, d.y);
  }

  function setPan(i) {
    panIdx = i;
    PANS.forEach((p, k) => { p.group.visible = k === i; });
    covered = new Uint8Array(GRID * GRID);
    filmThick = new Float32Array(GRID * GRID);
    painted = 0;
    hintSince = 0;
    markAll();
    pour();
  }

  function reset() {
    state = 'ready';
    elapsed = 0;
    tiltX = tiltY = 0;
    panRoot.position.x = 0;
    showResultCard = false;
    isNewRecord = false;
    setPan(0);
  }

  function startIfReady() {
    if (state !== 'ready') return;
    state = 'playing';
    runStart = performance.now();
  }

  function panDone() {
    elapsed += (performance.now() - runStart) / 1000;
    state = panIdx + 1 < PANS.length ? 'clear' : 'over';
    fxT = 0;
    fxSwitched = false;
    fxFromX = tiltX;
    fxFromY = tiltY;
    if (audio) {
      audio.setSizzle(false, 0);
      audio.playClear();
    }
  }

  function thinAmount() {
    const prog = Math.min(1, painted / pan().insideCount);
    const u = Math.max(0, (prog - THIN_FROM) / (1 - THIN_FROM));
    return u * u * (3 - 2 * u);
  }

  function updateFilm() {
    if (dirtyI0 > dirtyI1) return;
    const px = filmImg.data, sc = GRID / FILM_RES;
    const x0 = Math.max(0, Math.floor((dirtyI0 - 1) / sc)), x1 = Math.min(FILM_RES - 1, Math.ceil((dirtyI1 + 2) / sc));
    const y0 = Math.max(0, Math.floor((dirtyJ0 - 1) / sc)), y1 = Math.min(FILM_RES - 1, Math.ceil((dirtyJ1 + 2) / sc));
    for (let y = y0; y <= y1; y++) {
      const gy = (y + 0.5) * sc - 0.5, j0 = Math.max(0, Math.floor(gy)), j1 = Math.min(GRID - 1, j0 + 1), fy = Math.min(1, Math.max(0, gy - j0));
      for (let x = x0; x <= x1; x++) {
        const gx = (x + 0.5) * sc - 0.5, i0 = Math.max(0, Math.floor(gx)), i1 = Math.min(GRID - 1, i0 + 1), fx = Math.min(1, Math.max(0, gx - i0));
        const top = covered[j0 * GRID + i0] * (1 - fx) + covered[j0 * GRID + i1] * fx;
        const bot = covered[j1 * GRID + i0] * (1 - fx) + covered[j1 * GRID + i1] * fx;
        const a = (top * (1 - fy) + bot * fy - 0.5) / FILM_SOFT + 0.5;
        const o = (y * FILM_RES + x) * 4;
        px[o + 3] = a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255);
        const tt = filmThick[j0 * GRID + i0] * (1 - fx) * (1 - fy) + filmThick[j0 * GRID + i1] * fx * (1 - fy)
          + filmThick[j1 * GRID + i0] * (1 - fx) * fy + filmThick[j1 * GRID + i1] * fx * fy;
        px[o] = Math.round(tt * 255);
      }
    }
    filmCtx.putImageData(filmImg, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    dirtyI0 = 1; dirtyI1 = 0;
    filmTex.needsUpdate = true;
  }

  function drawPool() {
    poolField.fill(0);
    const thin = thinAmount(), r = POOL_R * (1 - THIN_SIZE * thin);
    const cell = 2 * SPAN / POOL_RES, rr = r * r, reach = Math.ceil(r / cell);
    for (const d of drops) {
      const ci = Math.floor((d.x + SPAN) / cell), cj = Math.floor((d.y + SPAN) / cell);
      for (let j = Math.max(0, cj - reach); j <= Math.min(POOL_RES - 1, cj + reach); j++) {
        const y = -SPAN + (j + 0.5) * cell - d.y;
        for (let i = Math.max(0, ci - reach); i <= Math.min(POOL_RES - 1, ci + reach); i++) {
          const x = -SPAN + (i + 0.5) * cell - d.x;
          const q = 1 - (x * x + y * y) / rr;
          if (q > 0) poolField[j * POOL_RES + i] += q * q * q;
        }
      }
    }
    const px = poolImg.data;
    for (let k = 0; k < poolField.length; k++) {
      const a = (poolField[k] - POOL_EDGE) / POOL_SOFT + 0.5;
      const o = k * 4;
      const th = (poolField[k] - POOL_EDGE * 0.5) / POOL_THICK;
      px[o] = th <= 0 ? 0 : th >= 1 ? 255 : Math.round(th * 255);
      px[o + 1] = px[o + 2] = 255;
      px[o + 3] = a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255);
    }
    poolCtx.putImageData(poolImg, 0, 0);
    poolTex.needsUpdate = true;
  }

  function updateHint() {
    const show = hintSince > 0 && performance.now() - hintSince >= HINT_DELAY * 1000 && painted < pan().insideCount;
    if (!show) {
      if (hintBuiltAt < 0) return;
      hintBuiltAt = -1;
      hintImg.data.fill(0);
    } else {
      if (hintBuiltAt === painted) return;
      hintBuiltAt = painted;
      hintField.fill(0);
      const hc = 2 * SPAN / HINT_RES, reach = Math.ceil(HINT_R / hc), ins = pan().inside;
      for (let k = 0; k < GRID * GRID; k++) {
        if (!ins[k] || covered[k]) continue;
        const x = -SPAN + (k % GRID + 0.5) * CELL, y = -SPAN + ((k / GRID | 0) + 0.5) * CELL;
        const ci = Math.floor((x + SPAN) / hc), cj = Math.floor((y + SPAN) / hc);
        for (let j = Math.max(0, cj - reach); j <= Math.min(HINT_RES - 1, cj + reach); j++) {
          for (let i = Math.max(0, ci - reach); i <= Math.min(HINT_RES - 1, ci + reach); i++) {
            const dx = -SPAN + (i + 0.5) * hc - x, dy = -SPAN + (j + 0.5) * hc - y;
            const v = 1 - Math.hypot(dx, dy) / HINT_R;
            if (v > hintField[j * HINT_RES + i]) hintField[j * HINT_RES + i] = v;
          }
        }
      }
      const px = hintImg.data;
      for (let k = 0; k < hintField.length; k++) {
        const o = k * 4;
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(Math.min(1, hintField[k] * 1.6) * 255);
      }
    }
    hintCtx.putImageData(hintImg, 0, 0);
    hintTex.needsUpdate = true;
  }

  const easeIn = u => u * u;
  const easeOut = u => 1 - (1 - u) * (1 - u);

  function updateFx(dt) {
    fxT += dt;
    if (fxT < FX_SWIRL) {
      const u = fxT / FX_SWIRL, a = FX_SWIRL_TILT * Math.sin(Math.PI * u);
      const th0 = Math.hypot(fxFromX, fxFromY) > 0.05 ? Math.atan2(fxFromY, fxFromX) : -Math.PI / 2;
      const th = th0 + Math.PI * 2 * u;
      const b = Math.min(1, u / FX_BLEND), keep = 1 - b * b * (3 - 2 * b);
      tiltX = a * Math.cos(th) + fxFromX * keep;
      tiltY = a * Math.sin(th) + fxFromY * keep;
      shineU.pos.value = -0.3 + 2.6 * u;
      shineU.str.value = FX_SHINE * Math.sin(Math.PI * u);
      return;
    }
    shineU.str.value = 0;
    if (state === 'over') {
      if (fxT >= FX_SWIRL + RESULT_DELAY && !fxSwitched) {
        fxSwitched = true;
        saveBest(elapsed);
        showResultCard = true;
      }
      return;
    }
    const t = fxT - FX_SWIRL;
    if (t < FX_OUT) {
      panRoot.position.x = -FX_SLIDE * easeIn(t / FX_OUT);
    } else if (t < FX_OUT + FX_IN) {
      if (!fxSwitched) { fxSwitched = true; setPan(panIdx + 1); }
      panRoot.position.x = FX_SLIDE * (1 - easeOut((t - FX_OUT) / FX_IN));
    } else {
      panRoot.position.x = 0;
      state = 'playing';
      runStart = performance.now();
    }
  }

  function resize() {
    const W = Math.max(1, window.innerWidth || 720);
    const H = Math.max(1, window.innerHeight || 1560);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.9));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const tv = Math.tan(CAM_FOV * Math.PI / 360);
    const dist = Math.max(VIEW_H / 2 / tv, VIEW_W / 2 / (tv * camera.aspect));
    const look = new THREE.Vector3(0, LOOK_UP, LOOK_Z);
    camera.position.set(0, look.y + Math.sin(CAM_ELEV) * dist, look.z + Math.cos(CAM_ELEV) * dist);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  function step(dt, gx, gy) {
    const f = 1 - Math.exp(-TILT_FOLLOW * dt);
    tiltX += (gx - tiltX) * f;
    tiltY += (gy - tiltY) * f;

    if (state === 'playing') {
      const before = drops.map(d => [d.x, d.y]);
      acc += dt;
      while (acc >= STEP) { stepDrops(STEP); acc -= STEP; }
      drops.forEach((d, i) => wet(before[i][0], before[i][1], d.x, d.y));
      if (audio && drops.length > 0) {
        const spd = Math.hypot(drops[0].vx, drops[0].vy);
        audio.setSizzle(true, Math.min(1, spd / 2.2));
      }
      if (!hintSince && painted / pan().insideCount >= HINT_FROM) hintSince = performance.now();
      if (painted >= pan().insideCount) panDone();
    } else if (state === 'clear' || state === 'over') {
      if (audio) audio.setSizzle(false, 0);
      updateFx(dt);
    } else if (audio) {
      audio.setSizzle(false, 0);
    }
  }

  function render(drawHudFn) {
    panRoot.rotation.set(tiltY * TILT_ANGLE, 0, -tiltX * TILT_ANGLE);
    let bx = 0, by = 0;
    for (const d of drops) { bx += d.x; by += d.y; }
    const prog = Math.min(1, painted / pan().insideCount);
    const left = Math.sqrt(Math.max(0, 1 - Math.max(0, (prog - THIN_FROM) / (1 - THIN_FROM))));
    butter.visible = left > 0.001;
    let px = bx / drops.length, py = by / drops.length;
    const pts = pan().pts, br = Math.hypot(BUTTER_W, BUTTER_D) / 2 * left;
    for (let it = 0; it < 3; it++) {
      const c = closestOnEdge(px, py, pts);
      let ux = px - c.x, uy = py - c.y, d = Math.hypot(ux, uy);
      if (!insidePoly(px, py, pts)) { ux = -ux; uy = -uy; d = -d; }
      if (d >= br) break;
      const l = Math.hypot(ux, uy);
      if (l < 1e-9) break;
      px = c.x + ux / l * br;
      py = c.y + uy / l * br;
    }
    butter.position.set(px, 0, py);
    butter.scale.set(left, left * (1 - BUTTER_FLAT * (1 - left)), left);

    poolAmtU.value = 1 - thinAmount();
    updateHint();
    updateFilm();
    drawPool();

    if (drawHudFn) {
      hudCtx.clearRect(0, 0, HUD_W, HUD_H);
      drawHudFn(hudCtx);
      hudTex.needsUpdate = true;
    }

    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCamera);
  }

  function getSnapshot() {
    return {
      state,
      panIdx,
      panCount: PANS.length,
      panName: PAN_NAMES[panIdx] || '',
      time: nowTime(),
      progress: Math.min(1, painted / pan().insideCount),
      bestTime,
      isNewRecord,
      showResultCard,
      elapsed,
    };
  }

  function dispose() {
    hudTex.dispose();
    filmTex.dispose();
    poolTex.dispose();
    hintTex.dispose();
    renderer.dispose();
  }

  resize();
  reset();

  return {
    canvas,
    renderer,
    resize,
    reset,
    startIfReady,
    step,
    render,
    getSnapshot,
    dispose,
  };
}
