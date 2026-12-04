const staticData = window.ARCHIVE_DATA || { batches: [] };
const state = { records: [], batches: [], selectedBatchId: '', selectedRecordId: '', search: '', room: '', style: '', input: '', objectUrls: [] };
const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const modeLabel = { image: '商品图', text: '文字描述', image_text: '商品图+文字' };
const ARCHIVE_MANUAL_STATS = {
  'B20261130-182935': { passed: 40, evaluated: 50, failed: 0 },
  'B20261129-234328': { passed: 41, evaluated: 50, failed: 0 },
  'B20261129-221327': { passed: 43, evaluated: 50, failed: 0 },
  'B20261129-205754': { passed: 39, evaluated: 50, failed: 0 },
  'B20261129-200200': { passed: 42, evaluated: 50, failed: 0 },
  'B20261129-190246': { passed: 41, evaluated: 50, failed: 0 },
  'B20261129-090157': { passed: 40, evaluated: 43, failed: 0 },
  'B20261128-164328': { passed: 41, evaluated: 45, failed: 0 },
  'B20261128-114337': { passed: 42, evaluated: 46, failed: 0 },
  'B20261128-104138': { passed: 49, evaluated: 50, failed: 0 },
  'B20261128-094433': { passed: 45, evaluated: 50, failed: 0 },
  'B20261128-001650': { passed: 44, evaluated: 50, failed: 0 },
  'B20261127-224940': { passed: 43, evaluated: 50, failed: 0 },
  'B20261127-213509': { passed: 45, evaluated: 50, failed: 0 },
  'B20261127-185143': { passed: 45, evaluated: 50, failed: 0 },
  'B20261127-150745': { passed: 42, evaluated: 48, failed: 2 },
  'B20261127-132242': { passed: 44, evaluated: 49, failed: 1 },
  'B20261127-120859': { passed: 46, evaluated: 50, failed: 0 },
  'B20261127-104921': { passed: 43, evaluated: 50, failed: 0 },
  'B20261126-230923': { passed: 45, evaluated: 50, failed: 0 },
  'B20261126-205957': { passed: 42, evaluated: 49, failed: 1 },
  'B20261126-180929': { passed: 38, evaluated: 43, failed: 0 }
};
const MANUAL_RATING_CODES = {
  'B20261126-180929': 'xxxxxxxppppppppppppppppppnpnppupupppbpbppbpupppppp',
  'B20261126-205957': 'pppuunppppppppppupunppuppnpbpppppbupxpnpbppppppppp',
  'B20261126-230923': 'pppupupppupuuppppppbpppupppbppupnbpppppppbpppppppp',
  'B20261127-104921': 'uppppppppnppppppppppppupppppppbpnpppnnnpppppppppbp',
  'B20261127-120859': 'pppppupppppppppnpppbppppppppppupubuppppppppuppbppp',
  'B20261127-132242': 'pppppuppppppxpppuppnupppppppppbpupupppppppnpppuunn',
  'B20261127-150745': 'ppppuupppxpnppppxppnnppupuppppbpupupppppppppppppbn',
  'B20261127-185143': 'puppppppppupppppnupnuuppppppppupuppnpuupupbbppuupp',
  'B20261127-213509': 'pppupupppppppppppppnnppuppppnpnppuupbupppppppppppp',
  'B20261127-224940': 'pppubuppppppppppnppnpbpupppppuupubuppppbuppnpppupp',
  'B20261128-001650': 'pupuuuuppnupppppnppppnpupppuupnpupppppuppppnpppupb',
  'B20261128-094433': 'upppnupppppppbppppppppunpppbpuupupupuppppppnpppppp',
  'B20261128-104138': 'pppppuppppppppppppuppppppuppppppppupuppppppppppn',
  'B20261128-114337': 'pppupnppuxpppppppppppxxxppppppupbpupppupnpuuuppppn',
  'B20261128-164328': 'bppppppppppppxppnxxpxxpppppnppppuuuppppppnpppppppp',
  'B20261129-090157': 'pppxxxppxxpxpxpppppnppppnpppnpppupuppppppppppppppp',
  'B20261129-190246': 'pppuuuupupppppppbppbnnpppnppppppnpupuppppbpppnpnpp',
  'B20261129-200200': 'pppuuupppnpppppupppunpuuunpuppupupuppbbppbbpppppbu',
  'B20261129-205754': 'pppppbpbpnppppppnpnunupppnpppuupbpuuppupbnpppppbpp',
  'B20261129-221327': 'pppuuupupnpppppnuppnnppnpbppppupnpupppppppppuppupp',
  'B20261129-234328': 'pppupbpppbppnpppbppbnppppuupppnpupupppnppbpppppppp',
  'B20261130-182935': 'ppbuuupppnpppnppnppunppupbuppnppnpuppppppnuppuupbp'
};

function formatDate(value) {
  return value ? new Date(Number(value)).toLocaleString('zh-CN', { hour12: false }) : '未记录时间';
}
function ratingLabel(record) {
  return { pass: '可用', usable: '基本可用', basic_unusable: '基本不可用', unusable: '不可用' }[record.testRating]
    || (record.status === 'failed' ? '生成失败' : '未评价');
}
function ratingClass(record) {
  return ['pass', 'usable'].includes(record.testRating) ? 'pass'
    : ['basic_unusable', 'unusable'].includes(record.testRating) || record.status === 'failed' ? 'fail' : '';
}
function mediaUrl(media) {
  if (!media) return '';
  if (media.blob instanceof Blob && media.blob.size) {
    const url = URL.createObjectURL(media.blob);
    state.objectUrls.push(url);
    return url;
  }
  return media.url || media.remoteUrl || '';
}
function localProductUrl(name) {
  if (!name) return '';
  return 'products/' + encodeURIComponent(name);
}
function normalizeRecord(record) {
  const codeString = MANUAL_RATING_CODES[record.testBatchId] || '';
  const caseNumber = Number(String(record.testCaseId || '').match(/\d+$/)?.[0] || 0);
  const manualCode = caseNumber > 0 ? codeString[caseNumber - 1] : '';
  const manualRating = { p: 'pass', u: 'usable', b: 'basic_unusable', n: 'unusable' }[manualCode] || '';
  const products = (record.products || []).map((product) => ({
    ...product,
    imageUrl: mediaUrl(record.inputs?.products?.find((item) => Number(item.position) === Number(product.position)))
      || localProductUrl(product.name)
  }));
  return {
    ...record,
    testRating: manualRating || record.testRating || '',
    roomType: record.roomType || '未指定',
    styleLabel: record.styleLabel || '未指定风格',
    testInputModeLabel: record.testInputModeLabel || modeLabel[record.testInputMode] || '未记录输入方式',
    inputs: { sourceUrl: mediaUrl(record.inputs?.source), annotatedUrl: mediaUrl(record.inputs?.annotated), products },
    resultUrl: mediaUrl(record.results?.[0])
  };
}
function openHistoryDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const request = indexedDB.open('rough-image-generation-history', 2);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB unavailable'));
  });
}
async function readLocalRecords() {
  const database = await openHistoryDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('generations', 'readonly');
    const request = transaction.objectStore('generations').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Archive read failed'));
  });
}
function groupRecords(records) {
  const map = new Map();
  records.forEach((record) => {
    const batchId = record.testBatchId || record.id;
    if (!map.has(batchId)) map.set(batchId, []);
    map.get(batchId).push(record);
  });
  return [...map.entries()].map(([batchId, cases]) => {
    cases.sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
    const first = cases[0] || {};
    return {
      batchId, label: first.testBatchLabel || ('批量测试 · ' + batchId), createdAt: first.createdAt, cases,
      roomTypes: [...new Set(cases.map((item) => item.roomType).filter(Boolean))],
      styleLabels: [...new Set(cases.map((item) => item.styleLabel).filter(Boolean))],
      inputModes: [...new Set(cases.map((item) => item.testInputModeLabel).filter(Boolean))]
    };
  }).sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
}
function filteredBatches() {
  return state.batches.map((batch) => ({
    ...batch,
    cases: batch.cases.filter((record) => {
      const text = [record.testCaseId, record.roomType, record.styleLabel, record.testInputModeLabel,
        ...(record.products || []).map((item) => item.name || item.customText || '')].join(' ').toLowerCase();
      return (!state.search || text.includes(state.search.toLowerCase()))
        && (!state.room || record.roomType === state.room)
        && (!state.style || record.styleLabel === state.style)
        && (!state.input || record.testInputModeLabel === state.input);
    })
  })).filter((batch) => batch.cases.length);
}
function fillFilters() {
  const values = { room: new Set(), style: new Set(), input: new Set() };
  state.records.forEach((record) => {
    values.room.add(record.roomType); values.style.add(record.styleLabel); values.input.add(record.testInputModeLabel);
  });
  const fill = (id, set) => {
    $(id).innerHTML = '<option value="">全部</option>' + [...set].filter(Boolean).sort((a, b) => a.localeCompare(b, 'zh-CN'))
      .map((value) => '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>').join('');
  };
  fill('roomFilter', values.room); fill('styleFilter', values.style); fill('inputFilter', values.input);
}
function renderBatchList() {
  const batches = filteredBatches();
  if (!batches.some((batch) => batch.batchId === state.selectedBatchId)) state.selectedBatchId = batches[0]?.batchId || '';
  $('heroCount').textContent = state.batches.length + ' 个批次 · ' + state.records.length + ' 条案例';
  $('resultSummary').textContent = '当前显示 ' + batches.reduce((sum, batch) => sum + batch.cases.length, 0) + ' 条案例，' + batches.length + ' 个批次';
  $('batchList').innerHTML = batches.length ? batches.map((batch) => {
    const manual = ARCHIVE_MANUAL_STATS[batch.batchId];
    const evaluated = manual ? manual.evaluated : batch.cases.filter((record) => ['pass', 'usable', 'basic_unusable', 'unusable'].includes(record.testRating)).length;
    const passed = manual ? manual.passed : batch.cases.filter((record) => ['pass', 'usable'].includes(record.testRating)).length;
    const failed = manual ? manual.failed : batch.cases.filter((record) => record.status === 'failed').length;
    const rate = evaluated ? Math.round(passed / evaluated * 100) + '%' : '待评价';
    return '<button class="batch-list-item ' + (batch.batchId === state.selectedBatchId ? 'active' : '') + '" data-batch-id="' + escapeHtml(batch.batchId) + '"><strong>'
      + escapeHtml(batch.label) + '</strong><small>' + escapeHtml(formatDate(batch.createdAt)) + '</small><small>' + batch.cases.length + ' 条 · 通过 ' + passed + '/' + evaluated + '（' + escapeHtml(rate) + '） · 失败 ' + failed + '</small></button>';
  }).join('') : '<div class="empty">没有符合条件的批次</div>';
  renderSelectedBatch(batches.find((batch) => batch.batchId === state.selectedBatchId));
}
function renderSelectedBatch(batch) {
  if (!batch) {
    $('reviewTitle').textContent = '请选择一个批次'; $('reviewSubtitle').textContent = ''; $('reviewProgress').textContent = '';
    $('caseList').innerHTML = ''; $('caseInfo').innerHTML = ''; setImage('sourceImage', 'sourceEmpty', ''); setImage('resultImage', 'resultEmpty', ''); return;
  }
  const index = Math.max(0, batch.cases.findIndex((record) => record.id === state.selectedRecordId));
  state.selectedRecordId = batch.cases[index]?.id || '';
  $('reviewTitle').textContent = batch.label;
  $('reviewSubtitle').textContent = formatDate(batch.createdAt) + ' · ' + batch.cases.length + ' 条案例 · ' + batch.styleLabels.join('、');
  $('reviewProgress').textContent = (index + 1) + ' / ' + batch.cases.length;
  $('caseList').innerHTML = batch.cases.map((record) => '<button class="case-list-item ' + (record.id === state.selectedRecordId ? 'active' : '') + '" data-case-id="' + escapeHtml(record.id) + '">'
    + (record.resultUrl ? '<img src="' + escapeHtml(record.resultUrl) + '" alt="">' : '<span class="case-thumb-empty">无结果图<br>本地预览可恢复</span>')
    + '<span><strong>' + escapeHtml(record.testCaseId || '案例') + ' · ' + escapeHtml(record.roomType) + '</strong><span>' + escapeHtml(record.styleLabel)
    + '</span><span class="badge ' + ratingClass(record) + '">' + escapeHtml(ratingLabel(record)) + '</span></span></button>').join('');
  renderCaseDetail(batch.cases[index]);
}
function setImage(imageId, emptyId, url) {
  const image = $(imageId); const empty = $(emptyId);
  image.onerror = () => {
    image.hidden = true;
    image.removeAttribute('src');
    empty.hidden = false;
  };
  image.hidden = !url; empty.hidden = Boolean(url);
  if (url) image.src = url; else image.removeAttribute('src');
}
function renderCaseDetail(record) {
  if (!record) return;
  setImage('sourceImage', 'sourceEmpty', record.inputs?.sourceUrl || '');
  setImage('resultImage', 'resultEmpty', record.resultUrl || '');
  const products = (record.products || []).map((product) => {
    const imageUrl = product.imageUrl || localProductUrl(product.name);
    return '<div class="reference-item">'
    + (imageUrl ? '<img src="' + escapeHtml(imageUrl) + '" alt="" style="width:92px;height:68px;object-fit:contain;float:left;margin-right:8px;border-radius:4px;background:#f1f1f1">' : '')
    + '<b>位置 ' + product.position + '</b> · ' + escapeHtml(product.name || '文字描述')
    + (product.customText ? '<br>' + escapeHtml(product.customText) : '') + '</div>';
  }).join('');
  $('caseInfo').innerHTML = '<h3>' + escapeHtml(record.testCaseId || '案例') + ' · ' + escapeHtml(record.roomType) + '</h3>'
    + '<div class="info-row"><b>空间状态</b><span>' + escapeHtml(record.sceneMode === 'finished_empty' ? '精装空房' : '毛坯房全案') + '</span></div>'
    + '<div class="info-row"><b>房间类型</b><span>' + escapeHtml(record.roomType) + '</span></div>'
    + '<div class="info-row"><b>风格</b><span>' + escapeHtml(record.styleLabel) + '</span></div>'
    + '<div class="info-row"><b>融合链路</b><span>' + escapeHtml(record.agentName || '统一融合') + '</span></div>'
    + '<div class="info-row"><b>最终模型</b><span>' + escapeHtml(record.imageModelLabel || '未记录') + '</span></div>'
    + '<div class="info-row"><b>人工评价</b><span class="badge ' + ratingClass(record) + '">' + escapeHtml(ratingLabel(record)) + '</span></div>'
    + '<div class="info-section"><h4>点位与参考输入</h4><div class="reference-list">' + (products || '<div class="reference-item">无商品图输入</div>') + '</div></div>'
    + '<details><summary>查看最终发送提示词</summary><div class="prompt">' + escapeHtml(record.finalPrompt || '未记录') + '</div></details>';
}
function wireEvents() {
  $('searchInput').addEventListener('input', (event) => { state.search = event.target.value.trim(); renderBatchList(); });
  $('roomFilter').addEventListener('change', (event) => { state.room = event.target.value; renderBatchList(); });
  $('styleFilter').addEventListener('change', (event) => { state.style = event.target.value; renderBatchList(); });
  $('inputFilter').addEventListener('change', (event) => { state.input = event.target.value; renderBatchList(); });
  $('clearFilters').addEventListener('click', () => {
    state.search = state.room = state.style = state.input = '';
    $('searchInput').value = ''; $('roomFilter').value = $('styleFilter').value = $('inputFilter').value = '';
    renderBatchList();
  });
  $('batchList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-batch-id]');
    if (button) { state.selectedBatchId = button.dataset.batchId; state.selectedRecordId = ''; renderBatchList(); }
  });
  $('caseList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-case-id]');
    if (!button) return;
    state.selectedRecordId = button.dataset.caseId;
    renderSelectedBatch(state.batches.find((item) => item.batchId === state.selectedBatchId));
  });
}
async function boot() {
  let localRecords = [];
  try { localRecords = await readLocalRecords(); } catch { localRecords = []; }
  // Same-origin local preview can read the browser's full history store, including
  // image blobs. Keep only the exported archive batches, then fall back to the
  // static metadata used by the published page.
  const archiveBatchIds = new Set(staticData.batches.map((batch) => batch.batchId));
  const localArchiveRecords = localRecords.filter((record) => archiveBatchIds.has(record.testBatchId));
  state.records = (localArchiveRecords.length ? localArchiveRecords : staticData.batches.flatMap((batch) => batch.cases))
    .map(normalizeRecord);
  if (!state.records.length) state.records = staticData.batches.flatMap((batch) => batch.cases).map(normalizeRecord);
  state.batches = groupRecords(state.records); fillFilters(); wireEvents(); renderBatchList();
}
boot();
