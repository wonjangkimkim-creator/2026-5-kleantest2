/* ============================================================
   점수 입력 뷰
   - 학년 필터, 담당 선생님 필터
   - 담당 선생님별 블록으로 묶어 표시
   - 점수 입력 즉시 저장 (debounce)
   - 결시 토글
   ============================================================ */
(function() {
  window.Views = window.Views || {};
  const e = (...a) => Util.el(...a);

  // 페이지 상태 (URL hash 또는 localStorage로 유지)
  const ui = {
    gradeFilter: 'all',  // 'all' | 1 | 2 | 3
    teacherFilter: 'all',
  };

  Views.scores = function() {
    const page = e('div', { class: 'page' });

    // ====== 헤더 ======
    page.appendChild(e('div', { class: 'page-head' }, [
      e('div', {}, [
        e('div', { class: 'eyebrow' }, 'STEP 01 · SCORE INPUT'),
        e('h1', { class: 'page-title' }, '점수 입력'),
        e('p', { class: 'page-sub' }, '담당 선생님별로 학생의 점수를 입력하세요. 입력 즉시 모든 사용자에게 동기화됩니다.')
      ]),
      e('div', {}, [
        e('a', { class: 'btn btn-ghost btn-sm', href: '#/rank' }, '평균·순위 보기 →')
      ])
    ]));

    // ====== 필터 ======
    const filterBar = e('div', { class: 'filter-bar' });
    
    // 학년 세그먼트
    const gradeSeg = e('div', { class: 'seg' });
    ['all', 1, 2, 3].forEach(g => {
      const btn = e('button', {
        class: ui.gradeFilter === g ? 'on' : '',
        onclick: () => { ui.gradeFilter = g; refresh(); }
      }, g === 'all' ? '전체 학년' : `중${g}`);
      gradeSeg.appendChild(btn);
    });
    
    // 담당T 셀렉트
    const teacherSel = e('select', {
      style: 'width: auto; min-width: 160px;',
      onchange: (ev) => { ui.teacherFilter = ev.target.value; refresh(); }
    });
    teacherSel.appendChild(e('option', { value: 'all' }, '담당 선생님 전체'));
    Store.state.teachers.forEach(t => {
      const opt = e('option', { value: t }, t);
      if (t === ui.teacherFilter) opt.selected = true;
      teacherSel.appendChild(opt);
    });
    
    filterBar.append(
      e('span', { style: 'font-size: 12.5px; color: var(--c-muted); font-weight: 500; letter-spacing: .05em;' }, '필터'),
      gradeSeg,
      teacherSel
    );
    page.appendChild(filterBar);

    // ====== 본문 컨테이너 ======
    const body = e('div', { id: 'scoreBody' });
    page.appendChild(body);
    
    function refresh() {
      // 필터 버튼 재렌더링
      gradeSeg.querySelectorAll('button').forEach((b, i) => {
        const opts = ['all', 1, 2, 3];
        b.classList.toggle('on', opts[i] === ui.gradeFilter);
      });
      renderBody(body);
    }
    
    renderBody(body);
    return page;
  };

  function renderBody(body) {
    body.innerHTML = '';
    
    // 필터링된 학생 리스트
    let students = Store.state.students.slice();
    if (ui.gradeFilter !== 'all') {
      students = students.filter(s => s.grade === ui.gradeFilter);
    }
    if (ui.teacherFilter !== 'all') {
      students = students.filter(s => s.teacher === ui.teacherFilter);
    }
    
    if (students.length === 0) {
      body.appendChild(e('div', { class: 'empty' }, [
        e('div', { class: 'icon' }, '∅'),
        e('div', { class: 'ttl' }, '해당 조건의 학생이 없습니다'),
        e('div', { class: 'dsc' }, '학년 또는 담당 선생님 필터를 변경해보세요.')
      ]));
      return;
    }
    
    // 담당 선생님별로 묶기 (담당T 순서대로, 그 안에서 학년→학교→이름순)
    const byTeacher = {};
    students.forEach(s => {
      if (!byTeacher[s.teacher]) byTeacher[s.teacher] = [];
      byTeacher[s.teacher].push(s);
    });
    
    const teacherOrder = Store.state.teachers.filter(t => byTeacher[t]);
    
    teacherOrder.forEach(teacher => {
      const list = byTeacher[teacher];
      list.sort((a, b) => {
        if (a.grade !== b.grade) return a.grade - b.grade;
        if (a.school !== b.school) return a.school.localeCompare(b.school, 'ko');
        return a.name.localeCompare(b.name, 'ko');
      });
      
      // 응시 진행률
      const taken = list.filter(s => {
        const sc = Store.getScore(s.code, Store.gradeKey(s.grade));
        return typeof sc === 'number' || Store.isAbsent(s.code, Store.gradeKey(s.grade));
      }).length;
      
      const block = e('div', { class: 'teacher-block' });
      block.appendChild(e('div', { class: 'teacher-head' }, [
        e('span', { class: 'teacher-badge' }, '담당'),
        e('span', { class: 'teacher-name' }, teacher),
        e('span', { class: 'teacher-count' }, `입력 ${taken} / ${list.length}명`)
      ]));
      
      const table = e('table', { class: 'score-table' });
      const thead = e('thead', {}, [
        e('tr', {}, [
          e('th', { class: 'col-grade' }, '학년'),
          e('th', { class: 'col-school' }, '학교'),
          e('th', { class: 'col-name' }, '이름'),
          e('th', { class: 'col-score' }, '점수'),
          e('th', { class: 'col-action' }, '결시')
        ])
      ]);
      const tbody = e('tbody');
      
      list.forEach(s => {
        const gk = Store.gradeKey(s.grade);
        const cur = Store.getScore(s.code, gk);
        const absent = Store.isAbsent(s.code, gk);
        
        const scoreCell = e('td', { class: 'col-score' });
        if (absent) {
          scoreCell.appendChild(e('span', { class: 'tag-absent' }, '결시'));
        } else {
          const input = e('input', {
            type: 'number',
            min: '0', max: '100',
            class: 'score-input',
            placeholder: '—',
            value: cur ?? ''
          });
          input.addEventListener('input', Util.debounce(() => {
            const v = input.value.trim();
            if (v === '') {
              Store.setScore(s.code, gk, null);
            } else {
              const n = Number(v);
              if (isNaN(n) || n < 0 || n > 100) {
                Util.toast('0 ~ 100 사이로 입력해주세요', 'bad');
                input.value = cur ?? '';
                return;
              }
              Store.setScore(s.code, gk, n);
            }
          }, 500));
          scoreCell.appendChild(input);
        }
        
        const absentCell = e('td', { class: 'col-action' });
        const toggle = e('span', {
          class: 'toggle-absent' + (absent ? ' on' : ''),
          onclick: () => {
            if (absent) {
              Store.setAbsent(s.code, gk, false);
            } else {
              // 점수 있는데 결시 표시하면 점수 삭제
              if (typeof cur === 'number') Store.setScore(s.code, gk, null);
              Store.setAbsent(s.code, gk, true);
            }
          }
        }, absent ? '결시 ●' : '결시 처리');
        absentCell.appendChild(toggle);
        
        tbody.appendChild(e('tr', {}, [
          e('td', { class: 'col-grade' }, `중${s.grade}`),
          e('td', { class: 'col-school' }, s.school),
          e('td', { class: 'col-name' }, s.name),
          scoreCell,
          absentCell
        ]));
      });
      
      table.append(thead, tbody);
      block.appendChild(table);
      body.appendChild(block);
    });
  }
})();
