/* ============================================================
   분석 리포트 뷰 (단계별 진행)
   - STEP 1: 학생 선택
   - STEP 2: 오답 문항 입력
   - STEP 3: 분석 리포트 표시
   ============================================================ */
(function() {
  window.Views = window.Views || {};
  const e = (...a) => Util.el(...a);

  const ui = {
    step: 1,
    schoolFilter: '',
    gradeFilter: 'all',
    nameFilter: '',
    selectedSid: null,
    selectedGrade: null,
  };

  Views.report = function(params) {
    if (params && params.sid && params.g) {
      ui.selectedSid = Number(params.sid);
      ui.selectedGrade = Number(params.g);
      if (params.step) {
        ui.step = Number(params.step);
      } else {
        const gk = Store.gradeKey(ui.selectedGrade);
        const wrongs = Store.getWrongList(ui.selectedSid, gk);
        ui.step = wrongs.length > 0 ? 3 : 2;
      }
    } else if (!ui.selectedSid) {
      ui.step = 1;
    }

    const page = e('div', { class: 'page' });

    page.appendChild(e('div', { class: 'page-head' }, [
      e('div', {}, [
        e('div', { class: 'eyebrow' }, 'STEP 03 · DIAGNOSTIC REPORT'),
        e('h1', { class: 'page-title' }, '5월 클린테스트 분석 리포트'),
        e('p', { class: 'page-sub' }, '학생을 선택하고 오답을 입력하여 분석 리포트를 생성합니다.')
      ])
    ]));

    page.appendChild(renderStepper());

    if (ui.step === 1) page.appendChild(renderStep1());
    else if (ui.step === 2) page.appendChild(renderStep2());
    else if (ui.step === 3) page.appendChild(renderStep3());

    return page;
  };

  function renderStepper() {
    const wrap = e('div', { class: 'stepper' });
    const steps = [
      { n: 1, label: '학생 선택', enabled: true },
      { n: 2, label: '오답 문항 입력', enabled: !!ui.selectedSid },
      { n: 3, label: '분석 리포트', enabled: !!ui.selectedSid }
    ];
    steps.forEach((s, i) => {
      const isActive = ui.step === s.n;
      const isPast = ui.step > s.n;
      const cls = ['step-item'];
      if (isActive) cls.push('active');
      if (isPast) cls.push('past');
      if (!s.enabled) cls.push('disabled');
      
      const item = e('div', {
        class: cls.join(' '),
        onclick: () => {
          if (s.enabled) {
            ui.step = s.n;
            updateUrl();
            App.render();
          }
        }
      }, [
        e('span', { class: 'step-num' }, s.n),
        e('span', { class: 'step-label' }, s.label)
      ]);
      wrap.appendChild(item);
      
      if (i < steps.length - 1) {
        wrap.appendChild(e('div', { class: 'step-connector' + (isPast ? ' past' : '') }));
      }
    });
    return wrap;
  }

  function updateUrl() {
    if (ui.selectedSid && ui.selectedGrade) {
      history.replaceState({}, '', `#/report?sid=${ui.selectedSid}&g=${ui.selectedGrade}&step=${ui.step}`);
    } else {
      history.replaceState({}, '', '#/report');
    }
  }

  // ============ STEP 1 ============
  function renderStep1() {
    const wrap = e('section', { class: 'card' });

    wrap.appendChild(e('div', { class: 'card-head' }, [
      e('div', { style: 'display: flex; gap: 12px; align-items: center;' }, [
        e('div', { class: 'step-circle' }, '1'),
        e('div', {}, [
          e('div', { class: 'eyebrow', style: 'margin-bottom: 2px;' }, 'SELECT STUDENT'),
          e('h3', { class: 'card-title' }, '학생 선택')
        ])
      ])
    ]));

    const body = e('div', { class: 'card-body' });
    const search = e('div', { class: 'search-row' });

    const gradeSel = e('select', {
      onchange: (ev) => { ui.gradeFilter = ev.target.value; renderList(); }
    });
    gradeSel.appendChild(e('option', { value: 'all' }, '학년 전체'));
    [1,2,3].forEach(g => {
      const o = e('option', { value: String(g) }, `중${g}`);
      if (String(g) === ui.gradeFilter) o.selected = true;
      gradeSel.appendChild(o);
    });

    const nameInput = e('input', {
      type: 'text',
      placeholder: '학생 이름 또는 학교명으로 검색…',
      value: ui.nameFilter
    });
    nameInput.addEventListener('input', Util.debounce((ev) => {
      ui.nameFilter = ev.target.value.trim();
      renderList();
    }, 200));

    const schoolList = Array.from(new Set(Store.state.students.map(s => s.school))).sort();
    const schoolSel = e('select', {
      onchange: (ev) => { ui.schoolFilter = ev.target.value; renderList(); }
    });
    schoolSel.appendChild(e('option', { value: '' }, '학교 전체'));
    schoolList.forEach(sc => {
      const o = e('option', { value: sc }, sc);
      if (sc === ui.schoolFilter) o.selected = true;
      schoolSel.appendChild(o);
    });

    search.append(gradeSel, nameInput, schoolSel);
    body.appendChild(search);

    const grid = e('div', { class: 'student-pick-grid' });
    body.appendChild(grid);

    function renderList() {
      grid.innerHTML = '';
      let list = Store.state.students.slice();
      if (ui.gradeFilter !== 'all') list = list.filter(s => s.grade === Number(ui.gradeFilter));
      if (ui.schoolFilter) list = list.filter(s => s.school === ui.schoolFilter);
      if (ui.nameFilter) {
        const q = ui.nameFilter.toLowerCase();
        list = list.filter(s => 
          s.name.toLowerCase().includes(q) || s.school.toLowerCase().includes(q)
        );
      }
      
      list.sort((a, b) => {
        const aTaken = typeof Store.getScore(a.code, Store.gradeKey(a.grade)) === 'number';
        const bTaken = typeof Store.getScore(b.code, Store.gradeKey(b.grade)) === 'number';
        if (aTaken !== bTaken) return aTaken ? -1 : 1;
        if (a.grade !== b.grade) return a.grade - b.grade;
        return a.name.localeCompare(b.name, 'ko');
      });

      if (list.length === 0) {
        grid.appendChild(e('div', { class: 'empty', style: 'grid-column: 1/-1;' }, [
          e('div', { class: 'icon' }, '∅'),
          e('div', { class: 'dsc' }, '검색 결과가 없습니다')
        ]));
        return;
      }
      
      list.forEach(s => {
        const isPicked = ui.selectedSid === s.code && ui.selectedGrade === s.grade;
        const gk = Store.gradeKey(s.grade);
        const sc = Store.getScore(s.code, gk);
        const absent = Store.isAbsent(s.code, gk);
        const wrongs = Store.getWrongList(s.code, gk);
        
        const meta = [
          `중${s.grade} · ${s.school}`,
          e('br'),
          absent ? '결시' : (typeof sc === 'number' ? `${sc}점 · ${s.teacher}` : `미응시 · ${s.teacher}`)
        ];
        if (wrongs.length > 0) {
          meta.push(e('span', { 
            style: 'display: inline-block; margin-left: 6px; padding: 1px 6px; background: var(--c-accent); color: #fff; border-radius: 999px; font-size: 10px; font-family: var(--f-mono); font-weight: 600;' 
          }, `오답 ${wrongs.length}`));
        }
        
        const card = e('div', {
          class: 'student-pick' + (isPicked ? ' picked' : ''),
          onclick: () => {
            ui.selectedSid = s.code;
            ui.selectedGrade = s.grade;
            ui.step = 2;
            updateUrl();
            App.render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, [
          e('div', { class: 'nm' }, s.name),
          e('div', { class: 'meta' }, meta)
        ]);
        grid.appendChild(card);
      });
    }
    
    renderList();
    wrap.appendChild(body);

    if (ui.selectedSid) {
      const student = Store.state.students.find(s => s.code === ui.selectedSid && s.grade === ui.selectedGrade);
      wrap.appendChild(e('div', { 
        style: 'padding: 14px 24px; background: var(--c-paper-2); border-top: 1px solid var(--c-line); display: flex; justify-content: space-between; align-items: center;' 
      }, [
        e('div', { style: 'font-size: 13px;' }, [
          '선택됨: ',
          e('b', {}, student ? `${student.name} (중${student.grade})` : '—')
        ]),
        e('button', {
          class: 'btn btn-primary',
          onclick: () => { ui.step = 2; updateUrl(); App.render(); }
        }, '다음 단계: 오답 문항 입력 →')
      ]));
    } else {
      wrap.appendChild(e('div', { 
        style: 'padding: 14px 24px; background: var(--c-paper-2); border-top: 1px solid var(--c-line); text-align: right; color: var(--c-muted); font-size: 12.5px;' 
      }, '학생을 선택하시면 다음 단계로 자동 이동합니다.'));
    }
    
    return wrap;
  }

  // ============ STEP 2 ============
  function renderStep2() {
    const student = Store.state.students.find(s => 
      s.code === ui.selectedSid && s.grade === ui.selectedGrade);
    if (!student) {
      ui.step = 1;
      return renderStep1();
    }
    
    const gk = Store.gradeKey(student.grade);
    const test = Store.state.tests[gk];
    const currentWrongs = Store.getWrongList(student.code, gk);
    const score = Store.getScore(student.code, gk);
    const absent = Store.isAbsent(student.code, gk);
    
    const wrap = e('section', { class: 'card' });
    
    wrap.appendChild(e('div', { class: 'card-head' }, [
      e('div', { style: 'display: flex; gap: 12px; align-items: center;' }, [
        e('div', { class: 'step-circle' }, '2'),
        e('div', {}, [
          e('div', { class: 'eyebrow', style: 'margin-bottom: 2px;' }, 'INPUT WRONG ITEMS'),
          e('h3', { class: 'card-title' }, [
            '오답 문항 입력 — ',
            e('span', { style: 'color: var(--c-accent-dark);' }, `${student.name} (중${student.grade} · ${student.school})`)
          ])
        ])
      ]),
      e('div', { style: 'font-size: 12.5px; color: var(--c-muted);' }, 
        absent ? '결시 처리됨' :
        typeof score === 'number' ? `점수 ${score}점` :
        '점수 미입력')
    ]));
    
    const body = e('div', { class: 'card-body' });
    
    body.appendChild(e('p', { style: 'font-size: 13px; color: var(--c-muted); margin: 0 0 16px;' }, 
      '학생이 틀린 문항을 클릭하세요. 다시 클릭하면 선택이 해제됩니다.'
    ));
    
    const grid = e('div', { class: 'question-grid' });
    test.forEach(q => {
      const wrong = currentWrongs.includes(q.number);
      const cell = e('div', {
        class: 'q-cell' + (wrong ? ' wrong' : ''),
        onclick: () => {
          let arr = Store.getWrongList(student.code, gk).slice();
          const i = arr.indexOf(q.number);
          if (i >= 0) arr.splice(i, 1); else arr.push(q.number);
          Store.setWrongList(student.code, gk, arr);
        },
        title: q.summary
      }, [
        e('span', { class: 'qn' }, q.number),
        e('span', { class: 'qp' }, `${q.points}점`),
        e('span', { class: 'qd' }, Util.starText(q.difficulty))
      ]);
      grid.appendChild(cell);
    });
    body.appendChild(grid);
    
    const totalWrongPoints = currentWrongs.reduce((sum, n) => {
      const q = test.find(x => x.number === n);
      return sum + (q ? q.points : 0);
    }, 0).toFixed(1);
    
    body.appendChild(e('div', { 
      style: 'margin-top: 18px; padding: 14px 18px; background: var(--c-paper-2); border-radius: var(--r-sm); display: flex; justify-content: space-between; font-size: 13px;' 
    }, [
      e('span', {}, [
        `틀린 문항 `, e('b', { style: 'font-family: var(--f-mono); color: var(--c-bad);' }, `${currentWrongs.length}개`),
        ` / 전체 ${test.length}문항`
      ]),
      e('span', {}, [
        `감점 `, e('b', { style: 'font-family: var(--f-mono); color: var(--c-bad);' }, `${totalWrongPoints}점`),
        ` · 추정 점수 `, e('b', { style: 'font-family: var(--f-mono); color: var(--c-ink);' }, `${(100 - totalWrongPoints).toFixed(1)}점`)
      ])
    ]));
    
    wrap.appendChild(body);
    
    wrap.appendChild(e('div', { 
      style: 'padding: 14px 24px; background: var(--c-paper-2); border-top: 1px solid var(--c-line); display: flex; justify-content: space-between; align-items: center;' 
    }, [
      e('button', {
        class: 'btn',
        onclick: () => { ui.step = 1; updateUrl(); App.render(); }
      }, '← 학생 다시 선택'),
      e('button', {
        class: 'btn btn-primary',
        onclick: () => { ui.step = 3; updateUrl(); App.render(); }
      }, '다음 단계: 분석 리포트 보기 →')
    ]));
    
    return wrap;
  }

  // ============ STEP 3 ============
  function renderStep3() {
    const student = Store.state.students.find(s => 
      s.code === ui.selectedSid && s.grade === ui.selectedGrade);
    if (!student) {
      ui.step = 1;
      return renderStep1();
    }
    
    const wrap = e('section');
    
    wrap.appendChild(e('div', { class: 'report-actions' }, [
      e('button', { 
        class: 'btn btn-sm', 
        onclick: () => { ui.step = 2; updateUrl(); App.render(); }
      }, '← 오답 수정'),
      e('span', { class: 'lbl' }, '리포트 공유 / 출력'),
      e('button', {
        class: 'btn btn-sm',
        onclick: () => window.print()
      }, '🖨 인쇄'),
      e('button', {
        class: 'btn btn-sm',
        onclick: () => downloadImage(student)
      }, '🖼 이미지'),
      e('button', {
        class: 'btn btn-sm',
        onclick: () => downloadPDF(student)
      }, '📄 PDF'),
      e('button', {
        class: 'btn btn-sm btn-accent',
        onclick: () => copyShareLink(student)
      }, '🔗 링크 복사')
    ]));
    
    wrap.appendChild(renderReportCanvas(student));
    
    return wrap;
  }

  // ============ 리포트 캔버스 ============
  function renderReportCanvas(student) {
    const gk = Store.gradeKey(student.grade);
    const test = Store.state.tests[gk];
    const wrongs = Store.getWrongList(student.code, gk);
    const score = Store.getScore(student.code, gk);
    const absent = Store.isAbsent(student.code, gk);
    const stat = Store.gradeStats(student.grade);
    const customComment = Store.getComment(student.code, gk);
    const studentMsg = Store.getStudentMsg(student.code, gk);
    
    const lostPoints = wrongs.reduce((sum, n) => {
      const q = test.find(x => x.number === n);
      return sum + (q ? q.points : 0);
    }, 0);
    const estScore = Math.round((100 - lostPoints) * 10) / 10;
    const displayScore = typeof score === 'number' ? score : estScore;
    
    const analysis = computeAnalysis(test, wrongs);
    
    const canvas = e('div', { class: 'report-canvas', id: 'reportCanvas' });
    
    // 헤더
    const logoSrc = (window.EMBEDDED_DATA && window.EMBEDDED_DATA.logo) || '';
    canvas.appendChild(e('div', { class: 'r-header' }, [
      e('div', { class: 'r-brand' }, [
        logoSrc 
          ? e('img', { src: logoSrc, alt: 'Kladi', class: 'r-logo' })
          : e('div', { class: 'r-mark' }, '∑'),
        e('div', {}, [
          e('div', { class: 'r-name' }, 'CLEAN TEST'),
          e('div', { class: 'r-tag' }, 'MATHEMATICS DIAGNOSTIC')
        ])
      ]),
      e('div', { class: 'r-issued' }, [
        '발행일',
        e('br'),
        e('b', {}, Util.todayStr())
      ])
    ]));
    
    // 타이틀
    canvas.appendChild(e('div', { class: 'r-title-block' }, [
      e('div', { class: 'r-eyebrow' }, '2026 · 5월 · 진단평가'),
      e('h2', { class: 'r-title' }, '5월 클린테스트 분석 리포트'),
      e('div', { class: 'r-subtitle' }, '중간고사 점검 · 기말고사 준비 방향 진단')
    ]));
    
    // 학생 정보
    canvas.appendChild(e('div', { class: 'r-student-card' }, [
      e('div', { class: 'cell' }, [
        e('div', { class: 'lbl' }, '학생'),
        e('div', { class: 'val' }, student.name)
      ]),
      e('div', { class: 'cell' }, [
        e('div', { class: 'lbl' }, '학교 / 학년'),
        e('div', { class: 'val', style: 'font-size: 15px;' }, `${student.school} · 중${student.grade}`)
      ]),
      e('div', { class: 'cell' }, [
        e('div', { class: 'lbl' }, '담당 강사'),
        e('div', { class: 'val', style: 'font-size: 15px;' }, student.teacher)
      ])
    ]));
    
    if (absent) {
      canvas.appendChild(e('div', { 
        style: 'padding: 40px; text-align: center; color: var(--c-muted); font-family: var(--f-serif); font-size: 16px;' 
      }, '결시 처리된 학생입니다. 추가 응시 후 리포트를 작성해 주세요.'));
      return canvas;
    }
    
    // 섹션 번호 계산
    const hasWrongList = wrongs.length > 0;
    const weakUnits = analysis.units.filter(u => u.rate < 80 && u.wrong > 0);
    const hasGuides = weakUnits.length > 0;
    
    let secNum = 0;
    const sec = () => ['I.','II.','III.','IV.','V.','VI.','VII.','VIII.'][secNum++];
    
    // I. 응시 결과
    canvas.appendChild(e('div', { class: 'r-section' }, [
      e('div', { class: 'r-sec-head' }, [
        e('span', { class: 'r-sec-num' }, sec()),
        e('span', { class: 'r-sec-title' }, '응시 결과')
      ]),
      e('div', { class: 'r-score-row' }, [
        e('div', { class: 'r-score-tile primary' }, [
          e('div', { class: 'lbl' }, 'YOUR SCORE'),
          e('div', { class: 'val' }, [
            `${displayScore}`,
            e('small', {}, ' / 100')
          ]),
          e('div', { class: 'delta ' + (displayScore >= stat.avg ? 'up' : 'down') },
            stat.avg > 0 ? (displayScore >= stat.avg ? 
              `평균 대비 +${(displayScore - stat.avg).toFixed(1)}점` :
              `평균 대비 -${(stat.avg - displayScore).toFixed(1)}점`) : '—')
        ]),
        e('div', { class: 'r-score-tile' }, [
          e('div', { class: 'lbl' }, 'GRADE AVG'),
          e('div', { class: 'val' }, [
            stat.taken_n > 0 ? `${stat.avg.toFixed(1)}` : '—',
            e('small', {}, ' / 100')
          ]),
          e('div', { class: 'delta' }, `중${student.grade} ${stat.taken_n}명 응시`)
        ]),
        e('div', { class: 'r-score-tile' }, [
          e('div', { class: 'lbl' }, 'CORRECT RATE'),
          e('div', { class: 'val' }, [
            `${((test.length - wrongs.length) / test.length * 100).toFixed(0)}`,
            e('small', {}, ' %')
          ]),
          e('div', { class: 'delta' }, `${test.length - wrongs.length} / ${test.length} 문항`)
        ])
      ])
    ]));
    
    // II. 대단원별 성취도
    canvas.appendChild(e('div', { class: 'r-section' }, [
      e('div', { class: 'r-sec-head' }, [
        e('span', { class: 'r-sec-num' }, sec()),
        e('span', { class: 'r-sec-title' }, '대단원별 성취도')
      ]),
      renderUnitTable(analysis.units)
    ]));
    
    // III. 다각도 분석
    canvas.appendChild(e('div', { class: 'r-section' }, [
      e('div', { class: 'r-sec-head' }, [
        e('span', { class: 'r-sec-num' }, sec()),
        e('span', { class: 'r-sec-title' }, '다각도 정답률 분석')
      ]),
      renderMultiAnalysis(analysis)
    ]));
    
    // IV. 틀린 문항 상세
    if (hasWrongList) {
      canvas.appendChild(e('div', { class: 'r-section' }, [
        e('div', { class: 'r-sec-head' }, [
          e('span', { class: 'r-sec-num' }, sec()),
          e('span', { class: 'r-sec-title' }, '틀린 문항 상세')
        ]),
        renderWrongList(test, wrongs)
      ]));
    }
    
    // V. 단원별 보완 방향
    if (hasGuides) {
      canvas.appendChild(e('div', { class: 'r-section' }, [
        e('div', { class: 'r-sec-head' }, [
          e('span', { class: 'r-sec-num' }, sec()),
          e('span', { class: 'r-sec-title' }, '단원별 보완 방향')
        ]),
        renderUnitGuides(weakUnits)
      ]));
    }
    
    // VI. 종합 진단
    canvas.appendChild(e('div', { class: 'r-section' }, [
      e('div', { class: 'r-sec-head' }, [
        e('span', { class: 'r-sec-num' }, sec()),
        e('span', { class: 'r-sec-title' }, '종합 진단 및 기말 준비 방향'),
        e('span', { class: 'r-sec-aud' }, '학부모님께')
      ]),
      renderCommentEditor(student, gk, customComment, () => 
        generateDefaultComment(student, test, wrongs, displayScore, stat, analysis)
      )
    ]));
    
    // VII. 학생에게 주는 피드백
    canvas.appendChild(e('div', { class: 'r-section' }, [
      e('div', { class: 'r-sec-head' }, [
        e('span', { class: 'r-sec-num' }, sec()),
        e('span', { class: 'r-sec-title' }, '담당 선생님이 ' + student.name + ' 학생에게'),
        e('span', { class: 'r-sec-aud student' }, '학생에게')
      ]),
      renderStudentMsgEditor(student, gk, studentMsg, () => 
        generateStudentMessage(student, test, wrongs, displayScore, stat, analysis)
      )
    ]));
    
    // 푸터
    canvas.appendChild(e('div', { class: 'r-footer' }, [
      e('div', {}, [
        '본 리포트는 5월 클린테스트의 응시 결과를 바탕으로 작성되었습니다.',
        e('br'),
        '진단의 목적은 학생의 학습 상태를 객관적으로 파악하고 기말고사 대비 방향을 설계하는 데 있습니다.'
      ]),
      e('div', { class: 'seal' }, '— Kladi · CLEAN TEST —')
    ]));
    
    return canvas;
  }

  // ============ 분석 데이터 계산 ============
  function computeAnalysis(test, wrongs) {
    // 대단원별
    const unitsMap = {};
    test.forEach(q => {
      const u = q.unit_main;
      if (!unitsMap[u]) unitsMap[u] = { name: u, items: [], wrong: 0, total: 0, lostPoints: 0, mids: {} };
      unitsMap[u].items.push(q);
      unitsMap[u].total++;
      const mid = q.unit_mid;
      if (!unitsMap[u].mids[mid]) unitsMap[u].mids[mid] = { total: 0, wrong: 0 };
      unitsMap[u].mids[mid].total++;
      if (wrongs.includes(q.number)) {
        unitsMap[u].wrong++;
        unitsMap[u].lostPoints += q.points;
        unitsMap[u].mids[mid].wrong++;
      }
    });
    const units = Object.values(unitsMap).map(u => ({
      ...u,
      correct: u.total - u.wrong,
      rate: ((u.total - u.wrong) / u.total) * 100,
      grade: getGradeLabel(((u.total - u.wrong) / u.total) * 100)
    }));
    
    // 난이도별
    const diffMap = {};
    test.forEach(q => {
      const d = q.difficulty;
      if (!diffMap[d]) diffMap[d] = { total: 0, wrong: 0 };
      diffMap[d].total++;
      if (wrongs.includes(q.number)) diffMap[d].wrong++;
    });
    const diffs = Object.entries(diffMap).map(([d, v]) => ({
      level: Number(d),
      stars: Util.starText(Number(d)),
      total: v.total,
      correct: v.total - v.wrong,
      wrong: v.wrong,
      rate: v.total > 0 ? ((v.total - v.wrong) / v.total) * 100 : 0
    })).sort((a, b) => a.level - b.level);
    
    // 일반유형별
    const typeMap = {};
    test.forEach(q => {
      const t = q.type;
      if (!typeMap[t]) typeMap[t] = { total: 0, wrong: 0 };
      typeMap[t].total++;
      if (wrongs.includes(q.number)) typeMap[t].wrong++;
    });
    const types = Object.entries(typeMap).map(([t, v]) => ({
      name: t,
      total: v.total,
      correct: v.total - v.wrong,
      wrong: v.wrong,
      rate: v.total > 0 ? ((v.total - v.wrong) / v.total) * 100 : 0
    })).sort((a, b) => b.total - a.total);
    
    // 기본/중급/고난이도
    const basic = { total: 0, wrong: 0 };
    const advanced = { total: 0, wrong: 0 };
    const middle = { total: 0, wrong: 0 };
    test.forEach(q => {
      if (q.difficulty <= 2) {
        basic.total++; if (wrongs.includes(q.number)) basic.wrong++;
      } else if (q.difficulty >= 4) {
        advanced.total++; if (wrongs.includes(q.number)) advanced.wrong++;
      } else {
        middle.total++; if (wrongs.includes(q.number)) middle.wrong++;
      }
    });
    const difficulty3 = {
      basic: { ...basic, rate: basic.total > 0 ? ((basic.total - basic.wrong) / basic.total) * 100 : null },
      middle: { ...middle, rate: middle.total > 0 ? ((middle.total - middle.wrong) / middle.total) * 100 : null },
      advanced: { ...advanced, rate: advanced.total > 0 ? ((advanced.total - advanced.wrong) / advanced.total) * 100 : null }
    };
    
    // 서답형 vs 객관식
    const subjective = { total: 0, wrong: 0 };
    const objective = { total: 0, wrong: 0 };
    test.forEach(q => {
      const isSubj = q.note && (q.note.includes('서술형') || q.note.includes('단답형') || q.note.includes('서답'));
      if (isSubj) {
        subjective.total++; if (wrongs.includes(q.number)) subjective.wrong++;
      } else {
        objective.total++; if (wrongs.includes(q.number)) objective.wrong++;
      }
    });
    const formatCompare = {
      subjective: { 
        ...subjective, 
        rate: subjective.total > 0 ? ((subjective.total - subjective.wrong) / subjective.total) * 100 : null 
      },
      objective: { 
        ...objective, 
        rate: objective.total > 0 ? ((objective.total - objective.wrong) / objective.total) * 100 : null 
      }
    };
    
    return { units, diffs, types, difficulty3, formatCompare };
  }

  function getGradeLabel(rate) {
    if (rate >= 90) return { label: '우수', cls: 'g-excel', color: 'var(--c-good)' };
    if (rate >= 75) return { label: '양호', cls: 'g-good', color: '#4A9D6E' };
    if (rate >= 60) return { label: '주의', cls: 'g-warn', color: 'var(--c-warn)' };
    return { label: '집중보완', cls: 'g-bad', color: 'var(--c-bad)' };
  }

  // ============ 대단원별 표 ============
  function renderUnitTable(units) {
    const table = e('table', { class: 'r-unit-table' });
    table.appendChild(e('thead', {}, e('tr', {}, [
      e('th', {}, '대단원'),
      e('th', { style: 'text-align: center; width: 80px;' }, '맞은 수'),
      e('th', { style: 'width: 220px;' }, '정답률'),
      e('th', { style: 'text-align: right; width: 90px;' }, '평가')
    ])));
    
    const tbody = e('tbody');
    units.forEach(u => {
      const cls = u.rate >= 80 ? '' : u.rate >= 60 ? 'warn' : 'bad';
      
      tbody.appendChild(e('tr', {}, [
        e('td', {}, [
          e('div', { style: 'font-weight: 600;' }, u.name),
          e('div', { style: 'font-size: 11px; color: var(--c-muted); margin-top: 2px;' }, 
            `${u.total}문항`)
        ]),
        e('td', { style: 'text-align: center; font-family: var(--f-mono); font-weight: 600;' },
          `${u.correct} / ${u.total}`),
        e('td', {}, [
          e('div', { style: 'display: flex; align-items: center; gap: 10px;' }, [
            e('div', { class: 'unit-bar ' + cls, style: 'flex: 1;' }, 
              e('i', { style: `width: ${u.rate}%;` })),
            e('span', { class: 'pct', style: `color: ${u.grade.color};` }, `${u.rate.toFixed(0)}%`)
          ])
        ]),
        e('td', { style: 'text-align: right;' }, [
          e('span', { 
            class: 'grade-badge ' + u.grade.cls,
            style: `background: ${u.grade.color}; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: .02em; display: inline-block;`
          }, u.grade.label)
        ])
      ]));
    });
    table.appendChild(tbody);
    return table;
  }

  // ============ 다각도 분석 ============
  function renderMultiAnalysis(analysis) {
    const wrap = e('div');
    
    wrap.appendChild(e('div', { class: 'analysis-sub' }, [
      e('div', { class: 'analysis-sub-title' }, '난이도별 정답률'),
      renderBarRows(analysis.diffs.map(d => ({
        label: d.stars,
        sub: `${d.total}문항`,
        rate: d.rate,
        correct: d.correct,
        total: d.total
      })))
    ]));
    
    wrap.appendChild(e('div', { class: 'analysis-sub' }, [
      e('div', { class: 'analysis-sub-title' }, '일반유형별 정답률'),
      renderBarRows(analysis.types.map(t => ({
        label: t.name,
        sub: `${t.total}문항`,
        rate: t.rate,
        correct: t.correct,
        total: t.total
      })))
    ]));
    
    wrap.appendChild(e('div', { class: 'analysis-sub' }, [
      e('div', { class: 'analysis-sub-title' }, '난이도 영역 비교'),
      e('div', { class: 'compare-row' }, [
        renderCompareTile('기본 난이도', '★~★★', analysis.difficulty3.basic),
        renderCompareTile('중급 난이도', '★★★', analysis.difficulty3.middle),
        renderCompareTile('고난이도', '★★★★ 이상', analysis.difficulty3.advanced)
      ])
    ]));
    
    if (analysis.formatCompare.subjective.total > 0) {
      wrap.appendChild(e('div', { class: 'analysis-sub' }, [
        e('div', { class: 'analysis-sub-title' }, '서술·서답형 vs 객관식'),
        e('div', { class: 'compare-row' }, [
          renderCompareTile('객관식', `${analysis.formatCompare.objective.total}문항`, analysis.formatCompare.objective),
          renderCompareTile('서술·서답형', `${analysis.formatCompare.subjective.total}문항`, analysis.formatCompare.subjective)
        ])
      ]));
    }
    
    return wrap;
  }

  function renderBarRows(rows) {
    const table = e('table', { class: 'bar-table' });
    rows.forEach(r => {
      const cls = r.rate >= 80 ? 'good' : r.rate >= 60 ? 'warn' : 'bad';
      const color = r.rate >= 80 ? 'var(--c-good)' : r.rate >= 60 ? 'var(--c-warn)' : 'var(--c-bad)';
      table.appendChild(e('tr', {}, [
        e('td', { class: 'bar-label' }, [
          e('div', {}, r.label),
          e('div', { class: 'bar-sub' }, r.sub)
        ]),
        e('td', { class: 'bar-body' }, [
          e('div', { class: 'unit-bar ' + cls, style: 'flex: 1;' }, 
            e('i', { style: `width: ${r.rate}%;` }))
        ]),
        e('td', { class: 'bar-num' }, [
          e('div', { style: `color: ${color}; font-weight: 700;` }, `${r.rate.toFixed(0)}%`),
          e('div', { class: 'bar-sub' }, `${r.correct}/${r.total}`)
        ])
      ]));
    });
    return table;
  }

  function renderCompareTile(label, sub, data) {
    if (data.total === 0 || data.rate === null) {
      return e('div', { class: 'compare-tile empty-tile' }, [
        e('div', { class: 'cmp-label' }, label),
        e('div', { class: 'cmp-sub' }, sub),
        e('div', { class: 'cmp-rate', style: 'color: var(--c-muted);' }, '—')
      ]);
    }
    const color = data.rate >= 80 ? 'var(--c-good)' : data.rate >= 60 ? 'var(--c-warn)' : 'var(--c-bad)';
    return e('div', { class: 'compare-tile' }, [
      e('div', { class: 'cmp-label' }, label),
      e('div', { class: 'cmp-sub' }, sub),
      e('div', { class: 'cmp-rate', style: `color: ${color};` }, `${data.rate.toFixed(0)}%`),
      e('div', { class: 'cmp-detail' }, `${data.total - data.wrong} / ${data.total} 정답`)
    ]);
  }

  // ============ 단원별 보완 방향 ============
  function renderUnitGuides(weakUnits) {
    const wrap = e('div', { class: 'guide-list' });
    
    weakUnits.forEach(u => {
      const guide = window.UNIT_GUIDES && window.UNIT_GUIDES[u.name];
      
      const weakMids = Object.entries(u.mids)
        .filter(([_, m]) => m.wrong > 0)
        .sort((a, b) => (b[1].wrong / b[1].total) - (a[1].wrong / a[1].total));
      
      const guideBlock = e('div', { class: 'guide-block' });
      
      guideBlock.appendChild(e('div', { class: 'guide-head' }, [
        e('div', {}, [
          e('div', { class: 'guide-title' }, u.name),
          e('div', { class: 'guide-meta' }, 
            `정답률 ${u.rate.toFixed(0)}% (${u.correct}/${u.total}문항)`
          )
        ]),
        e('span', { 
          class: 'grade-badge',
          style: `background: ${u.grade.color}; color: #fff; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 600;`
        }, u.grade.label)
      ]));
      
      if (guide && guide.summary) {
        guideBlock.appendChild(e('div', { class: 'guide-summary' }, guide.summary));
      }
      
      if (weakMids.length > 0) {
        const mids = e('div', { class: 'guide-mids' });
        mids.appendChild(e('div', { class: 'guide-mids-title' }, '▸ 보완이 필요한 세부 영역'));
        weakMids.forEach(([midName, m]) => {
          const midGuide = guide && guide.mids && guide.mids[midName];
          const item = e('div', { class: 'guide-mid-item' }, [
            e('div', { class: 'guide-mid-head' }, [
              e('span', { class: 'guide-mid-name' }, midName),
              e('span', { class: 'guide-mid-stat' }, `${m.wrong}/${m.total} 오답`)
            ])
          ]);
          if (midGuide) item.appendChild(e('div', { class: 'guide-mid-detail' }, midGuide));
          mids.appendChild(item);
        });
        guideBlock.appendChild(mids);
      }
      
      if (guide && guide.direction) {
        guideBlock.appendChild(e('div', { class: 'guide-direction' }, [
          e('div', { class: 'guide-direction-label' }, '학습 방향'),
          e('div', { class: 'guide-direction-text' }, guide.direction)
        ]));
      }
      
      wrap.appendChild(guideBlock);
    });
    
    return wrap;
  }

  // ============ 틀린 문항 리스트 ============
  function renderWrongList(test, wrongs) {
    const list = e('div', { class: 'wrong-list' });
    wrongs.slice().sort((a,b) => a-b).forEach(n => {
      const q = test.find(x => x.number === n);
      if (!q) return;
      
      const tags = [
        e('span', { class: 'wi-tag' }, q.type),
        e('span', { class: 'wi-tag' }, Util.starText(q.difficulty))
      ];
      if (q.note) {
        tags.push(e('span', { 
          class: 'wi-tag', 
          style: 'background: #FFF3DC; color: var(--c-accent-dark); border-color: #E8D49E;' 
        }, q.note));
      }
      
      list.appendChild(e('div', { class: 'wrong-item' }, [
        e('div', { class: 'wi-head' }, [
          e('span', { class: 'wi-num' }, `문항 ${q.number}`),
          e('span', { class: 'wi-unit' }, `${q.unit_main} › ${q.unit_mid}`),
          e('div', { class: 'wi-tags' }, tags)
        ]),
        e('div', { class: 'wi-summary' }, q.summary),
        e('div', { class: 'wi-sub' }, `▸ 핵심 개념: ${q.unit_sub}`)
      ]));
    });
    return list;
  }

  // ============ 기본 종합 코멘트 자동 생성 (학부모님께 전달하는 어조) ============
  function generateDefaultComment(student, test, wrongs, score, stat, analysis) {
    const total = test.length;
    const correct = total - wrongs.length;
    const rate = correct / total;
    
    const weakUnits = analysis.units
      .filter(u => u.rate < 80 && u.wrong > 0)
      .sort((a, b) => a.rate - b.rate)
      .slice(0, 2);
    
    const strongUnits = analysis.units.filter(u => u.rate >= 90).map(u => u.name);
    
    const lines = [];
    
    // ① 인사 + 종합 평가
    if (rate >= 0.9) {
      lines.push(`안녕하세요, 학부모님. ${student.name} 학생의 5월 클린테스트 결과를 안내드립니다. ${total}문항 중 ${correct}문항을 정확히 해결하여 전 영역에서 매우 안정적인 모습을 보여 주었습니다. 중간고사를 마친 이후에도 학습 리듬이 흐트러지지 않고 잘 유지되고 있어 저로서도 안심이 됩니다. 기말고사 준비 단계로 자연스럽게 이어 갈 수 있는 든든한 기반이 만들어져 있습니다.`);
    } else if (rate >= 0.75) {
      lines.push(`안녕하세요, 학부모님. ${student.name} 학생의 5월 클린테스트 결과를 안내드립니다. ${total}문항 중 ${correct}문항을 해결하여 전반적으로 양호한 결과를 보였습니다. 기본 개념과 표준적인 문제 유형에 대한 이해는 충분히 자리잡혀 있으며, 일부 응용·추론 영역의 정밀도만 함께 보강해 나간다면 기말고사 대비에 큰 무리가 없을 것으로 보입니다.`);
    } else if (rate >= 0.6) {
      lines.push(`안녕하세요, 학부모님. ${student.name} 학생의 5월 클린테스트 결과를 안내드립니다. ${total}문항 중 ${correct}문항을 해결하였습니다. 이번 평가는 중간 난이도로 출제되었는데, 기본기는 형성되어 있지만 일부 단원에서 개념을 연결하거나 적용하는 과정에서 다소 흔들림이 관찰되었습니다. 기말고사 전까지 약점 단원을 우선적으로 다지는 학습이 필요하며, 제가 수업에서 중점적으로 짚어 드리겠습니다.`);
    } else {
      lines.push(`안녕하세요, 학부모님. ${student.name} 학생의 5월 클린테스트 결과를 안내드립니다. ${total}문항 중 ${correct}문항을 해결하였습니다. 이번 평가가 중간 정도 난이도로 구성되었음을 감안할 때, 기말고사 출제 수준에 대비하기 위해서는 보완이 시급한 상태입니다. 부담을 드리려는 말씀이 아니라, 지금부터 단원별 기본 개념을 차근차근 다시 다져 가면 충분히 회복할 수 있는 시기라는 점을 함께 말씀드리고 싶습니다. 학원에서 밀착하여 지도하겠으니 가정에서도 학습 시간 확보에 함께 신경 써 주시기를 부탁드립니다.`);
    }
    
    // ② 약점 단원
    if (weakUnits.length > 0) {
      const wuText = weakUnits.map(u => `${u.name}(정답률 ${u.rate.toFixed(0)}%, ${u.grade.label})`).join(', ');
      lines.push(`오답이 집중된 단원은 ${wuText}입니다. 이 단원들은 개념 단계로 한 번 더 돌아가 정의와 기본 성질을 점검한 뒤, 표준 유형 문제를 충분히 반복하면서 풀이 절차를 안정화하는 작업이 우선되어야 합니다. 수업 시간에 해당 부분을 다시 짚어 드리고, 보충 과제를 통해 정확도를 끌어올리도록 지도하겠습니다.`);
    }
    
    // ③ 강점 단원
    if (strongUnits.length > 0 && rate < 1) {
      lines.push(`반면 ${strongUnits.join(', ')} 단원은 출제된 문항을 안정적으로 해결하여 이해도가 견고한 상태입니다. 이 영역은 기말고사 직전에 응용·심화 문제로 마무리하는 단계로 자연스럽게 진입하면 되며, 무리한 추가 학습보다는 다른 약점 영역에 시간을 배분하는 것이 효율적입니다.`);
    }
    
    // ④ 기본 난이도 / 고난이도
    const basic = analysis.difficulty3.basic;
    const adv = analysis.difficulty3.advanced;
    
    if (basic.total > 0 && basic.rate !== null && basic.rate < 70) {
      lines.push(`한 가지 함께 보아 주셨으면 하는 부분은, 기본 난이도(★~★★) 문항의 정답률이 ${basic.rate.toFixed(0)}%로 다소 낮게 나타났다는 점입니다. 개념을 모르는 것이 아니라 계산 정확도나 문제를 꼼꼼히 읽는 부분에서 실수가 누적되었을 가능성이 높습니다. 풀이 과정을 한 줄씩 손으로 끝까지 적는 습관을 들이도록 가정에서도 부드럽게 격려해 주시면 큰 도움이 됩니다.`);
    } else if (adv.total > 0 && adv.rate !== null && adv.rate >= 50 && rate >= 0.7) {
      lines.push(`특히 고난이도(★★★★ 이상) 문항을 ${adv.total - adv.wrong}개나 해결하여 응용·추론 능력이 잘 형성되어 있다는 점이 인상적이었습니다. 기말고사에서 변별 문항이 출제되어도 충분히 다룰 수 있는 사고력을 갖추고 있으니, 이 부분은 자신감을 가지셔도 좋겠습니다.`);
    }
    
    // ⑤ 유형 약점
    const weakType = analysis.types
      .filter(t => t.total >= 3 && t.rate < 60)
      .sort((a, b) => a.rate - b.rate)[0];
    if (weakType) {
      lines.push(`문제 유형 측면에서는 ${weakType.name} 문항(${weakType.total}문항)의 정답률이 ${weakType.rate.toFixed(0)}%로 가장 낮게 나타났습니다. 이 유형의 풀이 패턴을 학원에서 다시 정리해 드리고, 유사 문제를 반복적으로 풀어 익숙해지도록 지도하겠습니다.`);
    }
    
    // ⑥ 서답형 분석
    const subj = analysis.formatCompare.subjective;
    const obj = analysis.formatCompare.objective;
    if (subj.total > 0 && subj.rate !== null && obj.rate !== null) {
      const diff = subj.rate - obj.rate;
      if (diff < -20) {
        lines.push(`서술·서답형 정답률(${subj.rate.toFixed(0)}%)이 객관식(${obj.rate.toFixed(0)}%)에 비해 눈에 띄게 낮습니다. 학교 시험에서도 서술형 비중이 상당하므로, 풀이 과정을 논리적인 문장으로 적어 내는 훈련을 의식적으로 보강해야 합니다. 수업 중 서술형 답안 작성 연습을 늘려 가도록 하겠습니다.`);
      } else if (diff > 10) {
        lines.push(`서술·서답형 영역의 정답률(${subj.rate.toFixed(0)}%)이 객관식보다 오히려 높게 나타났습니다. 풀이 과정에 대한 이해가 탄탄하다는 의미로, 학교 시험의 서술형 배점에서 안정적인 점수를 확보할 수 있는 강점입니다.`);
      }
    }
    
    // ⑦ 기말 준비 방향 (학부모께 전하는 마무리 어조)
    let closing;
    if (rate >= 0.75) {
      closing = `기말고사 준비 방향 말씀드리면 ─ 현 단계에서는 진도를 무리하게 확장하기보다는, 이번 클린테스트에서 점검된 단원을 중심으로 응용형·복합형 문항을 충분히 다루는 것이 효율적입니다. 학교 시험 기출 문제와 결합해 출제 패턴에 익숙해지는 단계로 자연스럽게 이행해 가겠습니다. 가정에서는 평소 학습 리듬을 잘 유지해 주시기만 하면 충분합니다.`;
    } else if (rate >= 0.6) {
      closing = `기말고사 준비 방향 말씀드리면 ─ 약점 단원을 먼저 정리한 뒤 표준 유형의 정답률을 끌어올리는 데 집중하고자 합니다. 학교 기출 문제로 바로 진입하기 전에, 개념-유형 문제집의 단원별 종합 문제를 한 번 더 풀어 정착시키는 단계가 필요합니다. 학원에서 단원별 학습 계획을 다시 잡아 진행하겠으니, 가정에서는 매일 일정 시간 수학에 집중할 수 있는 환경을 마련해 주시면 감사하겠습니다.`;
    } else {
      closing = `기말고사 준비 방향 말씀드리면 ─ 새로운 진도를 진행하기보다는 약점 단원의 개념을 재정립하고 기본 유형을 반복하는 데 시간을 충분히 배분하고자 합니다. 단기간에 모든 단원을 끌어올리기보다는 우선순위를 정해 한 단원씩 안정시키는 방식으로 지도하겠습니다. 가정에서는 결과를 두고 학생을 다그치기보다, 매일 짧게라도 꾸준히 학습할 수 있도록 따뜻하게 응원해 주시기를 부탁드립니다. 함께 노력하면 충분히 회복할 수 있는 시기입니다.`;
    }
    lines.push(closing);
    
    // ⑧ 마무리 인사
    lines.push(`궁금하신 점이나 학습 방향에 대해 상의하실 내용이 있으시면 언제든 편하게 연락 주시기 바랍니다. ${student.name} 학생이 기말고사에서 좋은 결과를 얻을 수 있도록 정성껏 지도하겠습니다.\n\n— ${student.teacher} 드림`);
    
    return lines.join('\n\n');
  }

  // ============ 학생에게 주는 메시지 자동 생성 ============
  function generateStudentMessage(student, test, wrongs, score, stat, analysis) {
    const total = test.length;
    const correct = total - wrongs.length;
    const rate = correct / total;
    const grade = student.grade;
    
    // 약점 단원 (최대 1-2개)
    const weakUnits = analysis.units
      .filter(u => u.rate < 80 && u.wrong > 0)
      .sort((a, b) => a.rate - b.rate)
      .slice(0, 2);
    
    // 강점 단원
    const strongUnits = analysis.units.filter(u => u.rate >= 90);
    
    // 호칭: 중3은 약간 더 어른스럽게, 중1·중2는 친근하게
    const lines = [];
    
    // ① 인사 + 종합 평가
    if (rate >= 0.9) {
      lines.push(`${student.name} 학생, 안녕! 이번 5월 클린테스트, 정말 멋지게 해냈어. ${total}문항 중 ${correct}문항을 정확하게 풀어냈다는 건 평소에 꾸준히 쌓아 온 실력이 그대로 드러난 결과야. 선생님이 보기에 지금까지 해 온 학습 방식이 잘 맞고 있다는 뜻이니, 자신감을 가져도 좋아.`);
    } else if (rate >= 0.75) {
      lines.push(`${student.name} 학생, 안녕! 이번 5월 클린테스트, 전반적으로 안정적으로 잘 풀어냈어. ${total}문항 중 ${correct}문항을 맞혔는데, 기본기는 탄탄하게 갖춰져 있다는 뜻이야. 몇 가지 부분만 더 다듬으면 기말고사에서도 좋은 결과로 이어질 수 있을 거야.`);
    } else if (rate >= 0.6) {
      lines.push(`${student.name} 학생, 5월 클린테스트 본 거 수고했어. ${total}문항 중 ${correct}문항을 맞혔는데, 기본 개념은 어느 정도 잡혀 있지만 몇몇 단원에서 흔들린 부분이 있어. 선생님 솔직하게 말하면, 지금 보완하면 기말고사 전까지 충분히 끌어올릴 수 있는 상태야. 너무 무겁게 받아들이지 말고 함께 정리해 보자.`);
    } else {
      lines.push(`${student.name} 학생, 클린테스트 보느라 수고 많았어. 결과가 ${correct}/${total}문항으로 기대만큼 나오지 않았을 수 있어. 하지만 선생님이 분명히 말해 줄게 ─ 이번 결과는 지금 너의 한계가 아니라 어디부터 다시 시작하면 되는지 알려 주는 지도 같은 거야. 한 단원씩, 한 문제씩 함께 정리해 나가면 기말 전까지 충분히 회복할 수 있어.`);
    }
    
    // ② 약점 단원 (구체적으로)
    if (weakUnits.length > 0) {
      const wuText = weakUnits.map(u => u.name).join(', ');
      // 마지막 글자의 받침 유무로 '이야' / '야' 결정
      const lastChar = wuText.charCodeAt(wuText.length - 1);
      const hasJongseong = (lastChar - 0xAC00) % 28 !== 0 && lastChar >= 0xAC00 && lastChar <= 0xD7A3;
      const particle = hasJongseong ? '이야' : '야';
      lines.push(`이번에 특히 챙겨야 할 단원은 ${wuText}${particle}. 이 단원은 ${rate >= 0.75 ? '실수로 놓친 부분도 있고 개념이 약한 부분도 섞여 있어' : '개념 단계부터 다시 한 번 정리하고 가는 게 좋겠어'}. 다음 수업에서 같이 짚어 볼 테니까, 그때까지 해당 단원의 기본 예제를 한 번 훑어 와 줘.`);
    }
    
    // ③ 강점 인정
    if (strongUnits.length > 0 && rate < 1) {
      const su = strongUnits.slice(0, 2).map(u => u.name).join(', ');
      lines.push(`반대로 ${su} 단원은 정말 잘 풀어냈어. 이 부분에서 보여 준 정확성을 다른 단원에도 그대로 가져갈 수 있도록 하면 돼.`);
    }
    
    // ④ 행동 지침 — 가장 중요한 1-2가지로 압축
    const basic = analysis.difficulty3.basic;
    const tips = [];
    
    if (basic.total > 0 && basic.rate !== null && basic.rate < 75) {
      tips.push(`기본 난이도 문항에서 놓친 게 보여. 이건 몰라서가 아니라 풀이를 머릿속에서만 굴리다가 실수한 거야. 앞으로 문제 풀 때 ─ 계산식을 한 줄씩 손으로 끝까지 적고, 마지막에 답을 한 번 더 검토하는 습관을 들이자. 이것만 지켜도 5점은 그냥 올라가.`);
    }
    
    // 서답형 약점
    const subj = analysis.formatCompare.subjective;
    const obj = analysis.formatCompare.objective;
    if (subj.total > 0 && subj.rate !== null && obj.rate !== null && subj.rate - obj.rate < -20) {
      tips.push(`서술형 문제는 답만 쓰지 말고, 어떻게 그 답이 나왔는지 과정을 차근차근 적는 연습이 필요해. 학교 시험에서 서술형 배점이 크니까 평소에 풀이 과정을 글로 적는 훈련을 같이 하자.`);
    }
    
    // 오답 노트 (오답이 많을 때)
    if (wrongs.length >= 5 && rate < 0.8) {
      tips.push(`그리고 한 가지 더 ─ 이번에 틀린 문항들은 꼭 오답 노트에 정리해 두자. 단순히 답을 베끼는 게 아니라, 왜 틀렸는지, 어디서 막혔는지를 한 줄로 적어 두면 같은 실수를 다시 안 하게 돼.`);
    }
    
    // 강점 학생용 팁
    if (rate >= 0.85 && tips.length === 0) {
      tips.push(`지금 수준에서 한 단계 더 올라가려면, 풀어 본 문제 중에서 살짝 헷갈렸던 문항을 다른 방식으로 한 번 더 풀어 보는 게 도움이 될 거야. 한 문제를 두 가지 풀이로 풀 수 있게 되면 실전에서 응용력이 훨씬 늘어.`);
    }
    
    if (tips.length > 0) {
      lines.push(tips.join(' '));
    }
    
    // ⑤ 마무리 응원
    // 호격조사: 받침 있으면 '아', 없으면 '야'
    const nameLastChar = student.name.charCodeAt(student.name.length - 1);
    const nameHasJongseong = (nameLastChar - 0xAC00) % 28 !== 0 && nameLastChar >= 0xAC00 && nameLastChar <= 0xD7A3;
    const voc = nameHasJongseong ? '아' : '야';
    
    let closing;
    if (rate >= 0.85) {
      closing = `지금처럼만 꾸준히 해 주면 기말고사도 충분히 잘 해낼 수 있어. 자만하지 말되, 너무 긴장하지도 말고 ─ 평소 하던 대로만 하면 돼. 다음 수업에서 봐!`;
    } else if (rate >= 0.6) {
      closing = `${student.name}${voc}, 기말고사까지 시간 충분히 남아 있어. 약점 단원만 차근차근 챙기면 점수는 자연스럽게 따라올 거야. 모르는 거 있으면 언제든 물어보고, 다음 수업에서 봐!`;
    } else {
      closing = `${student.name}${voc}, 한 번에 다 잘하려고 하지 말고 하루에 하나씩만 챙기자. 선생님이 옆에서 같이 갈 거니까 너무 부담 갖지 말고, 다음 수업 때 모르는 거 솔직하게 물어봐. 함께 해결해 나가면 돼.`;
    }
    lines.push(closing);
    
    // 서명 (학생용은 좀 더 친근하게)
    lines.push(`— ${student.teacher} 선생님이`);
    
    return lines.join('\n\n');
  }

  // ============ 학생용 메시지 에디터 ============
  function renderStudentMsgEditor(student, gk, savedText, generateFn) {
    const wrap = e('div', { class: 'r-comment-wrap student-msg' });
    
    const initialText = savedText || generateFn();
    
    const view = e('div', { class: 'r-comment r-student-msg' });
    renderViewContent(view, initialText);
    
    const ta = e('textarea', { 
      class: 'r-comment-edit',
      placeholder: '학생에게 전할 메시지를 입력하세요...'
    });
    ta.value = initialText;
    ta.style.display = 'none';
    
    const editBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '✏ 메시지 수정');
    const saveBtn = e('button', { class: 'btn btn-sm btn-primary' }, '💾 저장');
    const cancelBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '취소');
    const resetBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '↺ 기본 메시지로');
    saveBtn.style.display = 'none';
    cancelBtn.style.display = 'none';
    resetBtn.style.display = 'none';
    
    const setEditMode = (editing) => {
      view.style.display = editing ? 'none' : 'block';
      ta.style.display = editing ? 'block' : 'none';
      editBtn.style.display = editing ? 'none' : 'inline-flex';
      saveBtn.style.display = editing ? 'inline-flex' : 'none';
      cancelBtn.style.display = editing ? 'inline-flex' : 'none';
      resetBtn.style.display = editing ? 'inline-flex' : 'none';
    };
    
    editBtn.onclick = () => setEditMode(true);
    cancelBtn.onclick = () => {
      ta.value = Store.getStudentMsg(student.code, gk) || generateFn();
      setEditMode(false);
    };
    saveBtn.onclick = () => {
      const v = ta.value.trim();
      Store.setStudentMsg(student.code, gk, v);
      renderViewContent(view, v);
      setEditMode(false);
      Util.toast('학생 메시지가 저장되었습니다', 'good');
    };
    resetBtn.onclick = () => {
      if (confirm('자동 생성된 기본 메시지로 되돌립니다. 현재 수정 내용은 사라집니다. 계속하시겠습니까?')) {
        const def = generateFn();
        ta.value = def;
        Store.setStudentMsg(student.code, gk, '');
        renderViewContent(view, def);
        setEditMode(false);
        Util.toast('기본 메시지로 복원되었습니다');
      }
    };
    
    wrap.appendChild(view);
    wrap.appendChild(ta);
    wrap.appendChild(e('div', { class: 'r-comment-actions' }, [
      editBtn, saveBtn, resetBtn, cancelBtn
    ]));
    
    return wrap;
  }

  // ============ 코멘트 에디터 ============
  function renderCommentEditor(student, gk, savedText, generateFn) {
    const wrap = e('div', { class: 'r-comment-wrap' });
    
    const initialText = savedText || generateFn();
    
    const view = e('div', { class: 'r-comment' });
    renderViewContent(view, initialText);
    
    const ta = e('textarea', { 
      class: 'r-comment-edit',
      placeholder: '종합 진단 내용을 입력하세요...'
    });
    ta.value = initialText;
    ta.style.display = 'none';
    
    const editBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '✏ 코멘트 수정');
    const saveBtn = e('button', { class: 'btn btn-sm btn-primary' }, '💾 저장');
    const cancelBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '취소');
    const resetBtn = e('button', { class: 'btn btn-sm btn-ghost' }, '↺ 기본 코멘트로');
    saveBtn.style.display = 'none';
    cancelBtn.style.display = 'none';
    resetBtn.style.display = 'none';
    
    const setEditMode = (editing) => {
      view.style.display = editing ? 'none' : 'block';
      ta.style.display = editing ? 'block' : 'none';
      editBtn.style.display = editing ? 'none' : 'inline-flex';
      saveBtn.style.display = editing ? 'inline-flex' : 'none';
      cancelBtn.style.display = editing ? 'inline-flex' : 'none';
      resetBtn.style.display = editing ? 'inline-flex' : 'none';
    };
    
    editBtn.onclick = () => setEditMode(true);
    cancelBtn.onclick = () => {
      ta.value = Store.getComment(student.code, gk) || generateFn();
      setEditMode(false);
    };
    saveBtn.onclick = () => {
      const v = ta.value.trim();
      Store.setComment(student.code, gk, v);
      renderViewContent(view, v);
      setEditMode(false);
      Util.toast('종합 진단이 저장되었습니다', 'good');
    };
    resetBtn.onclick = () => {
      if (confirm('자동 생성된 기본 코멘트로 되돌립니다. 현재 수정 내용은 사라집니다. 계속하시겠습니까?')) {
        const def = generateFn();
        ta.value = def;
        Store.setComment(student.code, gk, '');
        renderViewContent(view, def);
        setEditMode(false);
        Util.toast('기본 코멘트로 복원되었습니다');
      }
    };
    
    wrap.appendChild(view);
    wrap.appendChild(ta);
    wrap.appendChild(e('div', { class: 'r-comment-actions' }, [
      editBtn, saveBtn, resetBtn, cancelBtn
    ]));
    
    return wrap;
  }

  function renderViewContent(viewEl, text) {
    viewEl.innerHTML = '';
    if (!text) {
      viewEl.appendChild(e('p', { style: 'color: var(--c-muted); font-style: italic;' }, '코멘트가 없습니다.'));
      return;
    }
    text.split(/\n\n+/).forEach(para => {
      if (para.trim()) viewEl.appendChild(e('p', {}, para.trim()));
    });
  }

  // ============ 공유 ============
  function copyShareLink(student) {
    const url = `${location.origin}${location.pathname}#/report?sid=${student.code}&g=${student.grade}&step=3`;
    navigator.clipboard.writeText(url).then(() => {
      Util.toast('링크가 복사되었습니다. 카톡·문자로 공유하세요.', 'good');
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      Util.toast('링크가 복사되었습니다.', 'good');
    });
  }

  async function downloadPDF(student) {
    const node = document.getElementById('reportCanvas');
    if (!node) return;
    Util.toast('PDF를 생성 중입니다...');
    try {
      const canvas = await html2canvas(node, { 
        scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pageW = 210, pageH = 297;
      const margin = 10;
      const imgW = pageW - margin * 2;
      const imgH = (canvas.height * imgW) / canvas.width;
      
      if (imgH <= pageH - margin * 2) {
        pdf.addImage(imgData, 'JPEG', margin, margin, imgW, imgH);
      } else {
        let position = 0;
        const pageContentH = pageH - margin * 2;
        const srcPageH = (pageContentH * canvas.width) / imgW;
        while (position < canvas.height) {
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = Math.min(srcPageH, canvas.height - position);
          const ctx = sliceCanvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          ctx.drawImage(canvas, 0, position, canvas.width, sliceCanvas.height, 0, 0, sliceCanvas.width, sliceCanvas.height);
          const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.92);
          const sliceH = (sliceCanvas.height * imgW) / canvas.width;
          if (position > 0) pdf.addPage();
          pdf.addImage(sliceData, 'JPEG', margin, margin, imgW, sliceH);
          position += srcPageH;
        }
      }
      pdf.save(`클린테스트_${student.name}_중${student.grade}.pdf`);
      Util.toast('PDF가 저장되었습니다', 'good');
    } catch (e) {
      console.error(e);
      Util.toast('PDF 생성 중 오류가 발생했습니다', 'bad');
    }
  }

  async function downloadImage(student) {
    const node = document.getElementById('reportCanvas');
    if (!node) return;
    Util.toast('이미지를 생성 중입니다...');
    try {
      const canvas = await html2canvas(node, { 
        scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false
      });
      const link = document.createElement('a');
      link.download = `클린테스트_${student.name}_중${student.grade}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      Util.toast('이미지가 저장되었습니다', 'good');
    } catch (e) {
      console.error(e);
      Util.toast('이미지 생성 중 오류가 발생했습니다', 'bad');
    }
  }
})();
