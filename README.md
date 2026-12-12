# 360° 회전 촬영 가이드 (웹 프로토타입)

스마트폰 브라우저에서 현위치 지도 → 360° 회전 촬영 가이드 → 지도 썸네일 재생을 검증하는 단일 파일 웹앱입니다.

- 배포 주소: https://hellohereiam.com/ (예전 주소 https://kjm78448.github.io/360-web/ 는 자동으로 넘어감)
- 저장: 영상은 기기 브라우저의 IndexedDB에만 저장됩니다(서버 없음).
- 지도: 설정에서 Google Maps 키를 넣으면 Google 지도, 없으면 OpenStreetMap.

## 영상 공유 (선택)
Firebase(익명 로그인 + Firestore + Storage)로 "모두에게 공유"한 영상을 다른 사람 지도에도 보여 줍니다. 설정 방법은 [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Here, I am 링크
촬영한 영상의 재생 화면에서 "Here, I am 링크 보내기" → 은행/계좌/예금주/메시지 입력 → 카카오톡·문자로 링크 공유.
받는 사람은 `?s=<id>` 링크로 보낸 사람의 위치(지도), 360° 영상, 계좌번호 복사 버튼을 봅니다.
계좌 정보는 Firestore `sends` 컬렉션에 있으며, 규칙상 링크(문서 ID)를 아는 사람만 읽을 수 있고 목록 조회는 막혀 있습니다.

## 회원 · 권한 · 공개 범위 (2026-12-09)
- 구글 로그인 + 회원가입(닉네임, 이름, 생년월일, 성별, 주소지, 직업, 필수 동의). 자동 로그인 선택. 휴대폰 문자 인증은 `REQUIRE_PHONE` 으로 나중에 켤 수 있음.
- 관리자: `ADMIN_UIDS`(앱)와 `firebase/*.rules` 의 `isAdmin()` 목록에 관리자 회원 번호(UID)를 넣음. 관리자만 ⚙ 설정과 전체 영상을 봄.
- 영상 공개 범위: public(지도에 공개) / link(링크 받은 사람만) / private(나만). 내 촬영에서 변경.
- 자동 삭제: 관리자 설정의 기한(일/월) → 영상 문서 `expireAt`. 본인 앱과 관리자 앱이 열릴 때 기한 지난 영상·링크를 서버에서 삭제.
- 계좌번호: AES-GCM 암호문만 Firestore에 저장, 키는 링크의 `k` 파라미터에만 있음.

## 안드로이드 앱 (Capacitor)

- `app/` 폴더: 같은 `index.html`을 앱 안에 넣어 돌림. 패키지 이름 `kr.hereiam.app`.
- `main`에 push하면 GitHub Actions가 APK를 만들어 Releases의 **android-test** 에 `HereIAm-test.apk`로 올림.
- 구글 로그인은 앱에서 기기 기본 로그인 창을 씀. Firebase 콘솔에 안드로이드 앱(kr.hereiam.app, 시험 키 SHA-1 `65:8C:11:86:6A:0B:BB:C4:39:12:5B:D7:90:0E:BB:E4:39:52:AB:73`)을 등록하고 받은 `google-services.json`을 `app/android/app/`에 넣어야 함.
- `app/android/app/test-signing.jks`는 시험용 서명 키(공개). 스토어 출시 때는 비공개 키를 새로 만들 것.
