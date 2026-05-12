/* ============================================================
   App: 라우팅 및 공통 유틸
   ============================================================ */

const App = {
  routes: {
    'home': () => Views.home(),
    'scores': () => Views.scores(),
    'rank': () => Views.rank(),
    'report': (params) => Views.report(params),
  },

  parseHash() {
    const h = location.hash || '#/';
    const raw = h.replace(/^#\//, '');
    const [path, qs] = raw.split('?');
    const params = {};
    if (qs) {
      qs.split('&').forEach(p => {
        const [k, v] = p.split('=');
        if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    const route = path || 'home';
    return { route, params };
  },

  navigate(path) {
    location.hash = path.startsWith('#') ? path : '#/' + path;
  },

  render() {
    const { route, params } = this.parseHash();
    const view = document.getElementById('view');
    const handler = this.routes[route] || this.routes['home'];
    
    // 네비 활성화
    document.querySelectorAll('.navlink').forEach(a => {
      a.classList.toggle('active', a.dataset.route === route);
    });
    
    view.innerHTML = '';
    const node = handler(params);
    if (node) view.appendChild(node);
    
    window.scrollTo(0, 0);
  },

  updateSyncBadge() {
    const el = document.getElementById('syncState');
    if (!Store.configured) {
      el.className = 'sync-state offline';
      el.querySelector('.label').textContent = '오프라인 모드';
      el.title = 'Firebase 미설정 — 데이터는 이 기기에만 저장됩니다.';
    } else if (Store.online) {
      el.className = 'sync-state online';
      el.querySelector('.label').textContent = '실시간 동기화';
    } else {
      el.className = 'sync-state offline';
      el.querySelector('.label').textContent = '연결 끊김';
    }
  },

  async start() {
    // 로고 적용
    if (window.EMBEDDED_DATA && window.EMBEDDED_DATA.logo) {
      const logoEl = document.getElementById('brandLogoTop');
      if (logoEl) logoEl.src = window.EMBEDDED_DATA.logo;
      // 파비콘도 동적으로 설정 (file:// 환경에서 작동)
      let favicon = document.querySelector('link[rel="icon"]');
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        favicon.type = 'image/png';
        document.head.appendChild(favicon);
      }
      favicon.href = window.EMBEDDED_DATA.logo;
    }
    
    try {
      await Store.init();
    } catch (e) {
      console.error('Store init error', e);
      alert('데이터 로드 중 오류가 발생했습니다. 브라우저 콘솔을 확인해주세요.');
      return;
    }

    Store.subscribe(() => {
      this.updateSyncBadge();
      // 현재 뷰가 동적 데이터에 의존하면 다시 렌더링
      const { route } = this.parseHash();
      
      // 사용자가 입력 중이면 잠시 미룸 (포커스 보호)
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.tagName === 'SELECT'
      );
      
      if (['scores', 'rank', 'report'].includes(route)) {
        if (isTyping) {
          // 입력 끝나면 다시 렌더링
          clearTimeout(this._rerenderT);
          this._rerenderT = setTimeout(() => {
            const stillTyping = document.activeElement && 
              ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName);
            if (!stillTyping) this.render();
          }, 1500);
        } else {
          this.render();
        }
      }
    });

    window.addEventListener('hashchange', () => this.render());
    
    this.updateSyncBadge();
    this.render();
  }
};

// ============ 공통 유틸 ============
const Util = {
  el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'style') node.setAttribute('style', v);
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'html') node.innerHTML = v;
      else if (v !== null && v !== undefined) node.setAttribute(k, v);
    });
    if (!Array.isArray(children)) children = [children];
    children.forEach(c => {
      if (c == null) return;
      if (typeof c === 'string' || typeof c === 'number') {
        node.appendChild(document.createTextNode(String(c)));
      } else if (c instanceof Node) {
        node.appendChild(c);
      }
    });
    return node;
  },

  toast(msg, type = '') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show ' + type;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.remove('show'), 2200);
  },

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
  },

  starText(n) {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  },

  debounce(fn, ms = 300) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }
};

window.App = App;
window.Util = Util;
window.Views = window.Views || {};

document.addEventListener('DOMContentLoaded', () => App.start());
