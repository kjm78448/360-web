// 저장소 루트의 웹앱 파일을 앱(www)으로 복사. 웹과 앱이 같은 index.html 을 씀.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','..'),www=path.join(__dirname,'..','www');
fs.mkdirSync(www,{recursive:true});
for(const f of ['index.html','og.png','card.png'])fs.copyFileSync(path.join(root,f),path.join(www,f));
console.log('copied web files to www');
