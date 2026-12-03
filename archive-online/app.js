const data = window.ARCHIVE_DATA || { batches: [], totalRecords: 0, totalBatches: 0 };
const $ = (id) => document.getElementById(id);
const state = { search: '', room: '', style: '', input: '' };

const formatDate = (value) => {
  if (!value) return '未记录时间';
  return new Date(Number(value)).toLocaleString('zh-CN', { hour12: false });
};

const passLabel = (record) => ({
  pass: '可用',
  usable: '基本可用',
  basic_unusable: '基本不可用',
  unusable: '不可用'
}[record.testRating] || (record.status === 'failed' ? '生成失败' : '未评价'));

const passClass = (record) => ['pass', 'usable'].includes(record.testRating)
  ? 'pass'
  : ['basic_unusable', 'unusable'].includes(record.testRating) || record.status === 'failed'
    ? 'fail'
    : '';

function collectOptions(key) {
  const values = new Set();
  data.batches.forEach((batch) => {
    batch.cases.forEach((record) => {
      if (key === 'room') values.add(record.roomType);
      if (key === 'style') values.add(record.styleLabel);
      if (key === 'input') values.add(record.testInputModeLabel);
    });
  });
  return [...values].filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

function fillSelect(select, values) {
  select.innerHTML = '<option value="">全部</option>' + values.map((value) => (
    '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>'
  )).join('');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function filteredBatches() {
  return data.batches.map((batch) => {
    const cases = batch.cases.filter((record) => {
      const text = [
        batch.batchId, batch.label, record.testCaseId, record.roomType,
        record.styleLabel, record.testInputModeLabel,
        ...(record.products || []).map((product) => product.name + ' ' + product.customText)
      ].join(' ').toLowerCase();
      return (!state.search || text.includes(state.search.toLowerCase()))
        && (!state.room || record.roomType === state.room)
        && (!state.style || record.styleLabel === state.style)
        && (!state.input || record.testInputModeLabel === state.input);
    });
    return { ...batch, cases };
  }).filter((batch) => batch.cases.length);
}

function render() {
  const batches = filteredBatches();
  $('heroCount').textContent = data.totalBatches + ' 个批次 · ' + data.totalRecords + ' 条案例';
  $('resultSummary').textContent = '当前显示 ' + batches.reduce((sum, batch) => sum + batch.cases.length, 0) + ' 条案例，' + batches.length + ' 个批次';
  $('batchList').innerHTML = batches.length ? batches.map((batch, index) => {
    const evaluated = batch.cases.filter((record) => ['pass', 'usable', 'basic_unusable', 'unusable'].includes(record.testRating));
    const passed = evaluated.filter((record) => ['pass', 'usable'].includes(record.testRating)).length;
    const rate = evaluated.length ? Math.round(passed / evaluated.length * 100) : null;
    return '<article class="batch-card' + (index === 0 ? ' open' : '') + '">'
      + '<div class="batch-head" data-batch="' + escapeHtml(batch.batchId) + '">'
      + '<div><h2 class="batch-title">' + escapeHtml(batch.label) + '</h2>'
      + '<div class="batch-meta">' + escapeHtml(formatDate(batch.createdAt)) + ' · '
      + escapeHtml(batch.inputModes.join('、')) + ' · ' + escapeHtml(batch.styleLabels.join('、')) + '</div></div>'
      + '<div class="batch-stats"><span>' + batch.cases.length + ' 条</span><span>失败 ' + batch.failed + '</span>'
      + '<span class="rate">' + (rate == null ? '待评价' : '通过 ' + passed + '/' + evaluated.length + '（' + rate + '%）') + '</span></div></div>'
      + '<div class="batch-body"><div class="case-grid">'
      + batch.cases.map((record) => '<button class="case-card" type="button" data-case="' + escapeHtml(record.id) + '">'
        + '<div class="case-title"><span>' + escapeHtml(record.testCaseId || '案例') + ' · ' + escapeHtml(record.roomType) + '</span>'
        + '<span class="badge ' + passClass(record) + '">' + escapeHtml(passLabel(record)) + '</span></div>'
        + '<div class="case-meta">' + escapeHtml(record.styleLabel) + ' · ' + escapeHtml(record.testInputModeLabel) + '</div>'
        + '<div class="case-meta">' + escapeHtml((record.products || []).map((product) => product.name || product.customText).filter(Boolean).join('、') || '无商品图') + '</div>'
        + '</button>').join('')
      + '</div></div></article>';
  }).join('') : '<div class="empty">没有符合当前筛选条件的存档案例</div>';
}

function showCase(record) {
  const products = (record.products || []).map((product) => '<div class="product-item">位置 ' + product.position + ' · '
    + escapeHtml(product.name || '文字描述') + (product.customText ? '<br>' + escapeHtml(product.customText) : '') + '</div>').join('');
  $('caseDetail').innerHTML = '<div class="detail"><h2>' + escapeHtml(record.testCaseId || '存档案例') + ' · ' + escapeHtml(record.roomType) + '</h2>'
    + '<div class="detail-subtitle">' + escapeHtml(record.styleLabel) + ' · ' + escapeHtml(record.testInputModeLabel) + ' · ' + escapeHtml(formatDate(record.createdAt)) + '</div>'
    + '<div class="detail-grid">'
    + '<section class="detail-block"><h3>生成信息</h3><p>融合：' + escapeHtml(record.agentName || '统一融合') + '</p><p>最终模型：' + escapeHtml(record.imageModelLabel || '未记录') + '</p><p>状态：' + escapeHtml(passLabel(record)) + '</p></section>'
    + '<section class="detail-block"><h3>商品与文字输入</h3><div class="product-list">' + (products || '<div class="product-item">无商品图输入</div>') + '</div></section>'
    + '<section class="detail-block" style="grid-column:1/-1"><h3>最终发送提示词</h3><div class="prompt">' + escapeHtml(record.finalPrompt || '未记录最终提示词') + '</div></section>'
    + '</div></div>';
  $('caseDialog').showModal();
}

fillSelect($('roomFilter'), collectOptions('room'));
fillSelect($('styleFilter'), collectOptions('style'));
fillSelect($('inputFilter'), collectOptions('input'));

['searchInput', 'roomFilter', 'styleFilter', 'inputFilter'].forEach((id) => {
  $(id).addEventListener(id === 'searchInput' ? 'input' : 'change', (event) => {
    if (id === 'searchInput') state.search = event.target.value.trim();
    if (id === 'roomFilter') state.room = event.target.value;
    if (id === 'styleFilter') state.style = event.target.value;
    if (id === 'inputFilter') state.input = event.target.value;
    render();
  });
});

$('clearFilters').addEventListener('click', () => {
  state.search = state.room = state.style = state.input = '';
  $('searchInput').value = '';
  $('roomFilter').value = $('styleFilter').value = $('inputFilter').value = '';
  render();
});
$('batchList').addEventListener('click', (event) => {
  const head = event.target.closest('.batch-head');
  if (head) head.closest('.batch-card').classList.toggle('open');
  const card = event.target.closest('[data-case]');
  if (card) {
    const record = data.batches.flatMap((batch) => batch.cases).find((item) => item.id === card.dataset.case);
    if (record) showCase(record);
  }
});
$('dialogClose').addEventListener('click', () => $('caseDialog').close());
render();
