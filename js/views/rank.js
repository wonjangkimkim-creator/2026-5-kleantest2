/* ============================================================
   평균 · 순위 뷰
   - 학년별 평균/최고/최저/응시현황
   - 학년별 성적 순위 표
   ============================================================ */
(function() {
  window.Views = window.Views || {};
  const e = (...a) => Util.el(...a);
  const ui = { activeGrade: 1 };

  Views.rank = function() {
    const page = e('div', { class: 'page' });

    page.appendChild(e('div', { class: 'page-head' }, [
      e('div', {}, [
        e('div', { class: 'eyebrow' }, 'STEP 02 · ANALYSIS'),
        e('h1', { class: 'page-title' }, '평균 · 순위'),
        e('p', { class: 'page-sub' }, '학년별 응시 결과를 한눈에 확인합니다.')
      ]),
      e('div', {}, [
        e('a', { class: 'btn btn-ghost btn-sm', href: '#/scores' }, '← 점수 입력으로'),
        e('a', { class: 'btn btn-ghost btn-sm', href: '#/report', style: 'margin-left: 8px;' }, '리포트 작성 →')
      ])
    ]));

    // ====== 학년별 요약 카드 ======
    const statGrid = e('div', { class: 'stat-grid' });
    [
      { n: 1, mark: 'Ⅰ', label: '중학교 1학년' },
      { n: 2, mark: 'Ⅱ', label: '중학교 2학년' },
      { n: 3, mark: 'Ⅲ', label: '중학교 3학년' },
    ].forEach(g => {
      const st = Store.gradeStats(g.n);
      const card = e('div', { class: 'stat-card' }, [
        e('div', { class: 'grade-mark' }, g.mark),
        e('div', { class: 'grade-label' }, `GRADE ${g.n}`),
        e('div', { class: 'stat-name' }, g.label),
        e('div', { class: 'stat-main' }, [
          e('span', { class: 'stat-val' }, st.taken_n > 0 ? st.avg.toFixed(1) : '—'),
          e('span', { class: 'stat-unit' }, '점 평균')
        ]),
        e('div', { class: 'stat-foot' }, [
          e('span', {}, st.taken_n > 0 ? [`최고 `, e('b', {}, `${st.max}점`)] : '대기 중'),
          e('span', {}, st.taken_n > 0 ? [`최저 `, e('b', {}, `${st.min}점`)] : '')
        ]),
        e('div', { class: 'stat-foot', style: 'margin-top: 0; padding-top: 8px; border-top: none;' }, [
          e('span', {}, `응시 ${st.taken_n}/${st.total}명`),
          e('span', {}, st.absent_n > 0 ? `결시 ${st.absent_n}명` : '')
        ])
      ]);
      statGrid.appendChild(card);
    });
    page.appendChild(statGrid);

    // ====== 순위 탭 ======
    const tabs = e('div', { class: 'rank-tabs' });
    [1, 2, 3].forEach(n => {
      const tab = e('div', {
        class: 'rank-tab' + (n === ui.activeGrade ? ' on' : ''),
        onclick: () => {
          ui.activeGrade = n;
          tabs.querySelectorAll('.rank-tab').forEach((t, i) => {
            t.classList.toggle('on', [1,2,3][i] === n);
          });
          renderRankTable(rankBody);
        }
      }, `중${n} 순위`);
      tabs.appendChild(tab);
    });
    page.appendChild(tabs);

    // ====== 순위 표 ======
    const rankBody = e('div');
    page.appendChild(rankBody);
    renderRankTable(rankBody);

    return page;
  };

  function renderRankTable(container) {
    container.innerHTML = '';
    const st = Store.gradeStats(ui.activeGrade);
    
    if (st.taken_n === 0) {
      container.appendChild(e('div', { class: 'empty' }, [
        e('div', { class: 'icon' }, '⌛'),
        e('div', { class: 'ttl' }, '아직 입력된 점수가 없습니다'),
        e('div', { class: 'dsc' }, '점수 입력 페이지에서 학생 점수를 먼저 입력해주세요.')
      ]));
      return;
    }
    
    const table = e('table', { class: 'rank-table' });
    table.appendChild(e('thead', {}, e('tr', {}, [
      e('th', {}, '순위'),
      e('th', {}, '이름'),
      e('th', {}, '학교'),
      e('th', {}, '담당'),
      e('th', { style: 'text-align: right;' }, '점수')
    ])));
    
    const tbody = e('tbody');
    
    // 평균선과의 비교를 위해
    const avg = st.avg;
    
    st.ranked.forEach((r, idx) => {
      const tr = e('tr', { class: idx < 3 ? `top-${idx+1}` : '' }, [
        e('td', { class: 'rank' }, r.rank),
        e('td', { style: 'font-weight: 500;' }, r.name),
        e('td', { style: 'color: var(--c-ink-soft); font-size: 13px;' }, r.school),
        e('td', { style: 'color: var(--c-muted); font-size: 12.5px; font-family: var(--f-mono);' }, r.teacher),
        e('td', { class: 'score' }, [
          `${r.score}`,
          e('span', { style: 'color: var(--c-muted); font-size: 11px; margin-left: 4px; font-family: var(--f-mono);' },
            r.score > avg ? `▲${(r.score - avg).toFixed(1)}` : 
            r.score < avg ? `▼${(avg - r.score).toFixed(1)}` : '—')
        ])
      ]);
      tbody.appendChild(tr);
    });
    
    table.appendChild(tbody);
    container.appendChild(table);
    
    // 평균선 안내
    container.appendChild(e('div', {
      style: 'margin-top: 12px; font-size: 12px; color: var(--c-muted); text-align: right;'
    }, [
      `평균 `,
      e('b', { style: 'font-family: var(--f-mono); color: var(--c-ink-soft);' }, `${avg.toFixed(1)}점`),
      ` · 응시 ${st.taken_n}명`
    ]));
  }
})();
