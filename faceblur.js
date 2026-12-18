// 얼굴 흐리게: 올리기 전에 폰 안에서 얼굴을 찾아 흐리게 만든 사본을 만든다.
// 원본은 폰에 그대로 두고, 이 사본만 서버에 올린다. (서버로 원본이 나가지 않음)
// 얼굴 찾기: Google MediaPipe Face Detector (vendor/mediapipe, 이 사이트에서 직접 내려받음)
const BASE = new URL('vendor/mediapipe/', import.meta.url).href;
let detP = null;

async function loadDet() {
  const mp = await import(BASE + 'vision_bundle.mjs');
  const fs = await mp.FilesetResolver.forVisionTasks(BASE + 'wasm');
  const mk = (file, conf) => mp.FaceDetector.createFromOptions(fs, {
    baseOptions: { modelAssetPath: BASE + file, delegate: 'CPU' },
    runningMode: 'IMAGE', minDetectionConfidence: conf, minSuppressionThreshold: 0.3,
  });
  // near: 가까운 얼굴(약 2m 이내)에 강함 → 화면 전체에만 씀(조각에 쓰면 엉뚱한 곳을 얼굴로 착각)
  // far: 멀고 작은 얼굴용 → 화면 전체 + 조각
  const [near, far] = await Promise.all([mk('face_short.tflite', 0.6), mk('face_full.tflite', 0.5)]);
  return { near, far };
}
export function prepare() { if (!detP) detP = loadDet().catch(e => { detP = null; throw e }); return detP; }

// 영역(sx,sy,sw,sh)을 작업 캔버스에 옮겨 얼굴을 찾고, 원래 좌표로 돌려준다
const work = document.createElement('canvas');
const wctx = work.getContext('2d', { willReadFrequently: true });
function detectIn(det, src, sx, sy, sw, sh, size) {
  const k = size / Math.max(sw, sh);
  work.width = Math.max(1, Math.round(sw * k)); work.height = Math.max(1, Math.round(sh * k));
  wctx.drawImage(src, sx, sy, sw, sh, 0, 0, work.width, work.height);
  const r = det.detect(work);
  return (r.detections || []).map(d => {
    const b = d.boundingBox;
    return { x: sx + b.originX / k, y: sy + b.originY / k, w: b.width / k, h: b.height / k, s: d.categories?.[0]?.score || 0 };
  }).filter(b => b.w > 2 && b.h > 2);
}
// 화면을 겹치게 나눈 조각들(작은 얼굴을 크게 보려고)
function tiles(W, H, n) {
  const t = Math.round(Math.min(W, H) / n * 1.35), out = [];
  const cols = Math.max(1, Math.ceil((W - t) / (t * 0.75)) + 1), rows = Math.max(1, Math.ceil((H - t) / (t * 0.75)) + 1);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = cols === 1 ? 0 : Math.round((W - t) * c / (cols - 1)), y = rows === 1 ? 0 : Math.round((H - t) * r / (rows - 1));
    out.push([Math.max(0, x), Math.max(0, y), Math.min(t, W), Math.min(t, H)]);
  }
  return out;
}
const iou = (a, b) => {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y), x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  const i = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return i / Math.min(a.w * a.h, b.w * b.h);
};
function merge(list) {
  const out = [];
  for (const b of list.sort((p, q) => q.w * q.h - p.w * p.h)) if (!out.some(o => iou(o, b) > 0.4)) out.push(b);
  return out;
}

const small = document.createElement('canvas'), sctx = small.getContext('2d');
// 블러 세기: r = 얼굴 너비 대비 흐림 반경(클수록 강하게), sx·sy = 얼굴 상자 대비 가리는 타원 크기
export const LEVEL = { r: 0.09, sx: 1.6, sy: 1.85 };
const FILTER_OK = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
const patch = document.createElement('canvas'), pctx = patch.getContext('2d');
// 얼굴 자리를 부드럽게 흐리게(가장자리는 자연스럽게 번지도록). 타원 모양, 머리카락까지 조금.
function blurBox(ctx, b, W, H) {
  const cx = b.x + b.w / 2, cy = b.y + b.h * 0.45, w = b.w * LEVEL.sx, h = b.h * LEVEL.sy;
  const x = Math.max(0, Math.floor(cx - w / 2)), y = Math.max(0, Math.floor(cy - h / 2)), x2 = Math.min(W, Math.ceil(cx + w / 2)), y2 = Math.min(H, Math.ceil(cy + h / 2));
  const bw = x2 - x, bh = y2 - y; if (bw < 2 || bh < 2) return;
  const r = Math.max(2, b.w * LEVEL.r);
  patch.width = bw; patch.height = bh;
  pctx.save();
  if (FILTER_OK) {
    // 주변을 조금 더 가져와 흐려야 가장자리가 비지 않음
    const p = Math.ceil(r * 2), sx0 = Math.max(0, x - p), sy0 = Math.max(0, y - p), sx1 = Math.min(W, x2 + p), sy1 = Math.min(H, y2 + p);
    pctx.filter = `blur(${r.toFixed(1)}px)`;
    pctx.drawImage(ctx.canvas, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0 - x, sy0 - y, sx1 - sx0, sy1 - sy0);
    pctx.filter = 'none';
  } else {
    // filter 미지원 브라우저: 작게 줄였다 키우기
    const n = Math.max(4, Math.round(bw / (r * 1.6)));
    small.width = n; small.height = Math.max(3, Math.round(n * bh / bw));
    sctx.imageSmoothingEnabled = pctx.imageSmoothingEnabled = true;
    sctx.drawImage(ctx.canvas, x, y, bw, bh, 0, 0, small.width, small.height);
    pctx.drawImage(small, 0, 0, small.width, small.height, 0, 0, bw, bh);
  }
  // 타원 마스크(안쪽 80%는 완전히, 바깥은 서서히)
  pctx.globalCompositeOperation = 'destination-in';
  pctx.translate(cx - x, cy - y); pctx.scale(w / 2, h / 2);
  const g = pctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  pctx.fillStyle = g; pctx.fillRect(-1, -1, 2, 2);
  pctx.restore();
  ctx.drawImage(patch, x, y);
}
function thumbOf(cv) {
  const s = Math.min(cv.width, cv.height), t = document.createElement('canvas'); t.width = t.height = 200;
  t.getContext('2d').drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, 200, 200);
  return t.toDataURL('image/jpeg', 0.75);
}

// 사진: 시간 제약이 없으니 전체 + 두 크기의 조각으로 꼼꼼히 찾는다
export async function blurPhoto(blob, onProg) {
  const d = await prepare();
  const bmp = await createImageBitmap(blob);
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
  const ctx = cv.getContext('2d'); ctx.drawImage(bmp, 0, 0); bmp.close && bmp.close();
  const W = cv.width, H = cv.height;
  const src = document.createElement('canvas'); src.width = W; src.height = H; src.getContext('2d').drawImage(cv, 0, 0);
  let boxes = [...detectIn(d.near, src, 0, 0, W, H, 640), ...detectIn(d.far, src, 0, 0, W, H, 640)];
  const ts = [...tiles(W, H, 2), ...tiles(W, H, 3)];
  for (let i = 0; i < ts.length; i++) {
    const [x, y, w, h] = ts[i]; boxes.push(...detectIn(d.far, src, x, y, w, h, 384));
    onProg && onProg((i + 1) / ts.length, cv);
    await new Promise(r => setTimeout(r, 0));
  }
  boxes = merge(boxes);
  for (const b of boxes) blurBox(ctx, b, W, H);
  let q = 0.9, out;
  do { out = await new Promise(r => cv.toBlob(r, 'image/jpeg', q)); q -= 0.1; } while (out.size > 1.8 * 1048576 && q > 0.4);
  return { blob: out, mime: 'image/jpeg', size: out.size, thumb: thumbOf(cv), faces: boxes.length, canvas: cv };
}

// 영상: 두 번 재생한다.
//  1) 얼굴 찾기: 재생하면서 가능한 만큼 자주 얼굴을 찾아 시간별 위치를 기록(같은 사람은 하나의 흐름으로 묶음)
//  2) 흐리게 만들기: 다시 재생하며 매 프레임 기록 사이를 이어 붙인 위치에 블러를 그려 새로 녹화(소리 포함)
// 그래서 결과 영상은 끊김 없이 원래 프레임 수 그대로이고, 처리 시간은 영상 길이의 약 2배.
const HOLD = 0.5, GAP = 1.5; // 처음·끝 앞뒤로 더 가리는 시간, 이 안의 끊김은 이어서 가림
function openVideo(url) {
  const v = document.createElement('video'); v.src = url; v.playsInline = true; v.preload = 'auto';
  return new Promise((res, rej) => { v.onloadedmetadata = () => res(v); v.onerror = () => rej(new Error('영상을 열 수 없어요')); });
}
async function fixDur(v) {
  // 녹화로 만든 webm은 길이를 모를 때가 있어 끝까지 한 번 찾아봄
  if (!isFinite(v.duration)) { v.currentTime = 1e9; await new Promise(r => v.ondurationchange = r); v.currentTime = 0; await new Promise(r => v.onseeked = r); }
  return isFinite(v.duration) ? v.duration : 30;
}
function eachFrame(v, fn) {
  const rvfc = 'requestVideoFrameCallback' in v;
  return new Promise(async (res, rej) => {
    let stop = false; v.onended = () => { stop = true; res(); };
    const loop = (_, meta) => { if (stop) return; try { fn(meta && meta.mediaTime != null ? meta.mediaTime : v.currentTime); } catch (e) { stop = true; rej(e); return; } rvfc ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(() => loop()); };
    try { await v.play(); } catch (e) { rej(e); return; }
    rvfc ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(() => loop());
  });
}
function boxAt(tr, t) {
  const k = tr.keys;
  if (t < k[0].t - HOLD || t > k[k.length - 1].t + HOLD) return null;
  if (t <= k[0].t) return k[0]; if (t >= k[k.length - 1].t) return k[k.length - 1];
  let i = 1; while (k[i].t < t) i++;
  const a = k[i - 1], b = k[i];
  if (b.t - a.t > GAP) return t - a.t <= HOLD ? a : (b.t - t <= HOLD ? b : null);
  const f = (t - a.t) / (b.t - a.t);
  // 두 위치를 잇고, 사이에서는 조금 더 넉넉히
  const w = a.w + (b.w - a.w) * f, h = a.h + (b.h - a.h) * f, pad = 1 + 0.25 * Math.min(1, (b.t - a.t) / GAP);
  const cx = a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * f, cy = a.y + a.h / 2 + (b.y + b.h / 2 - a.y - a.h / 2) * f;
  return { x: cx - w * pad / 2, y: cy - h * pad / 2, w: w * pad, h: h * pad };
}
export async function blurVideo(blob, mimeType, onProg) {
  const d = await prepare();
  const url = URL.createObjectURL(blob);
  try {
    // ---- 1) 얼굴 찾기 ----
    let v = await openVideo(url); v.muted = true;
    const dur = await fixDur(v);
    let W = v.videoWidth, H = v.videoHeight; const k = Math.min(1, 1920 / Math.max(W, H)); W = Math.round(W * k / 2) * 2; H = Math.round(H * k / 2) * 2;
    const src = document.createElement('canvas'); src.width = W; src.height = H; const srcx = src.getContext('2d');
    const ts = [...tiles(W, H, 2), ...tiles(W, H, 3)];
    const tracks = []; let ti = 0, n = 0, cost = 0;
    await eachFrame(v, t => {
      const t0 = performance.now();
      srcx.drawImage(v, 0, 0, W, H);
      let found = [...detectIn(d.near, src, 0, 0, W, H, 512), ...detectIn(d.far, src, 0, 0, W, H, 512)];
      for (let j = 0; j < 2; j++) { const [x, y, w, h] = ts[ti++ % ts.length]; found.push(...detectIn(d.far, src, x, y, w, h, 320)); }
      for (const b of merge(found)) {
        const key = { t, x: b.x, y: b.y, w: b.w, h: b.h };
        const m = tracks.find(tr => { const l = tr.keys[tr.keys.length - 1]; return l.t < t && t - l.t <= GAP && (iou(l, b) > 0.15 || Math.hypot(l.x + l.w / 2 - b.x - b.w / 2, l.y + l.h / 2 - b.y - b.h / 2) < Math.max(l.w, b.w) * 1.2); });
        if (m) m.keys.push(key); else tracks.push({ keys: [key] });
      }
      cost = cost * 0.8 + (performance.now() - t0) * 0.2; n++;
      onProg && onProg(Math.min(1, t / dur), src, 'find');
    });
    v.removeAttribute('src'); v.load();
    // ---- 2) 흐리게 만들어 다시 녹화 ----
    v = await openVideo(url); await fixDur(v);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const stream = cv.captureStream(30);
    // 소리는 WebAudio로 받아서(스피커로는 안 나옴) 새 영상에 넣는다
    let ac = null;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const s = ac.createMediaElementSource(v), dst = ac.createMediaStreamDestination(); s.connect(dst);
      dst.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      if (ac.state === 'suspended') await ac.resume();
    } catch (e) { v.muted = true; }
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 5e6 } : { videoBitsPerSecond: 5e6 });
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    let thumb = '';
    const draw = t => {
      ctx.drawImage(v, 0, 0, W, H);
      for (const tr of tracks) { const b = boxAt(tr, t); if (b) blurBox(ctx, b, W, H); }
      if (!thumb && t >= 0.4) thumb = thumbOf(cv);
      onProg && onProg(Math.min(1, t / dur), cv, 'blur');
    };
    rec.start(1000);
    await eachFrame(v, draw);
    draw(dur);
    await new Promise(r => setTimeout(r, 120));
    rec.stop(); await done;
    stream.getTracks().forEach(t => t.stop()); if (ac) ac.close();
    const type = rec.mimeType || mimeType || 'video/webm';
    const out = new Blob(chunks, { type });
    return { blob: out, mime: type, size: out.size, thumb: thumb || thumbOf(cv), faces: tracks.length, canvas: cv, frames: n, cost };
  } finally { URL.revokeObjectURL(url); }
}
