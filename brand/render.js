// 아이콘·시작 화면·공유 이미지·스토어 이미지를 brand.json / symbol.js 로 다시 그려요.
// 사용법: node brand/render.js   (Playwright 크로미움 필요, 한글 굵은 서체는 npm에서 자동으로 받아요)
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const { B, C, symbol, enHTML } = require('./symbol.js');
const root = path.join(__dirname, '..'), R = path.join(root, 'app/android/app/src/main/res') + '/';
const cache = path.join(__dirname, '.cache');

function fonts() {
  const dir = path.join(cache, 'package/files/');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(cache, { recursive: true });
    execSync('npm pack @fontsource/noto-sans-kr@5 --silent', { cwd: cache });
    const tgz = fs.readdirSync(cache).find(f => f.endsWith('.tgz'));
    execSync(`tar xzf ${tgz}`, { cwd: cache });
  }
  const ff = w => ['korean', 'latin'].map(sub => `@font-face{font-family:NK;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(dir + `noto-sans-kr-${sub}-${w}-normal.woff2`).toString('base64')}) format('woff2')}`).join('');
  return '<style>' + ff(400) + ff(600) + ff(800) + '</style>';
}
const svg = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="100%" height="100%">${inner}</svg>`;
const sym34 = symbol({ r: 34, sw: 7, guideR: 8, guideW: 3, dotR: 3.8 });
const G = `<g transform="translate(54 54) scale(.86) translate(-50 -50)">${sym34}</g>`;
// 안드로이드 적응형 아이콘은 런처가 가운데 72/108만 보여 주므로 심볼을 더 작게(2026-12-11 지민: 여백 보통 A안)
const GFG = `<g transform="translate(54 54) scale(.64) translate(-50 -50)">${sym34}</g>`;
const K = {
  fg: svg(GFG),
  sq: svg(`<rect width="108" height="108" rx="22" fill="${C.navy}"/>${G}`),
  round: svg(`<circle cx="54" cy="54" r="54" fill="${C.navy}"/>${G}`),
  full: svg(`<rect width="108" height="108" fill="${C.navy}"/>${G}`),
};
const logo100 = (bg = C.navy) => `<svg viewBox="0 0 100 100" width="100%" height="100%">${symbol({ sw: 6, guideR: 7.5, guideW: 2.6, dotR: 3.6, bg })}</svg>`;

(async () => {
  const FONTS = fonts();
  const b = await chromium.launch(); const p = await b.newPage();
  async function shot(html, w, h, out, transparent) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:${transparent ? 'transparent' : C.navy};font-family:NK,sans-serif">${FONTS}${html}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: out, omitBackground: !!transparent }); console.log('  그림:', path.relative(root, out));
  }
  const box = (k, n) => `<div style="width:${n}px;height:${n}px">${K[k]}</div>`;
  // 1) 안드로이드 아이콘
  for (const [d, s] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    await shot(box('fg', 108 * s), 108 * s, 108 * s, `${R}mipmap-${d}/ic_launcher_foreground.png`, true);
    await shot(box('sq', 48 * s), 48 * s, 48 * s, `${R}mipmap-${d}/ic_launcher.png`, true);
    await shot(box('round', 48 * s), 48 * s, 48 * s, `${R}mipmap-${d}/ic_launcher_round.png`, true);
  }
  // 2) 앱 시작 화면 (기존 파일 크기 그대로)
  const sizeOf = f => { const x = fs.readFileSync(f); return { w: x.readUInt32BE(16), h: x.readUInt32BE(20) }; };
  for (const dir of fs.readdirSync(R).filter(x => x.startsWith('drawable') && fs.existsSync(R + x + '/splash.png'))) {
    const f = R + dir + '/splash.png', { w, h } = sizeOf(f), m = Math.min(w, h), F = Math.round(m * 0.075);
    await shot(`<div style="width:${w}px;height:${h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(m * 0.02)}px"><div style="width:${Math.round(m * 0.36)}px;height:${Math.round(m * 0.36)}px">${svg(G)}</div><div style="color:#fff;font-weight:800;font-size:${F}px;letter-spacing:-.02em;line-height:1">${B.ko}</div><div style="color:${C.mint};font-weight:400;font-size:${Math.round(F * 0.37)}px;letter-spacing:.06em;margin-top:${Math.round(F * 0.2)}px;white-space:nowrap">${enHTML()}</div></div>`, w, h, f);
  }
  // 3) 웹 아이콘, 스토어 아이콘
  fs.mkdirSync(path.join(__dirname, 'store'), { recursive: true });
  await shot(box('sq', 192), 192, 192, path.join(root, 'icon-192.png'), true);
  await shot(box('full', 180), 180, 180, path.join(root, 'apple-touch-icon.png'));
  await shot(box('full', 512), 512, 512, path.join(__dirname, 'store/icon-512.png'));
  // 4) 카톡 카드·링크 미리보기·스토어 대표 이미지 ('나는여기' 기준으로 아래 문구 가운데 정렬)
  // frame: 카톡 카드처럼 크게 보이는 이미지는 둥근 사각형 판 안에 담아 빈 공간이 덜 보이게 해요.
  const card = (W, H, frame) => { const S = Math.round(H * 0.6), F = Math.round(H * 0.19), T = Math.round(H * 0.052);
    const PANEL = C.panel || '#132B3D';
    const fr = frame ? `<div style="position:absolute;inset:${Math.round(H * 0.07)}px ${Math.round(W * 0.045)}px;border-radius:${Math.round(H * 0.09)}px;background:${PANEL};border:${Math.max(3, Math.round(H * 0.006))}px solid ${C.mint}55"></div>` : '';
    return `<div style="position:relative;width:${W}px;height:${H}px">${fr}<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:${Math.round(H * 0.09)}px"><div style="width:${S}px;height:${S}px;flex:none">${logo100(frame ? PANEL : C.navy)}</div><div style="display:flex;flex-direction:column;align-items:flex-start"><div style="display:inline-grid;justify-items:center"><div style="color:#fff;font-weight:800;font-size:${F}px;letter-spacing:-.02em;line-height:1">${B.ko}</div><div style="color:${C.mint};font-weight:400;font-size:${Math.round(F * .32)}px;letter-spacing:.06em;margin:${Math.round(F * .18)}px -.06em 0 0;line-height:1;white-space:nowrap">${enHTML()}</div><div style="width:0;display:flex;justify-content:center;margin-top:${Math.round(H * 0.07)}px"><span style="white-space:nowrap;color:${C.sub};font-size:${T}px">${B.tagline}</span></div></div><!-- 글자 묶음의 폭(= '나는여기' 위치)을 예전 문구 기준으로 고정 --><div aria-hidden="true" style="visibility:hidden;height:0;overflow:hidden;white-space:nowrap;font-size:${T}px">${B.tagline.replace(/세요$/, '요')}</div></div></div></div>`; };
  for (const [f, W, H, frame] of [[path.join(root, 'card2.png'), 1200, 600, 1], [path.join(root, 'og.png'), 1200, 630, 1], [path.join(root, 'card.png'), 1200, 546], [path.join(__dirname, 'store/feature-1024x500.png'), 1024, 500]])
    await shot(card(W, H, frame), W, H, f);
  await b.close();
  console.log('완료. 카톡이 예전 이미지를 기억하지 않도록 index.html 의 og.png?v= · card2.png?v= 숫자를 하나 올려 주세요.');
})();
