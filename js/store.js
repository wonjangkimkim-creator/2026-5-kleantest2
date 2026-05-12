/* ============================================================
   Store: 데이터 저장소
   - Firebase 연결되어 있으면 Realtime DB 사용 (실시간 동기화)
   - 아니면 LocalStorage 사용 (단일 기기 동작)
   - 둘 다 동일한 인터페이스로 사용 가능
   ============================================================ */

const Store = (function() {
  // 데이터 캐시 (메모리)
  const state = {
    students: [],     // 학생 명단 (정적 데이터)
    tests: {},        // 시험 문항 (정적 데이터)
    scores: {},       // { "S{code}": { "중1": 85, "중2": null, ... } }
    wrongs: {},       // { "S{code}_{grade}": [1, 3, 5, ...] }
    feedbacks: {},    // { "S{code}_{grade}": "선생님 코멘트..." } - 레거시
    absent: {},       // { "S{code}_{grade}": true } 결시 표시
    comments: {},     // { "S{code}_{grade}": "학부모님께 전달하는 종합 진단 (수정 가능)" }
    studentMsgs: {},  // { "S{code}_{grade}": "학생에게 주는 피드백 (수정 가능)" }
  };
  
  const listeners = new Set();
  let ready = false;
  let onlineFlag = false;

  function notify() {
    listeners.forEach(fn => { try { fn(); } catch(e){ console.error(e); } });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  // ============ 로컬스토리지 (오프라인) ============
  const LS_KEY = 'cleantest_2026_05';
  function loadLS() {
    try {
      const s = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      state.scores = s.scores || {};
      state.wrongs = s.wrongs || {};
      state.feedbacks = s.feedbacks || {};
      state.absent = s.absent || {};
      state.comments = s.comments || {};
      state.studentMsgs = s.studentMsgs || {};
    } catch(e) { console.error('LS load error', e); }
  }
  function saveLS() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        scores: state.scores,
        wrongs: state.wrongs,
        feedbacks: state.feedbacks,
        absent: state.absent,
        comments: state.comments,
        studentMsgs: state.studentMsgs
      }));
    } catch(e) { console.error('LS save error', e); }
  }

  // ============ Firebase 연동 ============
  function bindFirebase() {
    const db = window.FB_DB;
    const rootRef = db.ref('cleantest/2026_05');

    // 실시간 구독
    rootRef.on('value', (snap) => {
      const v = snap.val() || {};
      state.scores = v.scores || {};
      state.wrongs = v.wrongs || {};
      state.feedbacks = v.feedbacks || {};
      state.absent = v.absent || {};
      state.comments = v.comments || {};
      state.studentMsgs = v.studentMsgs || {};
      onlineFlag = true;
      ready = true;
      notify();
    }, (err) => {
      console.error('Firebase read error:', err);
      onlineFlag = false;
      notify();
    });

    // 연결 상태
    db.ref('.info/connected').on('value', (snap) => {
      onlineFlag = !!snap.val();
      notify();
    });

    return {
      setScore: (key, val) => rootRef.child('scores/' + key).set(val),
      removeScore: (key) => rootRef.child('scores/' + key).remove(),
      setWrong: (key, arr) => rootRef.child('wrongs/' + key).set(arr),
      setFeedback: (key, val) => rootRef.child('feedbacks/' + key).set(val),
      setAbsent: (key, val) => rootRef.child('absent/' + key).set(val ? true : null),
      setComment: (key, val) => rootRef.child('comments/' + key).set(val),
      setStudentMsg: (key, val) => rootRef.child('studentMsgs/' + key).set(val),
    };
  }

  let fbActions = null;

  // ============ 정적 데이터 로드 ============
  async function loadStatic() {
    // 1순위: 임베드된 데이터 (file:// 프로토콜 호환)
    if (window.EMBEDDED_DATA) {
      state.students = window.EMBEDDED_DATA.students.students;
      state.teachers = window.EMBEDDED_DATA.students.teachers;
      state.tests = window.EMBEDDED_DATA.tests;
      return;
    }
    // 2순위: fetch로 JSON 로드 (http:// 서버 환경)
    const [s, t] = await Promise.all([
      fetch('data/students.json').then(r => r.json()),
      fetch('data/tests.json').then(r => r.json())
    ]);
    state.students = s.students;
    state.teachers = s.teachers;
    state.tests = t;
  }

  // ============ 초기화 ============
  async function init() {
    await loadStatic();
    
    if (window.FB_CONFIGURED) {
      fbActions = bindFirebase();
      // 첫 데이터 도착까지 잠시 대기
      await new Promise(res => {
        const t = setTimeout(res, 1200);
        const off = subscribe(() => { if (ready) { clearTimeout(t); off(); res(); } });
      });
    } else {
      loadLS();
      ready = true;
      onlineFlag = false;
      notify();
    }
  }

  // ============ 공개 메서드 ============
  
  // 점수 설정 (grade는 "중1"/"중2"/"중3")
  function setScore(studentCode, grade, score) {
    const key = `S${studentCode}__${grade}`;
    if (score === null || score === undefined || score === '') {
      delete state.scores[key];
      if (fbActions) fbActions.removeScore(key); else saveLS();
    } else {
      state.scores[key] = Number(score);
      if (fbActions) fbActions.setScore(key, Number(score)); else saveLS();
    }
    notify();
  }
  
  function getScore(studentCode, grade) {
    return state.scores[`S${studentCode}__${grade}`];
  }

  // 결시 처리
  function setAbsent(studentCode, grade, flag) {
    const key = `S${studentCode}__${grade}`;
    if (flag) {
      state.absent[key] = true;
      if (fbActions) fbActions.setAbsent(key, true); else saveLS();
    } else {
      delete state.absent[key];
      if (fbActions) fbActions.setAbsent(key, false); else saveLS();
    }
    notify();
  }
  function isAbsent(studentCode, grade) {
    return !!state.absent[`S${studentCode}__${grade}`];
  }

  // 오답 문항 설정
  function setWrongList(studentCode, grade, arr) {
    const key = `S${studentCode}__${grade}`;
    state.wrongs[key] = arr.slice().sort((a,b)=>a-b);
    if (fbActions) fbActions.setWrong(key, state.wrongs[key]); else saveLS();
    notify();
  }
  function getWrongList(studentCode, grade) {
    return state.wrongs[`S${studentCode}__${grade}`] || [];
  }

  // 피드백
  function setFeedback(studentCode, grade, text) {
    const key = `S${studentCode}__${grade}`;
    state.feedbacks[key] = text;
    if (fbActions) fbActions.setFeedback(key, text); else saveLS();
    notify();
  }
  function getFeedback(studentCode, grade) {
    return state.feedbacks[`S${studentCode}__${grade}`] || '';
  }

  // 종합진단 코멘트 (수정 가능)
  function setComment(studentCode, grade, text) {
    const key = `S${studentCode}__${grade}`;
    state.comments[key] = text;
    if (fbActions) fbActions.setComment(key, text); else saveLS();
    notify();
  }
  function getComment(studentCode, grade) {
    return state.comments[`S${studentCode}__${grade}`] || '';
  }

  // 학생에게 주는 메시지 (수정 가능)
  function setStudentMsg(studentCode, grade, text) {
    const key = `S${studentCode}__${grade}`;
    state.studentMsgs[key] = text;
    if (fbActions) fbActions.setStudentMsg(key, text); else saveLS();
    notify();
  }
  function getStudentMsg(studentCode, grade) {
    return state.studentMsgs[`S${studentCode}__${grade}`] || '';
  }

  // 학년 헬퍼
  function gradeKey(gradeNum) {
    return `중${gradeNum}`;
  }

  // 학년별 통계
  function gradeStats(gradeNum) {
    const gk = gradeKey(gradeNum);
    const ss = state.students.filter(s => s.grade === gradeNum);
    const scores = [];
    const taken = [];
    let absentCount = 0;
    
    ss.forEach(s => {
      const sc = getScore(s.code, gk);
      if (isAbsent(s.code, gk)) absentCount++;
      else if (typeof sc === 'number') {
        scores.push(sc);
        taken.push({ ...s, score: sc });
      }
    });
    
    const total = ss.length;
    const taken_n = scores.length;
    const avg = taken_n > 0 ? (scores.reduce((a,b)=>a+b,0) / taken_n) : 0;
    const max = taken_n > 0 ? Math.max(...scores) : 0;
    const min = taken_n > 0 ? Math.min(...scores) : 0;
    
    // 순위
    taken.sort((a,b) => b.score - a.score);
    taken.forEach((t, i) => { t.rank = i + 1; });
    
    return {
      total, taken_n, absent_n: absentCount,
      avg: Math.round(avg * 10) / 10,
      max, min,
      ranked: taken,
      pending: total - taken_n - absentCount
    };
  }

  // 특정 학생 순위 (분석 리포트에서는 표시 안 함, 내부 계산용)
  function studentRank(studentCode, gradeNum) {
    const stat = gradeStats(gradeNum);
    const me = stat.ranked.find(t => t.code === studentCode);
    return me ? { rank: me.rank, total: stat.taken_n } : null;
  }

  return {
    init, subscribe,
    get state() { return state; },
    get ready() { return ready; },
    get online() { return onlineFlag; },
    get configured() { return window.FB_CONFIGURED; },
    setScore, getScore,
    setAbsent, isAbsent,
    setWrongList, getWrongList,
    setFeedback, getFeedback,
    setComment, getComment,
    setStudentMsg, getStudentMsg,
    gradeKey, gradeStats, studentRank
  };
})();

window.Store = Store;
