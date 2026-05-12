# 📐 5월 클린테스트 관리 시스템

> 중등 수학 학원의 5월 진단평가(중1·중2·중3)를 관리하고, 학생별 분석 리포트를 자동으로 생성하는 웹 애플리케이션입니다. 정적 HTML/CSS/JavaScript로만 구성되어 있으며, Firebase Realtime Database를 통해 여러 선생님이 실시간으로 데이터를 공유할 수 있습니다.

---

## ✨ 주요 기능

### 1단계 · 점수 입력
- 담당 선생님별로 응시 대상 학생 목록 표시
- 학년 필터·담당 선생님 필터로 빠르게 탐색
- 점수 입력 즉시 자동 저장 (실시간 동기화)
- 결시 처리 기능
- 입력 진행 현황 한눈에 확인

### 2단계 · 평균 · 순위
- 학년별 평균/최고/최저 점수
- 응시·결시·대기 현황
- 학년별 성적 순위 (평균 대비 편차 표시)
- 상위 3등 강조

### 3단계 · 분석 리포트
- 학생 선택 (학년/학교/이름 검색)
- 오답 문항 번호 클릭으로 입력
- **자동 생성되는 분석 리포트**
  - 응시 결과 (점수·평균 비교·정답률)
  - 대단원별 성취도 분석
  - 틀린 문항 상세 (단원·유형·난이도)
  - 종합 진단 및 기말 준비 방향 (난이도·약점 단원 기반 자동 코멘트)
  - 담당 강사 개별 피드백 입력란
- **공유 기능**
  - 🖨 인쇄
  - 🖼 이미지(PNG) 저장
  - 📄 PDF 저장
  - 🔗 링크 복사 (카톡·문자 공유용)

---

## 🚀 빠른 시작

### 1. 로컬에서 실행하기

브라우저로 `index.html`을 바로 열어도 동작합니다. (Firebase 미설정 시 LocalStorage로 동작 → 단일 기기에서만 사용 가능)

```bash
# 또는 간단한 로컬 서버
python3 -m http.server 8000
# → http://localhost:8000 접속
```

### 2. Firebase 실시간 동기화 설정 (선생님들과 공유하려면 필수)

#### ① Firebase 프로젝트 만들기

1. https://console.firebase.google.com 접속
2. **"프로젝트 추가"** → 프로젝트 이름 입력 (예: `cleantest-2026-05`)
3. Google Analytics는 사용하지 않아도 됩니다 → 만들기

#### ② Realtime Database 생성

1. 좌측 메뉴 **"빌드" → "Realtime Database"**
2. **"데이터베이스 만들기"** 클릭
3. 위치는 `asia-southeast1` 또는 `us-central1` 선택
4. 보안 규칙: **"테스트 모드에서 시작"** 선택 (30일 후 만료)

#### ③ 보안 규칙 설정 (학원 내부 공유용)

Realtime Database → **규칙** 탭에서 아래로 변경 후 게시:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

> 외부 공개가 우려된다면 Firebase Authentication을 추가하여 `.auth != null`로 변경하세요.

#### ④ 웹 앱 등록 & 설정 키 복사

1. 좌측 상단 톱니바퀴 ⚙ → **"프로젝트 설정"**
2. **"내 앱"** 섹션 → **`</>` 웹 아이콘** 클릭
3. 앱 닉네임 입력 → 등록
4. 표시되는 `firebaseConfig` 객체의 값을 모두 복사

#### ⑤ `js/firebase-config.js` 파일 수정

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",                       // ← 붙여넣기
  authDomain: "cleantest-2026.firebaseapp.com",
  databaseURL: "https://cleantest-2026-default-rtdb.firebaseio.com",
  projectId: "cleantest-2026",
  storageBucket: "cleantest-2026.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc..."
};
```

저장 후 페이지를 새로고침하면 우측 상단 상태가 **"실시간 동기화"** (초록색)로 바뀝니다.

---

## 🌐 GitHub Pages로 선생님들에게 공유하기

### 옵션 A · GitHub Pages (무료, 간단)

1. GitHub에 새 저장소 생성 (예: `cleantest-2026-05`)
2. 이 폴더 전체를 푸시
   ```bash
   git init
   git add .
   git commit -m "5월 클린테스트 관리 시스템"
   git branch -M main
   git remote add origin https://github.com/[YOUR-ID]/cleantest-2026-05.git
   git push -u origin main
   ```
3. 저장소 페이지 → **Settings → Pages**
4. **Source: Deploy from a branch** → Branch: `main` / folder: `/ (root)` → Save
5. 약 1분 후 `https://[YOUR-ID].github.io/cleantest-2026-05/` 에서 접속 가능
6. 이 주소를 선생님들에게 공유 → 누구나 접속하여 점수 입력 가능

> ⚠️ Firebase 설정을 먼저 완료한 뒤 GitHub에 푸시하세요. Firebase 키가 비어있으면 각자의 LocalStorage에만 저장되어 동기화되지 않습니다.

### 옵션 B · Netlify / Vercel (드래그&드롭)

이 폴더 전체를 https://app.netlify.com/drop 또는 Vercel에 드래그하면 즉시 배포됩니다.

---

## 📂 파일 구조

```
cleantest-app/
├── index.html              # 메인 HTML (SPA 라우팅)
├── README.md               # 이 문서
├── css/
│   └── style.css           # 디자인 시스템 (네이비+골드 톤)
├── js/
│   ├── firebase-config.js  # ⚠ Firebase 키 입력
│   ├── store.js            # 데이터 저장소 (Firebase/LocalStorage)
│   ├── app.js              # 라우터·앱 초기화
│   └── views/
│       ├── home.js         # 홈 (대시보드)
│       ├── scores.js       # 점수 입력
│       ├── rank.js         # 평균·순위
│       └── report.js       # 분석 리포트
└── data/
    ├── students.json       # 학생 명단 (162명)
    └── tests.json          # 시험 문항 (중1: 20문항, 중2: 22문항, 중3: 22문항)
```

---

## 🔄 데이터 업데이트 방법

### 학생 명단 변경
`data/students.json`을 직접 수정합니다. 형식:
```json
{
  "students": [
    {
      "id": "S262865431",
      "code": 262865431,
      "name": "박서인",
      "school": "서일중학교",
      "grade": 2,
      "teacher": "성민주T"
    }
  ],
  "teachers": ["강지성T", "김민재T", ...]
}
```

### 시험 문항 변경
`data/tests.json`을 수정합니다. 배점은 난이도(★1~5)에 비례하여 자동 계산되도록 미리 적용해 두었으며, **합계는 항상 100점**입니다.

### 입력된 점수·오답·피드백 초기화 (다음 달 테스트로 넘어갈 때)
Firebase Console → Realtime Database → `cleantest/2026_05` 노드 삭제

---

## 🎨 디자인 컨셉

- **컬러**: 깊은 네이비(#0E1A2B) + 골드 액센트(#B08542) + 아이보리 배경(#F5F2EC)
- **타이포**: 본문 Noto Sans KR · 제목 Noto Serif KR · 점수/통계 JetBrains Mono
- **분위기**: 수학의 정밀함과 학원의 신뢰감을 표현. 광고적·캐주얼한 요소 배제, 의료/금융 진단서 톤
- **리포트**: 학부모께 그대로 전달 가능한 인쇄용 품격 디자인 (★ 학원 순위는 절대 표시 안 함)

---

## 📋 시험 정보

| 학년 | 문항 수 | 만점 | 시험명 |
|------|---------|------|--------|
| 중1 | 20문항 | 100점 | 5월 중1 클린테스트 |
| 중2 | 22문항 | 100점 | 5월 중2 클린테스트 |
| 중3 | 22문항 | 100점 | 5월 중3 클린테스트 |

- 배점은 난이도(★1~★5)에 비례하여 자동 부여
- 출제 의도: 중간고사 점검 + 기말 준비 방향 진단 (중간 난이도 위주)

---

## ❓ 자주 묻는 질문

**Q. Firebase 없이도 사용할 수 있나요?**
A. 네. 각자 자기 브라우저에 저장(LocalStorage)되어 단일 기기에서만 동작합니다. 학원에서 여러 선생님이 공유하려면 Firebase 설정이 필요합니다.

**Q. 학생 한 명이 두 학년 시험을 동시에 응시할 수 있나요?**
A. 학생 데이터는 학년별로 분리 관리됩니다. 한 학생이 다른 학년 시험에 응시한다면 학생 명단에 별도 행으로 추가하면 됩니다.

**Q. 리포트에 학원 로고를 넣고 싶어요.**
A. `js/views/report.js`의 `renderReportCanvas` 함수에서 `r-mark` 부분을 수정하세요. SVG/이미지로 교체 가능합니다.

**Q. 분석 리포트의 코멘트를 직접 수정하고 싶어요.**
A. 자동 생성된 코멘트는 그대로 두고, 마지막 **"담당 강사 피드백"** 섹션에 자유롭게 입력하시면 됩니다. 저장 버튼을 누르면 동기화됩니다.

---

## 📝 라이센스

학원 내부 사용 목적으로 제작되었습니다.
