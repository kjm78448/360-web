# Firebase 공유 설정 (약 10분)

1. https://console.firebase.google.com 에서 **프로젝트 추가** (Google 애널리틱스는 꺼도 됨).
2. 왼쪽 아래 **업그레이드 → Blaze** 요금제로 변경하고 결제 계정 연결.
   - Google Cloud 콘솔 **결제 → 예산 및 알림**에서 예산(예: 1,000원)과 알림을 걸어 두기.
3. **빌드 → Authentication → 시작하기 → 로그인 방법 → 익명** 사용 설정.
   - **설정 → 승인된 도메인**에 `kjm78448.github.io` 추가.
4. **빌드 → Firestore Database → 데이터베이스 만들기** (위치: `asia-northeast3` 서울 권장, 프로덕션 모드). 현재 기본 프로젝트의 DB ID는 `movie360`.
   - **규칙** 탭에 `firebase/firestore.rules` 내용을 붙여 넣고 게시.
5. **빌드 → Storage → 시작하기** (위치: `US-CENTRAL1` 등 미국 리전이면 5GB까지 무료).
   - **규칙** 탭에 `firebase/storage.rules` 내용을 붙여 넣고 게시.
6. **프로젝트 설정(톱니) → 일반 → 내 앱 → 웹(</>)** 앱 추가 → 나오는 `firebaseConfig { ... }` 부분을 복사.
7. 휴대폰에서 앱을 열고 **설정 → 영상 공유 (Firebase)** 칸에 붙여 넣고, 표시 이름을 적은 뒤 저장.
   - 다른 사람도 같은 주소를 열고 같은 설정을 붙여 넣으면 서로의 공유 영상이 지도에 보입니다.

`firebaseConfig`의 apiKey는 비밀값이 아니라 프로젝트 식별자라서 공유해도 괜찮고, 실제 접근은 위 규칙으로 막습니다.
