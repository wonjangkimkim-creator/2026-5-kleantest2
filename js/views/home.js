/* ============================================================
   홈 뷰 - 대시보드
   ============================================================ */
(function() {
  window.Views = window.Views || {};
  const e = (...a) => Util.el(...a);

  Views.home = function() {
    const page = e('div', { class: 'page' });

    // ====== Hero ======
    const totalStudents = Store.state.students.length;
    const stat1 = Store.gradeStats(1);
    const stat2 = Store.gradeStats(2);
    const stat3 = Store.gradeStats(3);
    const totalTaken = stat1.taken_n + stat2.taken_n + stat3.taken_n;
    const totalPending = stat1.pending + stat2.pending + stat3.pending;
    
    const hero = e('section', { class: 'hero' }, [
      e('div', { class: 'hero-eyebrow' }, '2026 · MAY · MID-TERM DIAGNOSTIC'),
      e('h1', { class: 'hero-title' }, '5월 클린테스트'),
      e('p', { class: 'hero-desc' }, '중간고사를 마치고 기말고사를 준비하기 위한 진단 평가입니다. 학생별 학습 상황을 점검하고, 단원별 강·약점을 파악하여 학습 방향을 설계합니다.'),
      e('div', { class: 'hero-stats' }, [
        e('div', { class: 'hero-stat' }, [
          e('div', { class: 'num' }, totalStudents),
          e('div', { class: 'lbl' }, '응시 대상')
        ]),
        e('div', { class: 'hero-stat' }, [
          e('div', { class: 'num' }, totalTaken),
          e('div', { class: 'lbl' }, '응시 완료')
        ]),
        e('div', { class: 'hero-stat' }, [
          e('div', { class: 'num' }, totalPending),
          e('div', { class: 'lbl' }, '입력 대기')
        ]),
        e('div', { class: 'hero-stat' }, [
          e('div', { class: 'num' }, Store.state.teachers.length),
          e('div', { class: 'lbl' }, '담당 선생님')
        ]),
      ])
    ]);
    page.appendChild(hero);

    // ====== Setup 가이드 (Firebase 미설정 시) ======
    if (!Store.configured) {
      page.appendChild(e('div', { class: 'setup-banner' }, [
        e('h3', {}, '⚙ 실시간 동기화 설정이 필요합니다'),
        e('p', { html: '현재 <b>오프라인 모드</b>로 동작 중입니다. 데이터는 이 기기의 브라우저에만 저장됩니다.' }),
        e('p', { html: '선생님들과 실시간 공유하려면 <code>js/firebase-config.js</code> 파일을 열고 Firebase 설정 키를 입력해주세요. 파일 상단에 단계별 가이드가 있습니다.' })
      ]));
    }

    // ====== Step 카드 ======
    page.appendChild(e('div', { class: 'eyebrow', style: 'margin-top: 12px;' }, 'WORKFLOW'));
    page.appendChild(e('h2', { class: 'page-title', style: 'margin-bottom: 20px;' }, '진행 단계'));

    const grid = e('div', { class: 'home-grid' });
    
    const card1 = e('a', { class: 'home-card', href: '#/scores' }, [
      e('div', { class: 'step' }, 'STEP 01'),
      e('div', { class: 'ttl' }, '점수 입력'),
      e('p', { class: 'dsc' }, '담당 선생님별로 응시 학생의 점수를 입력합니다. 결시생은 결시 처리할 수 있으며, 입력 즉시 모든 선생님께 공유됩니다.'),
      e('div', { class: 'arr' }, '입력 시작하기')
    ]);
    const card2 = e('a', { class: 'home-card', href: '#/rank' }, [
      e('div', { class: 'step' }, 'STEP 02'),
      e('div', { class: 'ttl' }, '평균 · 순위'),
      e('p', { class: 'dsc' }, '학년별 평균 점수와 성적 순위를 확인합니다. 응시 현황과 분포를 한눈에 파악할 수 있습니다.'),
      e('div', { class: 'arr' }, '결과 보기')
    ]);
    const card3 = e('a', { class: 'home-card', href: '#/report' }, [
      e('div', { class: 'step' }, 'STEP 03'),
      e('div', { class: 'ttl' }, '분석 리포트'),
      e('p', { class: 'dsc' }, '학생별 오답 문항을 입력하여 단원별 약점 분석 리포트를 생성합니다. 인쇄·이미지·링크로 공유할 수 있습니다.'),
      e('div', { class: 'arr' }, '리포트 작성')
    ]);
    grid.append(card1, card2, card3);
    page.appendChild(grid);

    // ====== 진행 현황 미니 요약 ======
    page.appendChild(e('div', { class: 'eyebrow', style: 'margin-top: 40px;' }, 'PROGRESS BY GRADE'));
    page.appendChild(e('h2', { class: 'page-title', style: 'margin-bottom: 20px;' }, '학년별 진행 현황'));
    
    const statGrid = e('div', { class: 'stat-grid' });
    [
      { n: 1, label: '중학교 1학년', mark: 'Ⅰ', stat: stat1 },
      { n: 2, label: '중학교 2학년', mark: 'Ⅱ', stat: stat2 },
      { n: 3, label: '중학교 3학년', mark: 'Ⅲ', stat: stat3 },
    ].forEach(g => {
      const st = g.stat;
      const card = e('div', { class: 'stat-card' }, [
        e('div', { class: 'grade-mark' }, g.mark),
        e('div', { class: 'grade-label' }, `GRADE ${g.n}`),
        e('div', { class: 'stat-name' }, g.label),
        e('div', { class: 'stat-main' }, [
          e('span', { class: 'stat-val' }, st.taken_n > 0 ? st.avg.toFixed(1) : '—'),
          e('span', { class: 'stat-unit' }, '점 평균')
        ]),
        e('div', { class: 'stat-foot' }, [
          e('span', {}, [e('b', {}, `${st.taken_n}`), `/${st.total}명 응시`]),
          e('span', {}, st.absent_n > 0 ? `결시 ${st.absent_n}명` : `대기 ${st.pending}명`)
        ])
      ]);
      statGrid.appendChild(card);
    });
    page.appendChild(statGrid);

    return page;
  };
})();
