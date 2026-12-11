// 나는여기 심볼(진행 궤도형). 모양을 바꿀 땐 이 파일만 고치면 돼요.
const B = require('./brand.json');
const C = B.colors;
const PIN_DY = 3;
// r=40: 로고·이미지용, r=34: 앱 아이콘용(테두리 안쪽 여백 확보)
// pinDy: 빨간 핀을 아래로 내리는 정도(2026-12-11 지민 요청으로 살짝 내림)
function symbol({ r = 40, sw = 8, guideR = 9.5, guideW = 3.5, dotR = 4.5, bg = C.navy, pinDy = PIN_DY } = {}) {
  const geo = r === 40
    ? { dash: '212 39', prog: '178 73.3', arrow: '40.6,10.1 29.4,7.7 35.6,20.3',
        pin: 'M50 24 C40 24 33 31.5 33 41 C33 53 50 70 50 70 C50 70 67 53 67 41 C67 31.5 60 24 50 24 Z', tri: '45.5,34.5 45.5,47.5 56.5,41' }
    : { dash: '180 34', prog: '151.3 62.3', arrow: '42.2,15.8 31.6,13.9 37.6,25.4',
        pin: 'M50 30 C42 30 36.5 36 36.5 43.5 C36.5 53 50 66 50 66 C50 66 63.5 53 63.5 43.5 C63.5 36 58 30 50 30 Z', tri: '46,37.5 46,49.5 56.5,43.5' };
  const a = 195 * Math.PI / 180, gx = (50 + r * Math.cos(a)).toFixed(1), gy = (50 + r * Math.sin(a)).toFixed(1);
  return `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${C.mint}" stroke-opacity=".35" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${geo.dash}" transform="rotate(-60 50 50)"/>`
    + `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${C.mint}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${geo.prog}" transform="rotate(-60 50 50)"/>`
    + `<polygon points="${geo.arrow}" fill="${C.mint}" stroke="${C.mint}" stroke-width="3" stroke-linejoin="round"/>`
    + `<g transform="translate(0 ${pinDy})"><path d="${geo.pin}" fill="${C.coral}"/>`
    + `<polygon points="${geo.tri}" fill="${bg}" stroke="${bg}" stroke-width="1.5" stroke-linejoin="round"/></g>`
    + `<circle cx="${gx}" cy="${gy}" r="${guideR}" fill="${bg}" stroke="${C.mint}" stroke-width="${guideW}"/><circle cx="${gx}" cy="${gy}" r="${dotR}" fill="${C.mint}"/>`;
}
// 영문 줄: 'Hello!'(코랄, 조금 굵게) + 'Here, I am'(민트). 2026-12-12 지민 B시안
function enHTML(style = true) {
  if (!B.greet) return B.en;
  return style ? `<i style="font-style:normal;font-weight:600;color:${C.coral}">${B.greet}</i> ${B.en}` : `<i>${B.greet}</i> ${B.en}`;
}
// 웹 화면 왼쪽 위 등에 쓰는 가로형 로고 HTML (CSS 클래스 .ci 는 index.html 에 있어요)
function logoHTML() {
  return `<span class="ci"><svg class="ciS" viewBox="0 0 100 100" aria-hidden="true">${symbol()}</svg><span class="ciT"><b>${B.ko}</b><small>${enHTML(false)}</small></span></span>`;
}
module.exports = { B, C, symbol, logoHTML, enHTML };
