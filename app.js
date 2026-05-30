(function () {
  'use strict';

  const STORAGE_KEY = 'meishi-cards';

  // --- データ層 ---

  const loadCards = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

  const saveCards = (cards) => localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));

  const seedIfEmpty = () => {
    const cards = loadCards();
    if (cards.length > 0) return;
    const now = Date.now();
    saveCards([
      {
        id: String(now - 2000),
        name: '鈴木 花子',
        company: '株式会社フロンティア総合',
        title: '代表取締役',
        email: 'hanako@frontier-so.example',
        phone: '03-1234-5678',
        memo: '春の展示会で名刺交換。来月アポ予定。',
        createdAt: new Date(now - 2000).toISOString(),
      },
      {
        id: String(now - 1000),
        name: '中村 健一',
        company: 'ネクストブリッジ合同会社',
        title: 'プロダクトマネージャー',
        email: 'kenichi@nextbridge.example',
        phone: '090-9876-5432',
        memo: 'SNSで繋がっている。SaaS系に詳しい。',
        createdAt: new Date(now - 1000).toISOString(),
      },
      {
        id: String(now),
        name: '大橋 美咲',
        company: 'アーバンデザインオフィス',
        title: 'シニアデザイナー',
        email: 'misaki@udo.example',
        phone: '',
        memo: '勉強会で知り合い。UI/UX専門。',
        createdAt: new Date(now).toISOString(),
      },
    ]);
  };

  // --- 状態 ---

  let currentId = null;   // 選択中の名刺ID
  let isNew = false;      // フォームが新規登録モードか

  // --- DOM取得 ---

  const $ = (id) => document.getElementById(id);

  // --- ペイン切替 ---

  const PANES = ['pane-empty', 'pane-detail', 'pane-form'];

  const showPane = (name) => {
    PANES.forEach((p) => $( p).classList.toggle('hidden', p !== name));
  };

  // --- リスト描画 ---

  const renderList = (query = '') => {
    const cards = loadCards().sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const q = query.trim().toLowerCase();
    const filtered = q
      ? cards.filter((c) =>
          [c.name, c.company, c.title].some((v) => (v || '').toLowerCase().includes(q))
        )
      : cards;

    const list = $('card-list');
    list.innerHTML = '';

    if (filtered.length === 0) {
      list.innerHTML = '<p class="text-xs text-gray-400 text-center mt-6">該当する名刺がありません</p>';
      return;
    }

    filtered.forEach((card) => {
      const el = document.createElement('div');
      el.className =
        'card-item px-3 py-3 rounded-lg cursor-pointer border transition-colors ' +
        (card.id === currentId
          ? 'border-[#c15f3c] bg-orange-50'
          : 'border-transparent hover:bg-gray-50');
      el.dataset.id = card.id;
      el.innerHTML = `
        <p class="text-sm font-semibold text-gray-900 truncate">${esc(card.name)}</p>
        <p class="text-xs text-gray-500 truncate">${esc(card.company)}</p>
        ${card.title ? `<p class="text-xs text-gray-400 truncate">${esc(card.title)}</p>` : ''}
      `;
      el.addEventListener('click', () => selectCard(card.id));
      list.appendChild(el);
    });
  };

  // --- 詳細表示 ---

  const showDetail = (card) => {
    $('detail-name').textContent = card.name;
    $('detail-title').textContent = card.title || '';
    $('detail-company').textContent = card.company;

    const emailRow = $('detail-email-row');
    const emailEl = $('detail-email');
    if (card.email) {
      emailEl.textContent = card.email;
      emailEl.href = `mailto:${card.email}`;
      emailRow.classList.remove('hidden');
    } else {
      emailRow.classList.add('hidden');
    }

    const phoneRow = $('detail-phone-row');
    if (card.phone) {
      $('detail-phone').textContent = card.phone;
      phoneRow.classList.remove('hidden');
    } else {
      phoneRow.classList.add('hidden');
    }

    const memoRow = $('detail-memo-row');
    if (card.memo) {
      $('detail-memo').textContent = card.memo;
      memoRow.classList.remove('hidden');
    } else {
      memoRow.classList.add('hidden');
    }

    const d = new Date(card.createdAt);
    $('detail-date').textContent = `登録日: ${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    showPane('pane-detail');
  };

  const selectCard = (id) => {
    currentId = id;
    const card = loadCards().find((c) => c.id === id);
    if (!card) return;
    renderList($('search-box').value);
    showDetail(card);
  };

  // --- フォーム操作 ---

  const openFormNew = () => {
    isNew = true;
    currentId = null;
    $('form-title').textContent = '新規登録';
    ['name', 'company', 'title', 'email', 'phone', 'memo'].forEach(
      (k) => ($(`field-${k}`).value = '')
    );
    hideFormError();
    renderList($('search-box').value);
    showPane('pane-form');
  };

  const openFormEdit = () => {
    const card = loadCards().find((c) => c.id === currentId);
    if (!card) return;
    isNew = false;
    $('form-title').textContent = '編集';
    ['name', 'company', 'title', 'email', 'phone', 'memo'].forEach(
      (k) => ($(`field-${k}`).value = card[k] || '')
    );
    hideFormError();
    showPane('pane-form');
  };

  const getFormValues = () => ({
    name: $('field-name').value.trim(),
    company: $('field-company').value.trim(),
    title: $('field-title').value.trim(),
    email: $('field-email').value.trim(),
    phone: $('field-phone').value.trim(),
    memo: $('field-memo').value.trim(),
  });

  const showFormError = (msg) => {
    const el = $('form-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  };

  const hideFormError = () => $('form-error').classList.add('hidden');

  // --- 保存 ---

  const saveCard = () => {
    const vals = getFormValues();
    if (!vals.name) return showFormError('氏名は必須です');
    if (!vals.company) return showFormError('会社名は必須です');

    const cards = loadCards();

    if (isNew) {
      const card = { id: String(Date.now()), createdAt: new Date().toISOString(), ...vals };
      cards.unshift(card);
      saveCards(cards);
      currentId = card.id;
    } else {
      const idx = cards.findIndex((c) => c.id === currentId);
      if (idx === -1) return;
      cards[idx] = { ...cards[idx], ...vals };
      saveCards(cards);
    }

    renderList($('search-box').value);
    showDetail(loadCards().find((c) => c.id === currentId));
  };

  // --- 削除 ---

  const deleteCard = () => {
    if (!window.confirm('この名刺を削除しますか？')) return;
    const cards = loadCards().filter((c) => c.id !== currentId);
    saveCards(cards);
    currentId = null;
    renderList($('search-box').value);
    showPane('pane-empty');
  };

  // --- キャンセル ---

  const cancelForm = () => {
    if (isNew) {
      showPane('pane-empty');
    } else {
      const card = loadCards().find((c) => c.id === currentId);
      if (card) showDetail(card);
      else showPane('pane-empty');
    }
  };

  // --- ユーティリティ ---

  const esc = (str) =>
    (str || '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

  // --- イベント登録 ---

  const bindEvents = () => {
    $('btn-new').addEventListener('click', openFormNew);
    $('btn-edit').addEventListener('click', openFormEdit);
    $('btn-delete').addEventListener('click', deleteCard);
    $('btn-save').addEventListener('click', saveCard);
    $('btn-cancel').addEventListener('click', cancelForm);
    $('search-box').addEventListener('input', (e) => renderList(e.target.value));
  };

  // --- 初期化 ---

  const init = () => {
    seedIfEmpty();
    bindEvents();
    renderList();
    showPane('pane-empty');
  };

  init();
})();
