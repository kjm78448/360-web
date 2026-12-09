# 360° 회전 촬영 가이드 (웹 프로토타입)

스마트폰 브라우저에서 현위치 지도 → 360° 회전 촬영 가이드 → 지도 썸네일 재생을 검증하는 단일 파일 웹앱입니다.

- 배포 주소: https://kjm78448.github.io/360-web/
- 저장: 영상은 기기 브라우저의 IndexedDB에만 저장됩니다(서버 없음).
- 지도: 설정에서 Google Maps 키를 넣으면 Google 지도, 없으면 OpenStreetMap.

## 영상 공유 (선택)
Firebase(익명 로그인 + Firestore + Storage)로 "모두에게 공유"한 영상을 다른 사람 지도에도 보여 줍니다. 설정 방법은 [FIREBASE_SETUP.md](FIREBASE_SETUP.md).
