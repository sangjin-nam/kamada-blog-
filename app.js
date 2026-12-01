/* ==========================================================================
   KAMADA Brand Story Blog — Client Engine (app.js)
   Author: 빵대리 (AI Partner) with KAMA (남팀장님)
   ========================================================================== */

(function () {
  'use strict';

  var rawPosts = Array.isArray(window.KAMADA_POSTS) ? window.KAMADA_POSTS : [];
  var isPreviewAll = false;
  try {
    isPreviewAll = new URLSearchParams(window.location.search).get('preview') === 'all';
  } catch (e) {
    isPreviewAll = false;
  }

  function isPostPublished(post) {
    if (isPreviewAll) return true;
    var publishTarget = post.publishAt || (post.date ? post.date + 'T00:00:00+09:00' : '');
    if (!publishTarget) return true;
    var publishTime = new Date(publishTarget).getTime();
    if (Number.isNaN(publishTime)) return true;
    return Date.now() >= publishTime;
  }

  var posts = rawPosts.filter(isPostPublished);
  var config = window.KAMADA_CONFIG || {};

  var state = {
    category: 'all',
    query: '',
    activePostId: null
  };

  // DOM References
  var viewHome = document.getElementById('view-home');
  var viewArticle = document.getElementById('view-article');
  var postsGrid = document.getElementById('posts-grid');
  var resultsMeta = document.getElementById('results-meta');
  var searchInput = document.getElementById('search-input');
  var filterButtons = document.querySelectorAll('.filter-chip');
  var articleRoot = document.getElementById('article-content-root');
  var articleLapIndicator = document.getElementById('article-lap-indicator');
  var backToListBtn = document.getElementById('back-to-list');
  var themeToggleBtn = document.getElementById('theme-toggle');
  var themeIcon = document.getElementById('theme-icon');
  var themeLabel = document.getElementById('theme-label');
  var lapProgressFill = document.getElementById('lap-progress-fill');
  var statPostCount = document.getElementById('stat-post-count');
  var dailyAuthorNote = document.getElementById('daily-author-note');
  var toastEl = document.getElementById('toast');

  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 2800);
  }

  /* ---------------- Theme Management ---------------- */
  function applyTheme(theme) {
    var next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('kamada_theme', next);
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
    if (themeIcon && themeLabel && themeToggleBtn) {
      if (next === 'dark') {
        themeIcon.textContent = '🌙';
        themeLabel.textContent = '콕핏 다크';
        themeToggleBtn.setAttribute('aria-pressed', 'true');
      } else {
        themeIcon.textContent = '☀️';
        themeLabel.textContent = '서재 라이트';
        themeToggleBtn.setAttribute('aria-pressed', 'false');
      }
    }
  }

  function initTheme() {
    var current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current);
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', function () {
        var active = document.documentElement.getAttribute('data-theme');
        applyTheme(active === 'dark' ? 'light' : 'dark');
      });
    }
  }

  /* ---------------- Filtering & Search ---------------- */
  function postMatchesQuery(post, q) {
    if (!q) return true;
    var needle = q.toLowerCase();
    var haystack = [
      post.lap,
      post.category,
      post.title,
      post.subtitle,
      post.excerpt,
      (post.tags || []).join(' ')
    ]
      .concat(
        (post.blocks || []).map(function (b) {
          return (b.text || '') + ' ' + (b.title || '') + ' ' + ((b.items || []).join(' '));
        })
      )
      .join(' ')
      .toLowerCase();
    return haystack.indexOf(needle) !== -1;
  }

  function getFilteredPosts() {
    return posts.filter(function (post) {
      var catOk = state.category === 'all' || post.category === state.category;
      var queryOk = postMatchesQuery(post, state.query.trim());
      return catOk && queryOk;
    });
  }

  function createEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function renderPostList() {
    if (!postsGrid) return;
    postsGrid.textContent = '';

    var filtered = getFilteredPosts();
    if (resultsMeta) {
      var label = state.category === 'all' ? '전체' : state.category;
      resultsMeta.textContent =
        label + ' · 총 ' + filtered.length + '편의 이야기 (작가: 빵대리)';
    }

    if (filtered.length === 0) {
      var empty = createEl(
        'div',
        'empty-state',
        '검색 조건에 맞는 동행기가 아직 없습니다. 다른 키워드나 카테고리를 선택해 보세요!'
      );
      postsGrid.appendChild(empty);
      return;
    }

    filtered.forEach(function (post) {
      var card = createEl(
        'a',
        'post-card' + (post.featured && state.category === 'all' && !state.query ? ' featured' : '')
      );
      card.href = '#post/' + post.id;
      card.setAttribute('data-post-id', post.id);

      var topRow = createEl('div', 'post-card-top');
      topRow.appendChild(createEl('span', 'lap-badge', post.lap));
      topRow.appendChild(createEl('span', 'category-badge', post.category));
      card.appendChild(topRow);

      card.appendChild(createEl('h3', 'post-card-title', post.title));
      card.appendChild(createEl('p', 'post-card-excerpt', post.excerpt));

      if (Array.isArray(post.tags) && post.tags.length > 0) {
        var tagsWrap = createEl('div', 'post-card-tags');
        post.tags.forEach(function (tag) {
          tagsWrap.appendChild(createEl('span', 'tag-pill', '#' + tag));
        });
        card.appendChild(tagsWrap);
      }

      var footer = createEl('div', 'post-card-footer');
      footer.appendChild(
        createEl('span', '', post.date + ' · 읽는 시간 ' + post.readTime)
      );
      footer.appendChild(createEl('span', 'read-more-cta', '이야기 읽기 →'));
      card.appendChild(footer);

      postsGrid.appendChild(card);
    });
  }

  /* ---------------- Naver Blog Copy Formatter (C-Option) ---------------- */
  function buildNaverPlainText(post) {
    var lines = [];
    lines.push('[' + post.lap + ' | ' + post.category + '] ' + post.title);
    if (post.subtitle) {
      lines.push(post.subtitle);
    }
    lines.push('');
    lines.push('작성: 빵대리 (KAMADA AI Partner) · 드라이버: KAMA (남팀장)');
    lines.push('----------------------------------------');
    lines.push('');

    (post.blocks || []).forEach(function (block) {
      if (block.type === 'p') {
        lines.push(block.text);
        lines.push('');
      } else if (block.type === 'h3') {
        lines.push('■ ' + block.text);
        lines.push('');
      } else if (block.type === 'quote') {
        lines.push('"' + block.text + '"');
        lines.push('');
      } else if (block.type === 'dialogue') {
        var badge = block.speaker === 'driver' ? '👨‍🔧' : '🍞';
        lines.push('[' + badge + ' ' + block.name + ']');
        lines.push('"' + block.text + '"');
        lines.push('');
      } else if (block.type === 'evidence') {
        lines.push('📌 ' + block.title);
        (block.items || []).forEach(function (item) {
          lines.push('• ' + item);
        });
        lines.push('');
      }
    });

    lines.push('----------------------------------------');
    lines.push('📖 KAMADA 공식 아카이브에서 전체 연재 보기:');
    lines.push((config.siteUrl || window.location.origin + '/') + '#post/' + post.id);
    lines.push('');
    if (Array.isArray(post.tags) && post.tags.length > 0) {
      lines.push(
        post.tags
          .map(function (t) {
            return '#' + t;
          })
          .join(' ') + ' #KAMADA #빵대리 #아스라다'
      );
    }
    return lines.join('\n');
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(successMsg);
        })
        .catch(function () {
          fallbackCopy(text, successMsg);
        });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('복사에 실패했습니다. 브라우저 권한을 확인해 주세요.');
    }
    document.body.removeChild(ta);
  }

  /* ---------------- Article Reader Renderer ---------------- */
  function renderArticle(postId) {
    var index = -1;
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].id === postId) {
        index = i;
        break;
      }
    }
    if (index === -1) {
      navigateToHome();
      return;
    }

    var post = posts[index];
    state.activePostId = post.id;

    if (viewHome) viewHome.hidden = true;
    if (viewArticle) viewArticle.hidden = false;
    if (articleLapIndicator) {
      articleLapIndicator.textContent = post.lap + ' · ' + post.category;
    }

    document.title = post.title + ' | KAMADA';

    if (!articleRoot) return;
    articleRoot.textContent = '';

    // Header
    var header = createEl('header', 'article-header');
    var metaRow = createEl('div', 'article-meta-row');
    metaRow.appendChild(createEl('span', 'lap-badge', post.lap));
    metaRow.appendChild(createEl('span', 'category-badge', post.category));
    metaRow.appendChild(
      createEl('span', '', post.date + ' · 작성: ' + post.author + ' · ' + post.readTime)
    );
    header.appendChild(metaRow);
    header.appendChild(createEl('h1', 'article-title', post.title));
    if (post.subtitle) {
      header.appendChild(createEl('p', 'article-subtitle', post.subtitle));
    }
    articleRoot.appendChild(header);

    // Body
    var body = createEl('div', 'article-body');
    (post.blocks || []).forEach(function (block) {
      if (block.type === 'p') {
        body.appendChild(createEl('p', '', block.text));
      } else if (block.type === 'h3') {
        body.appendChild(createEl('h3', '', block.text));
      } else if (block.type === 'quote') {
        body.appendChild(createEl('blockquote', '', block.text));
      } else if (block.type === 'dialogue') {
        var isDriver = block.speaker === 'driver';
        var wrap = createEl(
          'div',
          'dialogue-block ' + (isDriver ? 'dialogue-driver' : 'dialogue-ai')
        );
        var speaker = createEl('div', 'dialogue-speaker');
        if (!isDriver) {
          var avatarImg = document.createElement('img');
          avatarImg.src = 'assets/bbang-avatar.webp';
          avatarImg.alt = '';
          avatarImg.width = 24;
          avatarImg.height = 24;
          avatarImg.loading = 'lazy';
          avatarImg.className = 'dialogue-speaker-avatar';
          avatarImg.setAttribute('aria-hidden', 'true');
          speaker.appendChild(avatarImg);
          speaker.appendChild(document.createTextNode(block.name));
        } else {
          speaker.textContent = '👨‍🔧 ' + block.name;
        }
        var txt = createEl('p', 'dialogue-text', block.text);
        wrap.appendChild(speaker);
        wrap.appendChild(txt);
        body.appendChild(wrap);
      } else if (block.type === 'evidence') {
        var card = createEl('aside', 'evidence-card');
        card.appendChild(createEl('div', 'evidence-label', block.label || 'EVIDENCE'));
        card.appendChild(createEl('div', 'evidence-title', block.title));
        var ul = createEl('ul', 'evidence-items');
        (block.items || []).forEach(function (item) {
          ul.appendChild(createEl('li', '', item));
        });
        card.appendChild(ul);
        body.appendChild(card);
      }
    });
    articleRoot.appendChild(body);

    // Tags
    if (Array.isArray(post.tags) && post.tags.length > 0) {
      var tagsWrap = createEl('div', 'post-card-tags');
      tagsWrap.style.marginTop = '28px';
      post.tags.forEach(function (tag) {
        tagsWrap.appendChild(createEl('span', 'tag-pill', '#' + tag));
      });
      articleRoot.appendChild(tagsWrap);
    }

    // Actions (Naver Blog Copy + Share Link)
    var actions = createEl('div', 'article-actions');

    var copyNaverBtn = createEl('button', 'btn btn-primary', '📋 네이버 블로그용 원고 복사');
    copyNaverBtn.type = 'button';
    copyNaverBtn.addEventListener('click', function () {
      copyTextToClipboard(
        buildNaverPlainText(post),
        '네이버 블로그용 원고와 태그가 클립보드에 복사되었습니다!'
      );
    });

    var copyLinkBtn = createEl('button', 'btn btn-secondary', '🔗 이 글 주소 복사');
    copyLinkBtn.type = 'button';
    copyLinkBtn.addEventListener('click', function () {
      copyTextToClipboard(window.location.href, '현재 글 주소가 복사되었습니다!');
    });

    actions.appendChild(copyNaverBtn);
    actions.appendChild(copyLinkBtn);
    articleRoot.appendChild(actions);

    // Prev / Next Episode Navigation
    var navLinks = createEl('nav', 'article-nav-links');
    navLinks.setAttribute('aria-label', '이전 및 다음 에피소드');

    if (index > 0) {
      var prevPost = posts[index - 1];
      var prevBtn = createEl('a', 'article-nav-btn');
      prevBtn.href = '#post/' + prevPost.id;
      prevBtn.appendChild(createEl('small', '', '← 이전 이야기 (' + prevPost.lap + ')'));
      prevBtn.appendChild(createEl('strong', '', prevPost.title));
      navLinks.appendChild(prevBtn);
    } else {
      navLinks.appendChild(createEl('div', ''));
    }

    if (index < posts.length - 1) {
      var nextPost = posts[index + 1];
      var nextBtn = createEl('a', 'article-nav-btn');
      nextBtn.href = '#post/' + nextPost.id;
      nextBtn.style.textAlign = 'right';
      nextBtn.appendChild(createEl('small', '', '다음 이야기 (' + nextPost.lap + ') →'));
      nextBtn.appendChild(createEl('strong', '', nextPost.title));
      navLinks.appendChild(nextBtn);
    }

    articleRoot.appendChild(navLinks);

    window.scrollTo({ top: 0, behavior: 'auto' });
    updateProgressBar();
  }

  function showHomeView(sectionHash) {
    state.activePostId = null;
    if (viewArticle) viewArticle.hidden = true;
    if (viewHome) viewHome.hidden = false;
    document.title = 'KAMADA | 인간(KAMA)과 AI(빵대리)의 동행기';

    if (sectionHash && sectionHash !== '#home') {
      var target = document.querySelector(sectionHash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateProgressBar();
  }

  function navigateToHome() {
    if (window.location.hash.indexOf('#post/') === 0) {
      window.location.hash = '#stories';
    } else {
      showHomeView('#home');
    }
  }

  /* ---------------- Routing ---------------- */
  function handleHashRoute() {
    var hash = window.location.hash || '';
    if (hash.indexOf('#post/') === 0) {
      var postId = decodeURIComponent(hash.slice('#post/'.length));
      renderArticle(postId);
    } else {
      showHomeView(hash);
    }
  }

  /* ---------------- Reading Progress Bar ---------------- */
  var rafPending = false;
  function updateProgressBar() {
    if (!lapProgressFill) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    var docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    lapProgressFill.style.width = pct.toFixed(1) + '%';
  }

  function onScroll() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(function () {
      updateProgressBar();
      rafPending = false;
    });
  }

  /* ---------------- Initialization ---------------- */
  function init() {
    initTheme();

    if (statPostCount) {
      statPostCount.textContent = posts.length + '편';
    }
    if (dailyAuthorNote && config.dailyAuthorNote) {
      dailyAuthorNote.textContent = config.dailyAuthorNote;
    }

    renderPostList();

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.category = btn.getAttribute('data-category') || 'all';
        filterButtons.forEach(function (b) {
          var isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        renderPostList();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.query = e.target.value || '';
        renderPostList();
      });
    }

    if (backToListBtn) {
      backToListBtn.addEventListener('click', function () {
        window.location.hash = '#stories';
      });
    }

    window.addEventListener('hashchange', handleHashRoute);
    window.addEventListener('scroll', onScroll, { passive: true });

    handleHashRoute();
  }

  init();
})();
