// 앱은 웹(https://kjm78448.github.io/360-web/)의 최신 화면을 불러옴.
// 앱 안에는 인터넷이 안 될 때 보여줄 offline.html 과 예비용 index.html 만 넣음.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..'),www=path.join(__dirname,'..','www');
fs.mkdirSync(www,{recursive:true});
for(const f of ['index.html','og.png','card2.png'])fs.copyFileSync(path.join(root,f),path.join(www,f));
fs.writeFileSync(path.join(www,'offline.html'),`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Here, I am</title><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0b1d2a;color:#fff;font-family:sans-serif;text-align:center}
b{display:inline-block;background:#e62429;padding:6px 12px;border-radius:6px;font-size:22px}button{margin-top:18px;font-size:17px;padding:12px 22px;border:0;border-radius:12px;background:#2ee6a6;color:#04231a;font-weight:700}</style></head>
<body><div><b>HERE, I AM</b><p>인터넷에 연결되어 있지 않아요.<br>연결을 확인한 뒤 다시 시도해 주세요.</p><button onclick="location.href='https://kjm78448.github.io/360-web/'">다시 시도</button></div></body></html>`);
console.log('copied web files to www');
