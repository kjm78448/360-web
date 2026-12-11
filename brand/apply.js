// 브랜드 이름·로고를 웹·앱·정책 페이지에 한 번에 반영해요.  사용법: node brand/apply.js
// 1) brand/brand.json (이름) 또는 brand/symbol.js (모양)를 고친 뒤 실행
// 2) 이미지까지 바꾸려면 이어서 node brand/render.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { B, logoHTML } = require('./symbol.js');
const appliedPath = path.join(__dirname, 'applied.json');
const old = JSON.parse(fs.readFileSync(appliedPath, 'utf8'));
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const wr = (f, s) => { fs.writeFileSync(path.join(root, f), s); console.log('  고침:', f); };
const esc = s => s.replace(/[\\']/g, m => '\\' + m);
const swap = (s, a, b) => (a && a !== b ? s.split(a).join(b) : s);

// index.html: 브랜드 블록, 첫 화면 로고, 탭 제목, 링크 미리보기 제목
let s = rd('index.html');
s = s.replace(/\/\*BRAND\*\/[\s\S]*?\/\*\/BRAND\*\//, `/*BRAND*/const BRAND={ko:'${esc(B.ko)}',en:'${esc(B.en)}'};const LOGO='${logoHTML()}';/*/BRAND*/`);
s = s.replace(/<!--BRAND-LOGO-->[\s\S]*?<!--\/BRAND-LOGO-->/, `<!--BRAND-LOGO-->${logoHTML()}<!--/BRAND-LOGO-->`);
s = s.replace(/<title>[^<]*<\/title>/, `<title>${B.appName}</title>`);
s = s.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${B.appName}">`);
wr('index.html', s);

// 정책 페이지·오프라인 화면: 예전 이름을 새 이름으로
for (const f of ['privacy.html', 'delete-account.html', 'app/scripts/copy-web.js']) {
  let t = rd(f);
  t = swap(t, old.appName, B.appName);
  t = swap(t, old.appName.toUpperCase(), B.appName.toUpperCase());
  wr(f, t);
}

// 앱 이름 (홈 화면 아이콘 아래 이름) — 바꾸면 앱 업데이트가 필요해요
const cap = JSON.parse(rd('app/capacitor.config.json')); cap.appName = B.appName;
wr('app/capacitor.config.json', JSON.stringify(cap, null, 2) + '\n');
let x = rd('app/android/app/src/main/res/values/strings.xml');
x = x.replace(/(<string name="app_name">)[^<]*(<\/string>)/, `$1${B.appName}$2`).replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, `$1${B.appName}$2`);
wr('app/android/app/src/main/res/values/strings.xml', x);

fs.writeFileSync(appliedPath, JSON.stringify({ appName: B.appName, ko: B.ko, en: B.en }, null, 2) + '\n');
console.log('완료. 이미지도 바꾸려면: node brand/render.js');
