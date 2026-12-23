/* Original game by x282665 — https://x282665.com/games/frypan-butter/ */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  // ---------- 常量 ----------
  const GRID = 256;          // 涂抹判定与锅壁判定的网格精细度（每边格数，越细油膜边缘越平滑）
  const SPAN = 1.05;         // 判定范围的一半宽度（煎锅单位坐标，所有形状均在 ±1 范围内）
  const DROPS = 1;           // 油滴数量（将 1 颗油滴放大，作为一整团油洼移动）
  const POUR_GAP = 0.09;     // 初始倒油时的油滴间距（单位坐标，略小于排斥距离，使其聚成一团）
  const POUR_SETTLE = 1;     // 倒油后让形状稳定下来的时间（秒，不显示在画面中）
  const WET_R = 0.18;        // 单颗油滴可涂抹的范围半径（单位坐标，与原先 11 颗油滴组成的油洼大致相同）
  const POOL_R = 0.33;       // 绘制油洼时单颗油滴向周围扩散的半径（单位坐标，可见油洼约为其一半大小）
  const POOL_EDGE = 0.35;    // 形成油洼轮廓的浓度阈值（0~1，越小油洼越胖）
  const POOL_SOFT = 0.12;    // 油洼轮廓的羽化宽度（浓度差）
  const POOL_RES = 192;      // 计算油洼的网格每边格数
  const GRAVITY = 8;         // 最大倾斜时油受到的加速度（单位坐标/秒²）
  const DAMP = 2.6;          // 油的黏度（每秒速度衰减比例，越大流动越慢）
  const BOUNCE = 0.05;       // 撞到锅边时的反弹系数（0~1，油几乎不反弹）
  const WALL_GAP = 1.2;      // 撞到锅边的油滴向内拉回的格数（防止超出判定网格）
  const REPEL_D = 0.1;       // 油滴间距小于此值时互相排斥（单位坐标）
  const REPEL_K = 28;        // 排斥力强度
  const COHERE_D = 0.19;     // 油滴在此距离内互相吸引（单位坐标，保持油的凝聚）
  const COHERE_K = 3;        // 吸引力强度
  const STEP = 1 / 120;      // 计算油滴运动的时间步长（秒）
  const DRAG_FULL = 90;      // 拖动此距离（px）时达到最大倾斜
  const GYRO_FULL = 25;      // 体感操作：相对开启时的握持姿势倾斜此角度（度）达到最大倾斜
  const GYRO_START = 0.15;   // 体感操作：首次倾斜到此强度时开始计时（0~1）
  const GYRO_WAIT = 1.5;     // 体感操作：开启后若在此秒数内未收到倾斜数据，则视为不支持并自动关闭
  const TILT_FOLLOW = 14;    // 倾斜跟随操作的速度（越大越快）
  const TILT_ANGLE = 0.32;   // 最大倾斜时煎锅的角度（弧度）
  // 完工演出（期间计时器暂停，不接受操作）
  const FX_SWIRL = 0.9;      // 煎锅旋转倾斜一周的时间（秒）
  const FX_SWIRL_TILT = 0.4;  // 旋转倾斜时的最大倾斜强度（0~1）
  const FX_SHINE = 0.45;     // 斜向扫过的光带亮度
  const FX_SHINE_W = 6;      // 斜向扫过的光带细度（越大越细）
  const FX_OUT = 0.3;        // 完成的煎锅向左滑出的时间（秒）
  const FX_IN = 0.4;         // 下一口煎锅从右侧滑入的时间（秒）
  const FX_SLIDE = 3.5;      // 滑动移动的距离（单位坐标，移出画面外）
  const FX_BLEND = 0.35;     // 旋转初期用此比例的时间从涂完时的倾角平滑过渡（0~1）
  // 漏涂提示
  const HINT_FROM = 0.99;    // 涂抹比例达到此值及以上时，用颜色标出漏涂区域（0~1）
  const HINT_DELAY = 2;      // 达到该比例后延迟标出颜色的时间（秒）
  const HINT_R = 0.07;       // 包围漏涂区域的颜色扩散半径（单位坐标）
  const HINT_ALPHA = 0.75;   // 漏涂提示颜色的浓度（0~1）
  const HINT_RES = 128;      // 生成漏涂提示的网格每边格数
  // 分享图片
  const SHARE_W = 1200;      // 分享图片宽度（px）
  const SHARE_H = 675;       // 分享图片高度（px）
  const SNAP = 360;          // 截取每口完成煎锅的图片边长（px）
  const SNAP_MARGIN = 1.18;  // 截取范围（相对于煎锅半径的倍率）
  const RESULT_DELAY = 0.3;  // 最后一口锅旋转结束后到弹出成绩的延迟（秒）
  const DRY_BRIGHT = 1.45;   // 干燥表面的亮度倍率（略显发白干涩，与润湿处拉开对比）
  const FILM_TINT_THIN = 0.2;   // 薄油膜的着色强度（0~1）
  const FILM_TINT_THICK = 0.38; // 反复涂抹变厚后的油膜着色强度（0~1）
  const WET_DARK = 0.45;     // 被油润湿表面的暗度（乘以干燥表面亮度）
  const THICK_ADD = 0.004;   // 油滴每经过 1 帧增加的油膜厚度（上限为 1）
  const THICK_BUMP = 0.006;  // 厚油膜的凸起高度（单位坐标）
  // 油面反光（灶台上方灯光仅映在润湿处，倾斜时会移动）
  const SHEEN_ELEV = 0.9;    // 灯光高度角（弧度，越接近相机俯角越映在锅中央）
  const SHEEN_AZIM = -0.25;  // 灯光左右方位角（弧度，负值偏左）
  const SHEEN_POW = 70;      // 柔和反光的扩散度（越小越宽）
  const SHEEN_STR = 0.2;     // 柔和反光的亮度
  const GLINT_POW = 500;     // 锐利高光的集中度
  const GLINT_STR = 0.9;     // 锐利高光的亮度
  const FILM_RES = 512;      // 绘制油膜纹理的边长（px）
  const FILM_SOFT = 0.3;     // 油膜边缘的羽化宽度（0~1）
  const POOL_ALPHA = 0.6;    // 油洼最厚处的颜色浓度（0~1，较薄处透出底层）
  const POOL_THICK = 0.8;    // 油洼达到最厚时的浓度总和（越大厚度过渡越平缓）
  const POOL_BUMP = 0.05;    // 油洼的隆起高度（单位坐标）
  // 黄油块（位于油洼中央并一起移动，下方油洼与油膜为融化的黄油）
  const BUTTER_W = 0.3;      // 黄油宽度（单位坐标）
  const BUTTER_D = 0.21;     // 黄油纵深（单位坐标）
  const BUTTER_H = 0.12;     // 黄油高度（单位坐标）
  const BUTTER_ROUND = 0.03; // 黄油倒角圆度（单位坐标）
  const BUTTER_FLAT = 0.4;   // 融化时高度优先变薄的程度（0 = 长宽高同比例缩小）
  // 随着涂抹推进让油洼视觉上变薄（仅视觉效果，不改变涂抹范围与判定）
  const THIN_FROM = 0.05;    // 涂抹比例超过此值后开始变薄（0~1）
  const THIN_COLOR = 0.93;   // 接近涂完时油洼颜色变淡的比例（0~1）
  const THIN_BUMP = 0.95;    // 接近涂完时油洼隆起变低的比例（0~1）
  const THIN_SIZE = 0.14;    // 接近涂完时油洼视觉尺寸缩小的比例（0~1）
  const ROUGH_DRY = 0.7;     // 干燥表面的粗糙度（0 = 镜面 ~ 1 = 哑光）
  const ROUGH_FILM = 0.1;    // 薄油膜的粗糙度（越低越亮）
  const ROUGH_FILM_THICK = 0.035; // 厚油膜的粗糙度
  const ROUGH_POOL = 0.03;   // 油洼的粗糙度
  const FLARE = 0.1;         // 锅壁上沿比锅底向外张开的比例（相对形状尺寸）
  const WALL_H = 0.09;       // 锅壁高度（单位坐标，过高会遮挡前方锅底）
  const LIP = 0.035;         // 锅沿圆润卷边的宽度（相对形状尺寸的比例）
  const LIP_UP = 0.015;      // 锅沿圆弧的凸起高度（单位坐标）
  const BASE_K = 0.07;       // 锅底外侧的扩展比例（相对形状尺寸）
  const BASE_H = 0.05;       // 锅底厚度（单位坐标）
  const SURF_ENV = 1.0;      // 锅底的环境反射强度（便于看清油面反光）
  const TILE_IN = 0.55;      // 内侧涂层单张贴图覆盖的长度（单位坐标）
  const TILE_OUT = 0.9;      // 外侧拉丝纹理单张贴图覆盖的长度（单位坐标）
  const TILE_HANDLE = 0.25;  // 锅柄单张贴图覆盖的长度（单位坐标）
  const OUT_BRIGHT = 1.5;    // 外侧贴图的亮度倍率（原图偏暗，适当提亮）
  const SEG_LEN = 0.03;      // 细分轮廓边长的单位长度（单位坐标，避免转角阴影过于平缓）
  const HANDLE_L = 1.0;      // 锅柄长度（单位坐标）
  const HANDLE_R0 = 0.05;    // 锅柄根部半径（单位坐标）
  const HANDLE_R1 = 0.068;   // 锅柄末端半径（单位坐标）
  const HANDLE_FLAT = 0.62;  // 锅柄截面扁平度（纵向厚度 ÷ 横向宽度）
  const HANDLE_RISE = 0.2;   // 锅柄末端上扬角度（弧度）
  // 厨房场景（以煎锅底面中心为原点，单位坐标）
  const COUNTER_Y = -0.74;   // 料理台台面高度
  const WALL_Z = -3.2;       // 后墙位置
  const ROOM_W = 12;         // 料理台与后墙宽度
  const COUNTER_D = 8.5;     // 料理台纵深（从后墙向前）
  const ROOM_WALL_H = 5;     // 后墙高度
  const TILE_WALL = 1.4;     // 墙面单张瓷砖贴图覆盖的宽度（横向 4 块砖）
  const TILE_WOOD = 1.8;     // 台面单张木纹贴图覆盖的宽度
  const COOKTOP_W = 3.0;     // 灶台面板宽度
  const COOKTOP_D = 2.6;     // 灶台面板纵深
  const COOKTOP_T = 0.04;    // 灶台面板厚度
  const GRATE_Y = -0.45;     // 炉架顶端高度（煎锅倾斜时不会碰到）
  const GRATE_R = 0.78;      // 炉架圆环半径
  const GRATE_ARMS = 5;      // 炉架支架数量
  const BURNER_R = 0.28;     // 炉头半径
  const GLASS_ENV = 0.9;     // 玻璃灶面的环境反射强度
  const SHADOW_SIZE = 1024;  // 阴影贴图边长（px）
  const CAM_FOV = 40;        // 相机垂直视场角（度）
  const CAM_ELEV = 0.88;     // 相机俯视角度（弧度，相对水平面）
  const VIEW_W = 2.5;        // 画面横向必须容纳的宽度（单位坐标）
  const VIEW_H = 3.6;        // 画面纵向必须容纳的高度（单位坐标，含顶部计时区）
  const LOOK_Z = 0.25;       // 相机注视点向前偏移量（单位坐标，确保锅柄入镜）
  const LOOK_UP = 0.05;      // 相机注视点向上偏移量（单位坐标，避免计时器遮挡煎锅）

  // ---------- 煎锅形状（单位坐标点列，y 指向画面前方） ----------
  function circlePts(){
    const a = [];
    for (let k = 0; k < 96; k++){ const t = k / 96 * Math.PI * 2; a.push([0.95 * Math.cos(t), 0.95 * Math.sin(t)]); }
    return a;
  }
  function roundRectPts(x, y, w, h, r){
    const a = [];
    const corners = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (const [ccx, ccy, s] of corners){
      for (let k = 0; k <= 8; k++){
        const t = (s + k / 8 * 90) * Math.PI / 180;
        a.push([ccx + r * Math.cos(t), ccy + r * Math.sin(t)]);
      }
    }
    return a;
  }
  const HEART_S = 0.95 / 16;   // 将心形公式（横向 ±16）缩放到单位坐标的倍率
  function heartPts(){
    const a = [];
    for (let k = 0; k < 200; k++){
      const t = k / 200 * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      a.push([x * HEART_S, (y - 2.5) * HEART_S]);
    }
    return a;
  }
  // handleY：锅柄根部的 y 坐标（单位坐标）
  const PANS = [
    { pts: circlePts(), handleY: 0.95 },
    { pts: roundRectPts(-0.7, -0.95, 1.4, 1.9, 0.1), handleY: 0.95 },
    { pts: heartPts(), handleY: 14.5 * HEART_S },
  ];

  // 预先生成每口煎锅的内部网格（1 = 内部），同时用于涂抹判定和防止油溢出锅边
  const CELL = 2 * SPAN / GRID;
  function pathOf(pts){
    const p = new Path2D();
    pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
    p.closePath();
    return p;
  }
  for (const pan of PANS){
    const c = document.createElement('canvas');
    c.width = c.height = GRID;
    const g = c.getContext('2d');
    const k = GRID / (2 * SPAN);
    g.setTransform(k, 0, 0, k, GRID / 2, GRID / 2);
    g.fill(pathOf(pan.pts));
    const d = g.getImageData(0, 0, GRID, GRID).data;
    pan.inside = new Uint8Array(GRID * GRID);
    let n = 0;
    for (let i = 0; i < GRID * GRID; i++) if (d[i * 4 + 3] >= 128){ pan.inside[i] = 1; n++; }
    pan.insideCount = n;
  }

  // ---------- 颜色 ----------
  const css = getComputedStyle(document.documentElement);
  const color = name => css.getPropertyValue(name).trim();
  const COL = {
    bg: color('--bg'), fg: color('--fg'), outTint: color('--pan-out-tint'), inTint: color('--pan-in-tint'), handleTint: color('--pan-handle-tint'),
    metal: color('--pan-metal'), woodTint: color('--wood-tint'), cooktop: color('--cooktop'), iron: color('--iron'), oil: color('--oil'), pool: color('--oil-pool'), butter: color('--butter'), hint: color('--hint'),
  };

  // ---------- 材质贴图（由 ChatGPT 生成的无缝纹理） ----------
  const TEX_INNER = 'data:image/webp;base64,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';    // 内侧：黑色不粘涂层
  const TEX_OUTER = 'data:image/webp;base64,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';    // 外侧：铝制拉丝工艺
  const TEX_HANDLE = 'data:image/webp;base64,UklGRuoDAABXRUJQVlA4WAoAAAAgAAAAvwAAvwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDgg/AEAANAQAJ0BKsAAwAA+bTaWSaQioqIgSNiADYlpbM/yaOV/iCyXF0p7EVvBpXnedbaozeirLhmcvdugE/mnQkuSBgjDFpzFpzDfzYlSaRvem3ICgcYgVTiSimBzKaXv1nRNjvX9IDqAk5McbgF8lPwAHbSBwstllAXh9wFGy5BpyupYjMgqaYCxA05XX6TzORgAAP75Bo40YmFEmOWKldcQZTWjGUnN3FQd6WSuK3W7ATcjuuprwGiWVqre5WuzlS//QNmXbyusxVj337GAC60BaJpokkt3fYCGh5r1f9okUcy/X0hkHW9Sx3QRmS+zHu6RN0PzLui0A99MPZ2DqpU9D03hCtJGZkX9z7owsSKfcmd2mcPUZt2QjnGxmH+CX00fh58hpRPZ8YTwat03SB8OOgE6c5XuURkQc2t5ivIPDpOtCX9l91B+Zneif0jzBaBtqeaEG8HzR11zNZNHhaM9pbWqTH8UojASqT+gVfl/msEISNI6sgzRgcDJwbXExpP8m6ipZeGME2clvEJ26d0V+iO37A4dfYc96nafXg/ADLryirO3BWq7NFF/IMR7BmPMAUd7j+HlbyYoij3SzZeEeJmQ5adYb+YixD5BSjY63B3gPTNxlpWLPYqLHkvLBwqPmQIfBXr1LagGfVU9YCWQp2rE+/jbWHMhrboIAAA=';  // 锅柄：黑色电木材质

  const TEX_WALL = 'data:image/webp;base64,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';     // 墙面：白色地铁砖
  const TEX_COUNTER = 'data:image/webp;base64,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';  // 料理台：浅色胡桃木整板

  // ---------- 3D ----------
  const cv = $('cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setClearColor(COL.bg);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 0.35));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.position.set(-1.5, 4, 2);
  scene.add(sun);

  // 用于反射的环境场景：预先烘焙一次包含顶部主光源（大亮板）和侧面弱光板的房间，
  // 让金属和油面产生真实反光，增强立体感与质感
  (() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x5a5650);
    const panel = (w, h, c, x, y, z, rx, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
      env.add(m);
    };
    panel(4, 3, 0xffffff, -0.5, 5, 0.5, Math.PI / 2, 0);
    panel(3, 4, 0xb8b0a4, -5, 1.5, 0, 0, Math.PI / 2);
    panel(3, 4, 0x8c857a, 5, 1.5, 0, 0, Math.PI / 2);
    panel(5, 3, 0xd8d0c4, 0, 1.5, 5, 0, 0);
    panel(7, 4.5, 0xffffff, 0, 5, -4.5, 0, 0);   // 灶台上方灯光（在润湿表面清晰映出）
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    pm.dispose();
  })();

  // 油膜：平滑连接判定网格来绘制（边缘不会呈颗粒状或锯齿状，且与判定完全一致）
  const filmCv = document.createElement('canvas'); filmCv.width = filmCv.height = FILM_RES;
  const filmCtx = filmCv.getContext('2d');
  const filmImg = filmCtx.createImageData(FILM_RES, FILM_RES);
  for (let k = 0; k < FILM_RES * FILM_RES * 4; k++) filmImg.data[k] = 255;
  for (let k = 3; k < FILM_RES * FILM_RES * 4; k += 4) filmImg.data[k] = 0;
  // 需要重绘的区域（网格编号，i0 > i1 表示无需重绘）
  let dirtyI0 = 0, dirtyI1 = GRID - 1, dirtyJ0 = 0, dirtyJ1 = GRID - 1;
  const markAll = () => { dirtyI0 = 0; dirtyI1 = GRID - 1; dirtyJ0 = 0; dirtyJ1 = GRID - 1; };
  const markCell = (i, j) => {
    if (dirtyI0 > dirtyI1){ dirtyI0 = dirtyI1 = i; dirtyJ0 = dirtyJ1 = j; return; }
    if (i < dirtyI0) dirtyI0 = i; if (i > dirtyI1) dirtyI1 = i;
    if (j < dirtyJ0) dirtyJ0 = j; if (j > dirtyJ1) dirtyJ1 = j;
  };
  // 在像素位置对网格值做双线性插值，以 0.5 为界绘制轮廓（仅更新变化区域）
  function updateFilm(){
    if (dirtyI0 > dirtyI1) return;
    const px = filmImg.data, sc = GRID / FILM_RES;
    const x0 = Math.max(0, Math.floor((dirtyI0 - 1) / sc)), x1 = Math.min(FILM_RES - 1, Math.ceil((dirtyI1 + 2) / sc));
    const y0 = Math.max(0, Math.floor((dirtyJ0 - 1) / sc)), y1 = Math.min(FILM_RES - 1, Math.ceil((dirtyJ1 + 2) / sc));
    for (let y = y0; y <= y1; y++){
      const gy = (y + 0.5) * sc - 0.5, j0 = Math.max(0, Math.floor(gy)), j1 = Math.min(GRID - 1, j0 + 1), fy = Math.min(1, Math.max(0, gy - j0));
      for (let x = x0; x <= x1; x++){
        const gx = (x + 0.5) * sc - 0.5, i0 = Math.max(0, Math.floor(gx)), i1 = Math.min(GRID - 1, i0 + 1), fx = Math.min(1, Math.max(0, gx - i0));
        const top = covered[j0 * GRID + i0] * (1 - fx) + covered[j0 * GRID + i1] * fx;
        const bot = covered[j1 * GRID + i0] * (1 - fx) + covered[j1 * GRID + i1] * fx;
        const a = (top * (1 - fy) + bot * fy - 0.5) / FILM_SOFT + 0.5;
        const o = (y * FILM_RES + x) * 4;
        px[o + 3] = a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255);
        // 红色通道 = 油膜厚度
        const tt = filmThick[j0 * GRID + i0] * (1 - fx) * (1 - fy) + filmThick[j0 * GRID + i1] * fx * (1 - fy)
          + filmThick[j1 * GRID + i0] * (1 - fx) * fy + filmThick[j1 * GRID + i1] * fx * fy;
        px[o] = Math.round(tt * 255);
      }
    }
    filmCtx.putImageData(filmImg, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    dirtyI0 = 1; dirtyI1 = 0;
    filmTex.needsUpdate = true;
  }
  // 油洼：累加每颗油滴对周围的浓度，超过阈值的区域即为油洼（仅形状贴图，颜色在着色器中赋予）
  const poolCv = document.createElement('canvas'); poolCv.width = poolCv.height = POOL_RES;
  const poolCtx = poolCv.getContext('2d');
  const poolImg = poolCtx.createImageData(POOL_RES, POOL_RES);
  const poolField = new Float32Array(POOL_RES * POOL_RES);

  const filmTex = new THREE.CanvasTexture(filmCv);
  const poolTex = new THREE.CanvasTexture(poolCv);
  // 漏涂提示：剩余极少时，用颜色框出漏涂网格周围（仅形状贴图，颜色在着色器中赋予）
  const hintCv = document.createElement('canvas'); hintCv.width = hintCv.height = HINT_RES;
  const hintCtx = hintCv.getContext('2d');
  const hintImg = hintCtx.createImageData(HINT_RES, HINT_RES);
  const hintField = new Float32Array(HINT_RES * HINT_RES);
  const hintTex = new THREE.CanvasTexture(hintCv);
  let hintBuiltAt = -1;   // 生成提示时的 painted 计数（-1 表示未显示）
  let hintSince = 0;      // 达到 HINT_FROM 的时间戳（ms，0 表示尚未达到；按真实时间计算，不受设备帧率影响）
  // ShapeGeometry 的 UV 直接对应顶点 (x, y)，因此将 ±SPAN 映射到 0~1
  for (const t of [filmTex, poolTex]){
    t.repeat.set(1 / (2 * SPAN), 1 / (2 * SPAN));
    t.offset.set(0.5, 0.5);
    t.anisotropy = 4;
  }

  // 锅底表面：在着色器中根据油膜和油洼的形状（透明度）决定颜色与光泽（避免每帧在 Canvas 侧叠绘）
  const f3 = v => v.toFixed(3);
  // 加载可平铺的材质贴图（rep：每单位 UV 的重复次数）
  function loadTiled(src, rep = 1){
    const t = new THREE.TextureLoader().load(src);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep);
    t.anisotropy = 4;
    return t;
  }
  const texDry = loadTiled(TEX_INNER);
  const matSurf = new THREE.MeshStandardMaterial({ map: filmTex, roughness: 1, metalness: 0.15, envMapIntensity: SURF_ENV });
  // 着色器渲染逻辑（着色器代码内仅保留英文字母和数字，避免部分环境因非 ASCII 注释报错）
  // · 油膜：润湿后略微变暗，并带有一层淡淡的油色
  // · 反光：固定方向的灯光仅映在润湿处（取决于法线方向，倾斜时会移动，油洼隆起处也会高光）
  // · 油洼：半透明，越厚油色越浓；将厚度视为高度扰动法线，呈现隆起感与边缘反光
  // · 漏涂提示：按 hintMap 的浓度向 hintCol 混合
  // · 完工高光：斜向光带扫过润湿区域（shinePos 为光带位置，shineStr 为亮度）
  const shineU = { pos: { value: -1 }, str: { value: 0 } };
  // · 随涂抹进度让油洼变薄：poolAmt（1 = 初始量，越接近 0 越薄）
  const poolAmtU = { value: 1 };
  matSurf.extensions = { derivatives: true };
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
    sh.fragmentShader = 'uniform sampler2D poolMap;\nuniform sampler2D dryMap;\nuniform float shinePos;\nuniform float shineStr;\nuniform float poolAmt;\nuniform sampler2D hintMap;\nuniform vec3 hintCol;\nuniform vec3 oilCol;\nuniform vec3 poolCol;\n' + sh.fragmentShader
      .replace('#include <map_fragment>',
        `vec4 filmS = texture2D(map, vUv);
        float filmA = filmS.a;
        float filmT = filmS.r;
        float poolA = texture2D(poolMap, vUv).a;
        vec3 dryCol = texture2D(dryMap, vUv * ${f3(2 * SPAN / TILE_IN)}).rgb;
        vec3 dryLit = dryCol * ${f3(DRY_BRIGHT)};
        vec3 wetCol = mix(dryCol * ${f3(WET_DARK)}, oilCol, mix(${f3(FILM_TINT_THIN)}, ${f3(FILM_TINT_THICK)}, filmT));
        vec3 baseCol = mix(dryLit, wetCol, filmA);
        float thick = texture2D(poolMap, vUv).r;
        diffuseColor.rgb = mix(baseCol, mix(baseCol, poolCol, ${f3(POOL_ALPHA)} * (0.4 + 0.6 * thick) * (1.0 - ${f3(THIN_COLOR)} * (1.0 - poolAmt))), poolA);`)
      .replace('#include <normal_fragment_maps>',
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
        }`)
      .replace('#include <tonemapping_fragment>',
        `{
          vec3 oilV = normalize(vViewPosition);
          vec3 oilRef = reflect(-oilV, normal);
          vec3 oilLamp = normalize((viewMatrix * vec4(${f3(Math.cos(SHEEN_ELEV) * Math.sin(SHEEN_AZIM))}, ${f3(Math.sin(SHEEN_ELEV))}, ${f3(-Math.cos(SHEEN_ELEV) * Math.cos(SHEEN_AZIM))}, 0.0)).xyz);
          float oilDot = max(dot(oilRef, oilLamp), 0.0);
          float oilWet = max(filmA * (0.55 + 0.45 * filmT), poolA);
          gl_FragColor.rgb += vec3(${f3(SHEEN_STR)} * pow(oilDot, ${f3(SHEEN_POW)}) + ${f3(GLINT_STR)} * pow(oilDot, ${f3(GLINT_POW)})) * oilWet;
          float oilBand = exp(-pow((vUv.x - vUv.y + 1.0 - shinePos) * ${f3(FX_SHINE_W)}, 2.0));
          gl_FragColor.rgb += vec3(shineStr * oilBand) * oilWet;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, hintCol, texture2D(hintMap, vUv).a * ${f3(HINT_ALPHA)});
        }
        #include <tonemapping_fragment>`)
      .replace('#include <roughnessmap_fragment>',
        `float roughnessFactor = mix(mix(${f3(ROUGH_DRY)}, mix(${f3(ROUGH_FILM)}, ${f3(ROUGH_FILM_THICK)}, filmT), filmA), ${f3(ROUGH_POOL)}, poolA);`);
  };
  const texInner = loadTiled(TEX_INNER), texOuter = loadTiled(TEX_OUTER), texHandle = loadTiled(TEX_HANDLE);
  const matInner = new THREE.MeshStandardMaterial({ map: texInner, color: COL.inTint, roughness: ROUGH_DRY, metalness: 0.15, side: THREE.DoubleSide });
  const matOuter = new THREE.MeshStandardMaterial({ map: texOuter, color: new THREE.Color(COL.outTint).multiplyScalar(OUT_BRIGHT), roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide });
  const matUnder = new THREE.MeshStandardMaterial({ map: loadTiled(TEX_OUTER, 1 / TILE_OUT), color: matOuter.color, roughness: 0.32, metalness: 0.75, side: THREE.DoubleSide });
  // 圆柱的 UV 周长与长度均为 0~1，按实际尺寸设置平铺重复次数
  texHandle.repeat.set(2 * Math.PI * HANDLE_R1 / TILE_HANDLE, HANDLE_L / TILE_HANDLE);
  const matHandle = new THREE.MeshStandardMaterial({ map: texHandle, color: COL.handleTint, roughness: 0.5, metalness: 0.05 });
  const matMetal = new THREE.MeshStandardMaterial({ map: loadTiled(TEX_OUTER, 2), color: COL.metal, roughness: 0.3, metalness: 1 });

  // 细分轮廓边（保留原始拐角点）
  function densify(pts){
    const out = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / SEG_LEN));
      for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    });
    return out;
  }
  // 将多层轮廓堆叠连接，生成锅壁与锅沿。rings 为 [缩放倍率, 高度] 数组（自下而上）
  // u 为沿周长方向的长度，v 为沿截面方向的长度（每 tile 长度对应 1 张贴图）；首点重复置于末尾，防止接缝处贴图被压缩
  function loft(pts, rings, tile){
    const n = pts.length, m = n + 1, pos = [], uv = [], idx = [];
    let vlen = 0;
    rings.forEach(([k, h], r) => {
      if (r) vlen += Math.hypot(k - rings[r - 1][0], h - rings[r - 1][1]);
      let ulen = 0;
      for (let i = 0; i <= n; i++){
        const [x, y] = pts[i % n];
        if (i) ulen += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) * k;
        pos.push(x * k, h, y * k);
        uv.push(ulen / tile, vlen / tile);
      }
    });
    for (let r = 0; r < rings.length - 1; r++){
      for (let i = 0; i < n; i++){
        const a = r * m + i, b = a + 1, c = a + m, d = b + m;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // 平均接缝两侧的法线，避免出现阴影接缝线
    const nr = g.attributes.normal;
    for (let r = 0; r < rings.length; r++){
      const a = r * m, b = r * m + n;
      const v = new THREE.Vector3().fromBufferAttribute(nr, a).add(new THREE.Vector3().fromBufferAttribute(nr, b)).normalize();
      nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  }

  // 将轮廓点列转为 three.js 的 Shape；平面放平后 y 会指向画面深处，因此将向前的 y 取反
  const toShape = (pts, s = 1) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, -y * s)));
  const layFlat = geo => { geo.rotateX(-Math.PI / 2); return geo; };

  const panRoot = new THREE.Group();   // 倾斜容器（整口煎锅）
  scene.add(panRoot);
  for (const pan of PANS){
    const g = new THREE.Group();
    const pts = densify(pan.pts);
    const top = 1 + FLARE, lip = top + LIP;
    // 锅底（显示油膜与油洼的表面）
    g.add(new THREE.Mesh(layFlat(new THREE.ShapeGeometry(toShape(pts))), matSurf));
    // 内壁：从锅底向外张开并向上延伸
    g.add(new THREE.Mesh(loft(pts, [[1, 0], [1 + FLARE * 0.08, WALL_H * 0.1], [1 + FLARE * 0.5, WALL_H * 0.5], [top, WALL_H]], TILE_IN), matInner));
    // 外侧：越过圆润锅沿沿外壁向下，在锅底背面收圆
    g.add(new THREE.Mesh(loft(pts, [
      [top, WALL_H], [top + LIP * 0.5, WALL_H + LIP_UP], [lip, WALL_H], [top + LIP * 0.6, WALL_H - 0.03],
      [1 + BASE_K + 0.02, 0], [1 + BASE_K, -BASE_H * 0.7], [1 + BASE_K - 0.03, -BASE_H],
    ], TILE_OUT), matOuter));
    // 锅底背面
    const under = new THREE.Mesh(layFlat(new THREE.ShapeGeometry(toShape(pts, 1 + BASE_K - 0.03))), matUnder);
    under.position.y = -BASE_H;
    under.rotation.x = Math.PI;
    under.rotation.y = Math.PI;
    g.add(under);

    // 锅柄：通过金属件固定在锅壁前侧，向末端略微变粗并向上扬起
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

  // ---------- 厨房场景（不随煎锅倾斜，位于煎锅下方与后方） ----------
  (() => {
    const kitchen = new THREE.Group();
    scene.add(kitchen);
    // 料理台台面（木纹横向排列）
    const texWood = loadTiled(TEX_COUNTER);
    texWood.repeat.set(ROOM_W / TILE_WOOD, COUNTER_D / TILE_WOOD);
    const counter = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, COUNTER_D),
      new THREE.MeshStandardMaterial({ map: texWood, color: COL.woodTint, roughness: 0.55, metalness: 0 }));
    counter.rotation.x = -Math.PI / 2;
    counter.position.set(0, COUNTER_Y, WALL_Z + COUNTER_D / 2);
    counter.receiveShadow = true;
    kitchen.add(counter);
    // 后墙瓷砖
    const texWall = loadTiled(TEX_WALL);
    texWall.repeat.set(ROOM_W / TILE_WALL, ROOM_WALL_H / TILE_WALL);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_WALL_H),
      new THREE.MeshStandardMaterial({ map: texWall, roughness: 0.25, metalness: 0 }));
    wall.position.set(0, COUNTER_Y + ROOM_WALL_H / 2, WALL_Z);
    wall.receiveShadow = true;
    kitchen.add(wall);
    // 灶台面板：黑色玻璃面板，清晰反射环境光，与哑光炉架和金属煎锅区分开
    const cooktop = new THREE.Mesh(new THREE.BoxGeometry(COOKTOP_W, COOKTOP_T, COOKTOP_D),
      new THREE.MeshStandardMaterial({ color: COL.cooktop, roughness: 0.04, metalness: 0.2, envMapIntensity: GLASS_ENV }));
    cooktop.position.set(0, COUNTER_Y + COOKTOP_T / 2, 0.1);
    cooktop.receiveShadow = true;
    kitchen.add(cooktop);
    // 炉头与炉架（哑光铸铁黑）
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
    for (let k = 0; k < GRATE_ARMS; k++){
      const a = k / GRATE_ARMS * Math.PI * 2 + Math.PI / 2;
      const arm = new THREE.Group();
      arm.rotation.y = -a;
      // 从圆环向内延伸的支架臂及其立柱（煎锅架于其上）
      const len = GRATE_R - BURNER_R * 1.3;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), iron);
      bar.position.set(BURNER_R * 1.3 + len / 2, GRATE_Y - 0.025, 0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, GRATE_Y - topY, 0.06), iron);
      post.position.set(GRATE_R, (GRATE_Y + topY) / 2, 0);
      arm.add(bar, post);
      kitchen.add(arm);
    }
    kitchen.traverse(o => { if (o.isMesh && o !== counter && o !== wall){ o.castShadow = true; o.receiveShadow = true; } });
  })();
  // 为煎锅投射阴影（锅底内侧也会接收锅沿的阴影）
  // 黄油块：圆角长方体（底面贴合锅底，中心位于原点）
  const butter = (() => {
    const w = BUTTER_W - BUTTER_ROUND * 2, d = BUTTER_D - BUTTER_ROUND * 2, r = BUTTER_ROUND;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, -d / 2 - r);
    sh.lineTo(w / 2, -d / 2 - r); sh.absarc(w / 2, -d / 2, r, -Math.PI / 2, 0, false);
    sh.lineTo(w / 2 + r, d / 2); sh.absarc(w / 2, d / 2, r, 0, Math.PI / 2, false);
    sh.lineTo(-w / 2, d / 2 + r); sh.absarc(-w / 2, d / 2, r, Math.PI / 2, Math.PI, false);
    sh.lineTo(-w / 2 - r, -d / 2); sh.absarc(-w / 2, -d / 2, r, Math.PI, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: BUTTER_H - BUTTER_ROUND * 2, bevelEnabled: true, bevelThickness: BUTTER_ROUND, bevelSize: BUTTER_ROUND * 0.6, bevelSegments: 4, curveSegments: 6,
    });
    g.translate(0, 0, BUTTER_ROUND);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COL.butter, roughness: 0.55, metalness: 0 }));
    panRoot.add(m);
    return m;
  })();
  panRoot.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });

  function resize(){
    const W = cv.clientWidth, H = cv.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // 拉远相机直到横向能容纳 VIEW_W、纵向能容纳 VIEW_H
    const tv = Math.tan(CAM_FOV * Math.PI / 360);
    const dist = Math.max(VIEW_H / 2 / tv, VIEW_W / 2 / (tv * camera.aspect));
    const look = new THREE.Vector3(0, LOOK_UP, LOOK_Z);
    camera.position.set(0, look.y + Math.sin(CAM_ELEV) * dist, look.z + Math.cos(CAM_ELEV) * dist);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  // ---------- 状态 ----------
  let state = 'ready';     // ready（等待首次操作）/ playing / clear（完成一口锅等待切换）/ over
  let panIdx = 0;
  let covered = new Uint8Array(GRID * GRID);   // 已涂抹油膜的网格
  let filmThick = new Float32Array(GRID * GRID); // 油膜厚度（0~1，油反复经过的地方越厚，仅用于视觉表现）
  let painted = 0;                              // 已涂抹的锅内网格数
  let drops = [];                               // 油滴列表 {x, y, vx, vy}
  let elapsed = 0;                              // 已累计用时（秒）
  let runStart = 0;                             // 进入 playing 状态的时间戳（ms）
  let fxT = 0;                                  // 完工演出已进行的时间（秒）
  let fxSwitched = false;                       // 演出过程中是否已切换到下一口锅
  const snaps = [];                             // 每口完工煎锅的截图（用于拼合分享图）
  let snapReq = false, snapDone = false;        // 下次渲染后是否截图 / 当前锅是否已截图
  let fxFromX = 0, fxFromY = 0;                 // 涂完瞬间的倾角（旋转演出由此平滑衔接）
  let tiltX = 0, tiltY = 0;                     // 当前倾角（模长 0~1，油流动的方向）
  let drag = null;                              // 拖动中的指针 {id, x0, y0, x, y}
  const keys = new Set();                       // 当前按下的方向键
  let acc = 0;                                  // 油滴物理模拟尚未消耗的时间（秒）

  const pan = () => PANS[panIdx];
  const nowTime = () => elapsed + (state === 'playing' ? (performance.now() - runStart) / 1000 : 0);

  // 在锅中央倒油：按六角网格排列油滴并优先取靠近中心的（防止互相排斥弹飞）
  function pour(){
    const pts = [];
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++){
      const x = (i + (j & 1) * 0.5) * POUR_GAP, y = j * POUR_GAP * Math.sqrt(3) / 2;
      if (insideAt(x, y)) pts.push({ x, y, vx: 0, vy: 0 });
    }
    pts.sort((a, b) => (a.x * a.x + a.y * a.y) - (b.x * b.x + b.y * b.y));
    drops = pts.slice(0, DROPS);
    // 保持水平稍微静置，消除网格棱角，形成自然的油洼
    const tx = tiltX, ty = tiltY;
    tiltX = tiltY = 0;
    for (let k = 0; k < POUR_SETTLE / STEP; k++) stepDrops(STEP);
    for (const d of drops){ d.vx = d.vy = 0; }
    tiltX = tx; tiltY = ty;
    for (const d of drops) wet(d.x, d.y, d.x, d.y);
  }

  function setPan(i){
    panIdx = i;
    PANS.forEach((p, k) => { p.group.visible = k === i; });
    covered = new Uint8Array(GRID * GRID);
    filmThick = new Float32Array(GRID * GRID);
    painted = 0;
    hintSince = 0;
    markAll();
    pour();
    updateHud();
  }

  function reset(){
    state = 'ready';
    elapsed = 0;
    snaps.length = 0;
    tiltX = tiltY = 0;
    setPan(0);
  }

  function startIfReady(){
    if (state !== 'ready') return;
    state = 'playing';
    runStart = performance.now();
  }

  // ---------- 油滴运动 ----------
  function insideAt(x, y){
    const i = Math.floor((x + SPAN) / CELL), j = Math.floor((y + SPAN) / CELL);
    if (i < 0 || j < 0 || i >= GRID || j >= GRID) return false;
    return pan().inside[j * GRID + i] === 1;
  }

  // 轮廓（点列）上距离 (x, y) 最近的点
  function closestOnEdge(x, y, pts){
    let best = Infinity, bx = 0, by = 0;
    for (let i = 0, n = pts.length; i < n; i++){
      const [ax, ay] = pts[i], [qx, qy] = pts[(i + 1) % n];
      const dx = qx - ax, dy = qy - ay, l2 = dx * dx + dy * dy;
      let t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + dx * t, py = ay + dy * t, d2 = (px - x) ** 2 + (py - y) ** 2;
      if (d2 < best){ best = d2; bx = px; by = py; }
    }
    return { x: bx, y: by };
  }
  // 判断 (x, y) 是否在轮廓内部
  function insidePoly(x, y, pts){
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function stepDrops(dt){
    const n = drops.length;
    // 油滴间相互作用：过近时排斥，略远时吸引（使油聚成一团流动）
    for (let a = 0; a < n; a++){
      const p = drops[a];
      for (let b = a + 1; b < n; b++){
        const q = drops[b];
        const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 >= COHERE_D * COHERE_D || d2 < 1e-10) continue;
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d;
        const f = d < REPEL_D ? -REPEL_K * (1 - d / REPEL_D) : COHERE_K * (d - REPEL_D) / (COHERE_D - REPEL_D);
        p.vx += ux * f * dt; p.vy += uy * f * dt;
        q.vx -= ux * f * dt; q.vy -= uy * f * dt;
      }
    }
    // 受倾斜驱动流动、受黏度减速、在锅边停住
    const damp = Math.exp(-DAMP * dt);
    for (const p of drops){
      p.vx = (p.vx + tiltX * GRAVITY * dt) * damp;
      p.vy = (p.vy + tiltY * GRAVITY * dt) * damp;
      let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if (!insideAt(nx, ny)){
        // 撞到锅边时，拉回至最近边缘点稍内侧，仅消除朝向边缘的速度分量；
        // 保留沿边缘切向的速度，这样在圆边或斜边上也能顺滑滑动而不卡住
        const pts = pan().pts, c = closestOnEdge(nx, ny, pts);
        let ux = c.x - nx, uy = c.y - ny;
        if (insidePoly(nx, ny, pts)){ ux = -ux; uy = -uy; }   // 若仅超出判定网格但仍在多边形内，则取反使其指向内部
        const ul = Math.hypot(ux, uy);
        if (ul > 1e-9){ ux /= ul; uy /= ul; }
        else { const l = Math.hypot(nx, ny) || 1; ux = -nx / l; uy = -ny / l; }
        nx = c.x + ux * CELL * WALL_GAP;
        ny = c.y + uy * CELL * WALL_GAP;
        const vn = p.vx * ux + p.vy * uy;
        if (vn < 0){ p.vx -= (1 + BOUNCE) * vn * ux; p.vy -= (1 + BOUNCE) * vn * uy; }
        if (!insideAt(nx, ny)){ nx = p.x; ny = p.y; }
      }
      p.x = nx; p.y = ny;
    }
  }

  // 将线段 (ax,ay)→(bx,by) 周围的网格涂上油膜。
  // 只要视觉油膜覆盖到网格一部分即算涂抹（避免看起来已涂到却未计入进度）
  function wet(ax, ay, bx, by){
    const reach = WET_R + CELL * Math.SQRT1_2;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach + SPAN) / CELL));
    const i1 = Math.min(GRID - 1, Math.floor((Math.max(ax, bx) + reach + SPAN) / CELL));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach + SPAN) / CELL));
    const j1 = Math.min(GRID - 1, Math.floor((Math.max(ay, by) + reach + SPAN) / CELL));
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const ins = pan().inside, r2 = reach * reach;
    for (let j = j0; j <= j1; j++){
      const y = -SPAN + (j + 0.5) * CELL;
      for (let i = i0; i <= i1; i++){
        const k = j * GRID + i;
        if (covered[k] && filmThick[k] >= 1) continue;
        const x = -SPAN + (i + 0.5) * CELL;
        let t = len2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + dx * t - x, ey = ay + dy * t - y, e2 = ex * ex + ey * ey;
        if (e2 > r2) continue;
        if (!covered[k]){
          covered[k] = 1;
          if (ins[k]) painted++;
        }
        // 经过路径的中心位置油膜更厚
        filmThick[k] = Math.min(1, filmThick[k] + THICK_ADD * (1 - e2 / r2));
        markCell(i, j);
      }
    }
  }

  function panDone(){
    elapsed += (performance.now() - runStart) / 1000;
    state = panIdx + 1 < PANS.length ? 'clear' : 'over';
    fxT = 0;
    fxSwitched = false;
    fxFromX = tiltX; fxFromY = tiltY;
    snapDone = false;
  }

  // ---------- 渲染显示 ----------
  function updateHud(){
    $('time').textContent = nowTime().toFixed(2);
    const txt = `${panIdx + 1}/${PANS.length}`;
    if ($('prog').textContent !== txt) $('prog').textContent = txt;
  }

  function drawPool(){
    poolField.fill(0);
    // 随着涂抹推进缩小油洼的视觉尺寸
    const thin = thinAmount(), r = POOL_R * (1 - THIN_SIZE * thin);
    const cell = 2 * SPAN / POOL_RES, rr = r * r, reach = Math.ceil(r / cell);
    for (const d of drops){
      const ci = Math.floor((d.x + SPAN) / cell), cj = Math.floor((d.y + SPAN) / cell);
      for (let j = Math.max(0, cj - reach); j <= Math.min(POOL_RES - 1, cj + reach); j++){
        const y = -SPAN + (j + 0.5) * cell - d.y;
        for (let i = Math.max(0, ci - reach); i <= Math.min(POOL_RES - 1, ci + reach); i++){
          const x = -SPAN + (i + 0.5) * cell - d.x;
          const q = 1 - (x * x + y * y) / rr;
          if (q > 0) poolField[j * POOL_RES + i] += q * q * q;
        }
      }
    }
    const px = poolImg.data;
    for (let k = 0; k < poolField.length; k++){
      const a = (poolField[k] - POOL_EDGE) / POOL_SOFT + 0.5;
      const o = k * 4;
      // 红色通道 = 油洼厚度（用于隆起高度与颜色浓度）
      const th = (poolField[k] - POOL_EDGE * 0.5) / POOL_THICK;
      px[o] = th <= 0 ? 0 : th >= 1 ? 255 : Math.round(th * 255);
      px[o + 1] = px[o + 2] = 255;
      px[o + 3] = a <= 0 ? 0 : a >= 1 ? 255 : Math.round(a * 255);
    }
    poolCtx.putImageData(poolImg, 0, 0);
  }

  // 根据涂抹进度计算油洼视觉上应减弱的程度（0 = 初始状态 ~ 1 = 最薄）
  function thinAmount(){
    const prog = Math.min(1, painted / pan().insideCount);
    const u = Math.max(0, (prog - THIN_FROM) / (1 - THIN_FROM));
    return u * u * (3 - 2 * u);
  }

  // 重新生成漏涂提示贴图（仅在剩余极少且涂抹量变化时更新）
  function updateHint(){
    const show = hintSince > 0 && performance.now() - hintSince >= HINT_DELAY * 1000 && painted < pan().insideCount;
    if (!show){
      if (hintBuiltAt < 0) return;
      hintBuiltAt = -1;
      hintImg.data.fill(0);
    } else {
      if (hintBuiltAt === painted) return;
      hintBuiltAt = painted;
      hintField.fill(0);
      const hc = 2 * SPAN / HINT_RES, reach = Math.ceil(HINT_R / hc), ins = pan().inside;
      for (let k = 0; k < GRID * GRID; k++){
        if (!ins[k] || covered[k]) continue;
        const x = -SPAN + (k % GRID + 0.5) * CELL, y = -SPAN + ((k / GRID | 0) + 0.5) * CELL;
        const ci = Math.floor((x + SPAN) / hc), cj = Math.floor((y + SPAN) / hc);
        for (let j = Math.max(0, cj - reach); j <= Math.min(HINT_RES - 1, cj + reach); j++){
          for (let i = Math.max(0, ci - reach); i <= Math.min(HINT_RES - 1, ci + reach); i++){
            const dx = -SPAN + (i + 0.5) * hc - x, dy = -SPAN + (j + 0.5) * hc - y;
            const v = 1 - Math.hypot(dx, dy) / HINT_R;
            if (v > hintField[j * HINT_RES + i]) hintField[j * HINT_RES + i] = v;
          }
        }
      }
      const px = hintImg.data;
      for (let k = 0; k < hintField.length; k++){
        const o = k * 4;
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(Math.min(1, hintField[k] * 1.6) * 255);
      }
    }
    hintCtx.putImageData(hintImg, 0, 0);
    hintTex.needsUpdate = true;
  }

  function drawSurface(){
    poolAmtU.value = 1 - thinAmount();
    updateHint();
    updateFilm();
    drawPool();
    poolTex.needsUpdate = true;
  }

  function render(){
    // 将油流向的一侧压低（流向 +x 则压低右侧，流向 +y（前方）则压低前侧）
    panRoot.rotation.set(tiltY * TILT_ANGLE, 0, -tiltX * TILT_ANGLE);
    // 将黄油块置于油洼中央，并随涂抹进度融化变小变薄
    let bx = 0, by = 0;
    for (const d of drops){ bx += d.x; by += d.y; }
    // 剩余黄油比例：随涂抹进度减少，涂完瞬间正好消失（用平方根曲线让收尾时仍可见一点）
    const prog = Math.min(1, painted / pan().insideCount);
    const left = Math.sqrt(Math.max(0, 1 - Math.max(0, (prog - THIN_FROM) / (1 - THIN_FROM))));
    butter.visible = left > 0.001;
    // 为防止黄油穿入锅壁，将其限制在距离锅边自身尺寸的内侧（仅视觉位置，不影响油滴物理）
    let px = bx / drops.length, py = by / drops.length;
    const pts = pan().pts, br = Math.hypot(BUTTER_W, BUTTER_D) / 2 * left;
    for (let it = 0; it < 3; it++){
      const c = closestOnEdge(px, py, pts);
      let ux = px - c.x, uy = py - c.y, d = Math.hypot(ux, uy);
      if (!insidePoly(px, py, pts)){ ux = -ux; uy = -uy; d = -d; }
      if (d >= br) break;
      const l = Math.hypot(ux, uy);
      if (l < 1e-9) break;
      px = c.x + ux / l * br;
      py = c.y + uy / l * br;
    }
    butter.position.set(px, 0, py);
    butter.scale.set(left, left * (1 - BUTTER_FLAT * (1 - left)), left);
    drawSurface();
    renderer.render(scene, camera);
    if (snapReq){ snapReq = false; captureSnap(); }
  }

  // ---------- 结算 ----------
  function showResult(){
    const t = elapsed;
    $('r-time').textContent = t.toFixed(2) + ' 秒';
    $('result').record?.(t, v => v.toFixed(2) + ' 秒');
    $('result').showModal();
  }
  // 从画面中将完工的煎锅截取为正方形（需在渲染后立刻调用，否则帧缓冲内容会被清空）
  function captureSnap(){
    const W = cv.width, H = cv.height, v = new THREE.Vector3();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){
      v.set(x * SNAP_MARGIN, 0, z * SNAP_MARGIN).applyMatrix4(panRoot.matrixWorld).project(camera);
      const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    // 超出画面的部分无法截取，因此限制在画面范围内
    const size = Math.min(Math.max(x1 - x0, y1 - y0), W, H);
    const cx = Math.min(Math.max((x0 + x1) / 2, size / 2), W - size / 2);
    const cy = Math.min(Math.max((y0 + y1) / 2, size / 2), H - size / 2);
    const out = document.createElement('canvas');
    out.width = out.height = SNAP;
    out.getContext('2d').drawImage(cv, cx - size / 2, cy - size / 2, size, size, 0, 0, SNAP, SNAP);
    snaps[panIdx] = out;
  }

  // 分享图片：从左到右排列完工的三口煎锅，下方显示用时（点击分享时实时绘制）
  function shareCanvas(){
    const c = document.createElement('canvas');
    c.width = SHARE_W; c.height = SHARE_H;
    const g = c.getContext('2d');
    g.fillStyle = COL.bg;
    g.fillRect(0, 0, SHARE_W, SHARE_H);
    const n = PANS.length, gap = 30, size = Math.min(SNAP, (SHARE_W - gap * (n + 1)) / n);
    const x0 = (SHARE_W - (size * n + gap * (n - 1))) / 2, y0 = 50;
    for (let i = 0; i < n; i++){
      const x = x0 + i * (size + gap);
      g.save();
      g.beginPath();
      g.roundRect ? g.roundRect(x, y0, size, size, 24) : g.rect(x, y0, size, size);
      g.clip();
      if (snaps[i]) g.drawImage(snaps[i], x, y0, size, size);
      g.restore();
    }
    g.fillStyle = COL.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 120px ${getComputedStyle(document.body).fontFamily}`;
    g.fillText(`${elapsed.toFixed(2)} 秒`, SHARE_W / 2, y0 + size + (SHARE_H - y0 - size) / 2);
    return c;
  }

  const shareText = () =>
    `${elapsed.toFixed(2)} 秒涂匀三口锅的黄油\n${location.href.split(/[?#]/)[0]}\n#煎锅黄油`;
  $('result').shareContent = () => ({ text: shareText(), canvas: shareCanvas() });
  $('retry').addEventListener('click', () => { $('result').close(); reset(); });

  // ---------- 输入 ----------
  // 向拖动方向倾斜（距起点的位移决定倾斜强度）
  cv.addEventListener('pointerdown', e => {
    if (drag || state === 'over') return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    startIfReady();
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const release = e => { if (drag && e.pointerId === drag.id) drag = null; };
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);

  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  document.addEventListener('keydown', e => {
    if (!ARROWS[e.key] || $('result').open || $('help').open) return;
    e.preventDefault();
    keys.add(e.key);
    if (state !== 'over') startIfReady();
  });
  document.addEventListener('keyup', e => { keys.delete(e.key); });
  addEventListener('blur', () => { keys.clear(); });

  // ---------- 体感操作（通过右上角按钮开关） ----------
  // 将开启后收到的首次姿态视为水平基准，基于相对倾角倾斜煎锅（假设竖屏握持）
  let gyroOn = false, gyroSeen = false, gyroBase = null, gyroX = 0, gyroY = 0;
  function onOrient(e){
    if (e.beta == null || e.gamma == null) return;
    gyroSeen = true;
    if (!gyroBase) gyroBase = { lr: e.gamma, fb: e.beta };
    // 右侧压低则向右流，顶部前倾则向深处流
    gyroX = (e.gamma - gyroBase.lr) / GYRO_FULL;
    gyroY = (e.beta - gyroBase.fb) / GYRO_FULL;
  }
  function showGyro(){ $('gyro').setAttribute('aria-pressed', String(gyroOn)); }
  function gyroOff(){
    removeEventListener('deviceorientation', onOrient);
    gyroOn = false; gyroX = gyroY = 0;
    showGyro();
  }
  async function gyroOnStart(){
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    // iPhone 需要在点击按钮时主动请求传感器权限
    if (typeof DOE.requestPermission === 'function'){
      try { if (await DOE.requestPermission() !== 'granted') return; } catch (e) { return; }
    }
    gyroBase = null; gyroSeen = false; gyroX = gyroY = 0;
    addEventListener('deviceorientation', onOrient);
    gyroOn = true;
    showGyro();
    // 若设备无倾角数据（如电脑端）则自动关闭
    setTimeout(() => { if (gyroOn && !gyroSeen) gyroOff(); }, GYRO_WAIT * 1000);
  }
  $('gyro').addEventListener('click', () => { if (gyroOn) gyroOff(); else gyroOnStart(); });

  function targetTilt(){
    if (state === 'clear' || state === 'over') return [0, 0];
    let x = 0, y = 0;
    if (drag){
      x = (drag.x - drag.x0) / DRAG_FULL; y = (drag.y - drag.y0) / DRAG_FULL;
    } else if (gyroOn){
      x = gyroX; y = gyroY;
    } else {
      for (const k of keys){ x += ARROWS[k][0]; y += ARROWS[k][1]; }
    }
    const m = Math.hypot(x, y);
    return m > 1 ? [x / m, y / m] : [x, y];
  }

  // 防止 iPhone (Safari) 长按或滑动触发文字选择与放大镜，抢占拖动操作
  document.addEventListener('touchstart', e => { if (e.target === cv) e.preventDefault(); }, { passive:false });
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive:false });
  document.addEventListener('selectstart', e => e.preventDefault());
  document.addEventListener('contextmenu', e => { if (e.target === cv) e.preventDefault(); });

  // ---------- 完工演出 ----------
  // 旋转：倾角方向旋转一周、强度呈正弦起伏，同时斜向扫过一道高光带
  // 切换：完工的煎锅向左滑出，下一口煎锅从右侧滑入（最后一口锅旋转后直接进入结算）
  const easeIn = u => u * u, easeOut = u => 1 - (1 - u) * (1 - u);
  function updateFx(dt){
    fxT += dt;
    if (fxT < FX_SWIRL){
      // 从涂完时的倾角方向开始旋转，并在前 FX_BLEND 比例时间内平滑衔接该倾角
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
    if (!snapDone){ snapDone = true; snapReq = true; }
    if (state === 'over'){
      if (fxT >= FX_SWIRL + RESULT_DELAY && !fxSwitched){ fxSwitched = true; showResult(); }
      return;
    }
    const t = fxT - FX_SWIRL;
    if (t < FX_OUT){
      panRoot.position.x = -FX_SLIDE * easeIn(t / FX_OUT);
    } else if (t < FX_OUT + FX_IN){
      if (!fxSwitched){ fxSwitched = true; setPan(panIdx + 1); }
      panRoot.position.x = FX_SLIDE * (1 - easeOut((t - FX_OUT) / FX_IN));
    } else {
      panRoot.position.x = 0;
      state = 'playing';
      runStart = performance.now();
    }
  }

  // ---------- 主循环 ----------
  let last = performance.now();
  function loop(now){
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;

    // 体感模式下，首次明显倾斜时开始计时
    if (gyroOn && state === 'ready' && Math.hypot(gyroX, gyroY) > GYRO_START) startIfReady();
    const [gx, gy] = targetTilt();
    const f = 1 - Math.exp(-TILT_FOLLOW * dt);
    tiltX += (gx - tiltX) * f;
    tiltY += (gy - tiltY) * f;

    if (state === 'playing'){
      // 油滴按固定时间步长更新，并将本帧移动轨迹涂抹为油膜
      const before = drops.map(d => [d.x, d.y]);
      acc += dt;
      while (acc >= STEP){ stepDrops(STEP); acc -= STEP; }
      drops.forEach((d, i) => wet(before[i][0], before[i][1], d.x, d.y));
      if (!hintSince && painted / pan().insideCount >= HINT_FROM) hintSince = performance.now();
      if (painted >= pan().insideCount) panDone();
      updateHud();
    } else if (state === 'clear' || state === 'over'){
      updateFx(dt);
    }
    render();
    requestAnimationFrame(loop);
  }

  resize();
  addEventListener('resize', resize);
  reset();
  requestAnimationFrame(loop);
})();
