/* ============================================================
   Firebase 설정
   ------------------------------------------------------------
   ▶ 사용 방법
   1. https://console.firebase.google.com 접속
   2. "프로젝트 추가" → 이름 입력 (예: cleantest-2026-05)
   3. 좌측 메뉴 "빌드" → "Realtime Database" → "데이터베이스 만들기"
        - 위치: us-central1 (또는 가까운 지역)
        - 보안 규칙: "테스트 모드에서 시작" 선택
   4. 좌측 톱니바퀴 ⚙ → "프로젝트 설정" → "내 앱" → 웹 앱 추가 (</> 아이콘)
   5. 아래 firebaseConfig 객체에 발급받은 값을 그대로 붙여넣기
   ------------------------------------------------------------
   ▶ 보안 규칙 (테스트 기간 종료 후 권장)
      Realtime Database → 규칙 탭에서 아래로 설정
      {
        "rules": {
          ".read": "true",
          ".write": "true"
        }
      }
      (학원 내부 사용이므로 인증 없이 사용. 외부 공개 우려 시
       Firebase Authentication 추가하여 .auth != null 로 강화)
   ============================================================ */

const firebaseConfig = {
  apiKey: "AIzaSyADpxLBw6yS9AbjEUUCMtdnRAnL192g-lY",
  authDomain: "kleantest-8aafd.firebaseapp.com",
  databaseURL: "https://kleantest-8aafd-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "kleantest-8aafd",
  storageBucket: "kleantest-8aafd.firebasestorage.app",
  messagingSenderId: "132979055493",
  appId: "1:132979055493:web:3566df7a0104ba3ab5c2ec"
};
// 설정 완료 여부 자동 감지 (apiKey가 비어 있으면 LocalStorage 모드)
window.FB_CONFIGURED = !!firebaseConfig.apiKey && !!firebaseConfig.databaseURL;

if (window.FB_CONFIGURED) {
  try {
    firebase.initializeApp(firebaseConfig);
    window.FB_DB = firebase.database();
  } catch (e) {
    console.error('Firebase 초기화 실패:', e);
    window.FB_CONFIGURED = false;
  }
}
