import { createServer } from 'node:http';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { basename, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const env = await loadEnvironment(join(root, '.env'));
const port = Number(process.env.PORT || 4174);
const host = process.env.HOST || '127.0.0.1';
const difyBaseUrl = String(env.DIFY_BASE_URL || 'https://agent-server.kujiale.com/v1').replace(/\/$/, '');
const difyKeys = {
  rough_shell: env.ROUGH_DIFY_API_KEY || '',
  finished_empty: env.FINISHED_DIFY_API_KEY || ''
};
const difyUser = 'canvas-lab-local';
const desktopRoot = join(process.env.USERPROFILE || 'C:\\Users\\Admin', 'Desktop');
const productLibraryRoot = env.PRODUCT_LIBRARY_ROOT || join(desktopRoot, '商品图');
const batchSourceRoot = env.BATCH_SOURCE_ROOT || join(desktopRoot, '空房 50组全量');
let batchSourceIndexPromise = null;
let productLibraryIndexPromise = null;
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
};

async function loadEnvironment(path) {
  let content = '';
  try {
    content = await readFile(path, 'utf8');
  } catch {
    return {};
  }
  return Object.fromEntries(content.split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return null;
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex < 1) return null;
    const name = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
    return [name, value];
  }).filter(Boolean));
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(Buffer.byteLength(body)),
    'cache-control': 'no-store'
  });
  res.end(body);
}

async function readJsonBody(req, limitBytes = 60 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limitBytes) throw Object.assign(new Error('Request body is too large'), { statusCode: 413 });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
  }
}

async function saveFixedBatchSnapshot(body) {
  if (!body || !Array.isArray(body.cases) || !body.cases.length || body.cases.length > 100) {
    throw Object.assign(new Error('Invalid fixed batch snapshot'), { statusCode: 400 });
  }
  const backupDirectory = join(root, 'backups');
  await mkdir(backupDirectory, { recursive: true });
  const latestName = 'fixed-batch-plan-latest.json';
  const datedName = 'fixed-batch-plan-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
  const content = JSON.stringify(body, null, 2);
  await Promise.all([
    writeFile(join(backupDirectory, latestName), content, 'utf8'),
    writeFile(join(backupDirectory, datedName), content, 'utf8')
  ]);
  return {
    file: 'backups/' + latestName,
    archive: 'backups/' + datedName,
    cases: body.cases.length
  };
}

async function saveBatchHistoryArchive(body) {
  const batchId = String(body?.batchId || '');
  if (!/^B\d{8}-\d{6}$/.test(batchId) || !Array.isArray(body?.records) || !body.records.length) {
    throw Object.assign(new Error('Invalid batch history archive'), { statusCode: 400 });
  }
  const backupDirectory = join(root, 'backups');
  await mkdir(backupDirectory, { recursive: true });
  const fileName = 'history-' + batchId + '.json';
  await writeFile(join(backupDirectory, fileName), JSON.stringify(body, null, 2), 'utf8');
  return {
    file: 'backups/' + fileName,
    records: body.records.length
  };
}

async function deleteBatchHistoryArchive(batchId) {
  const normalizedBatchId = String(batchId || '');
  if (!/^B\d{8}-\d{6}$/.test(normalizedBatchId)) {
    throw Object.assign(new Error('Invalid batch history archive id'), { statusCode: 400 });
  }
  const filePath = join(root, 'backups', 'history-' + normalizedBatchId + '.json');
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return { batchId: normalizedBatchId, deleted: true };
}

async function listBatchHistoryArchives() {
  const backupDirectory = join(root, 'backups');
  let files = [];
  try {
    files = await readdir(backupDirectory);
  } catch {
    return [];
  }
  const archives = [];
  for (const fileName of files) {
    const match = fileName.match(/^history-(B\d{8}-\d{6})\.json$/);
    if (!match) continue;
    try {
      const archive = JSON.parse(await readFile(join(backupDirectory, fileName), 'utf8'));
      const records = Array.isArray(archive.records) ? archive.records : [];
      archives.push({
        batchId: match[1],
        records: records.length,
        archivedAt: archive.archivedAt || 0
      });
    } catch {
      // Ignore incomplete or invalid backup files and keep valid archives visible.
    }
  }
  return archives.sort((left, right) => right.batchId.localeCompare(left.batchId));
}

async function readBatchHistoryArchive(batchId) {
  const normalizedBatchId = String(batchId || '');
  if (!/^B\d{8}-\d{6}$/.test(normalizedBatchId)) {
    throw Object.assign(new Error('Invalid batch history archive id'), { statusCode: 400 });
  }
  const filePath = join(root, 'backups', 'history-' + normalizedBatchId + '.json');
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([\s\S]+)$/i);
  if (!match) throw Object.assign(new Error('Invalid image data'), { statusCode: 400 });
  return {
    mimeType: match[1].toLowerCase().replace('image/jpg', 'image/jpeg'),
    buffer: Buffer.from(match[2], 'base64')
  };
}

async function parseRemoteJson(response, action) {
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const message = data.message || data.error?.message || data.code || action + ' failed (' + response.status + ')';
    throw Object.assign(new Error(message), { statusCode: response.status >= 500 ? 502 : response.status });
  }
  return data;
}

async function uploadDifyImage(image, apiKey, index) {
  const { mimeType, buffer } = parseDataUrl(image?.dataUrl || image);
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.split('/')[1];
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), image?.name || ('input-' + index + '.' + extension));
  form.append('user', difyUser);
  const response = await fetch(difyBaseUrl + '/files/upload', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + apiKey },
    body: form,
    signal: AbortSignal.timeout(120000)
  });
  const uploaded = await parseRemoteJson(response, 'Dify file upload');
  if (!uploaded.id) throw Object.assign(new Error('Dify file upload returned no file id'), { statusCode: 502 });
  return {
    type: 'image',
    transfer_method: 'local_file',
    upload_file_id: uploaded.id
  };
}

async function runDifyFusion(body) {
  const sceneMode = body.sceneMode === 'finished_empty' ? 'finished_empty' : 'rough_shell';
  const apiKey = difyKeys[sceneMode];
  if (!apiKey) throw Object.assign(new Error('Dify API Key is not configured for ' + sceneMode), { statusCode: 503 });
  if (!Array.isArray(body.images) || body.images.length < 2 || body.images.length > 5) {
    throw Object.assign(new Error('Dify fusion requires 2 to 5 images'), { statusCode: 400 });
  }
  const uploadedImages = await Promise.all(
    body.images.map((image, index) => uploadDifyImage(image, apiKey, index + 1))
  );
  const inputs = {
    ...(body.inputs && typeof body.inputs === 'object' ? body.inputs : {}),
    images: uploadedImages
  };
  const response = await fetch(difyBaseUrl + '/workflows/run', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      inputs,
      response_mode: 'blocking',
      user: difyUser
    }),
    signal: AbortSignal.timeout(10 * 60 * 1000)
  });
  const result = await parseRemoteJson(response, 'Dify workflow');
  const workflowData = result.data || {};
  if (workflowData.status && workflowData.status !== 'succeeded') {
    throw Object.assign(new Error(workflowData.error || 'Dify workflow status: ' + workflowData.status), { statusCode: 502 });
  }
  return {
    sceneMode,
    workflowRunId: result.workflow_run_id || workflowData.id || '',
    taskId: result.task_id || '',
    status: workflowData.status || 'succeeded',
    outputs: workflowData.outputs || {},
    elapsedTime: workflowData.elapsed_time ?? null
  };
}

function isAllowedRemoteImageUrl(value) {
  try {
    const target = new URL(value);
    if (target.protocol !== 'https:') return false;
    const hostname = target.hostname.toLowerCase();
    if (
      hostname === 'localhost'
      || hostname === '::1'
      || hostname.endsWith('.local')
      || /^127\./.test(hostname)
      || /^10\./.test(hostname)
      || /^192\.168\./.test(hostname)
      || /^169\.254\./.test(hostname)
      || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
    ) return false;
    return true;
  } catch {
    return false;
  }
}

async function proxyRemoteImage(url, res) {
  const remoteUrl = url.searchParams.get('url') || '';
  if (!isAllowedRemoteImageUrl(remoteUrl)) {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Invalid image URL');
    return;
  }

  let response;
  try {
    response = await fetch(remoteUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(90000),
      headers: { 'user-agent': 'CanvasLab/0.1 image-cache' }
    });
  } catch (error) {
    console.warn('Image proxy fetch failed; redirecting the browser to the original URL.', error);
    res.writeHead(302, {
      location: remoteUrl,
      'cache-control': 'no-store'
    });
    res.end();
    return;
  }
  if (!response.ok) {
    res.writeHead(response.status, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Remote image request failed');
    return;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().startsWith('image/')) {
    res.writeHead(415, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Remote response is not an image');
    return;
  }

  const body = Buffer.from(await response.arrayBuffer());
  if (body.length > 30 * 1024 * 1024) {
    res.writeHead(413, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Remote image is too large');
    return;
  }
  res.writeHead(200, {
    'content-type': contentType,
    'content-length': String(body.length),
    'cache-control': 'private, max-age=86400'
  });
  res.end(body);
}

async function scanBatchSourceDirectory(directory, depth, primary, fallback) {
  if (depth > 2) return;
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      await scanBatchSourceDirectory(join(directory, entry.name), depth + 1, primary, fallback);
      continue;
    }
    if (!entry.isFile() || !/\.(?:png|jpe?g|jfif|webp)$/i.test(entry.name)) continue;
    const filePath = join(directory, entry.name);
    const primaryMatch = entry.name.match(/^TC-(\d{3})(?:\b|[\s_-])/i);
    if (primaryMatch && !primary.has(primaryMatch[1])) {
      primary.set(primaryMatch[1], { path: filePath, fallback: false });
      continue;
    }
    const fallbackMatch = entry.name.match(/^orig_(\d{3})\.(?:png|jpe?g|jfif|webp)$/i);
    if (fallbackMatch && directory.toLowerCase().includes('.thumbs_v2') && !fallback.has(fallbackMatch[1])) {
      fallback.set(fallbackMatch[1], { path: filePath, fallback: true });
    }
  }
}

async function getBatchSourceIndex() {
  if (!batchSourceIndexPromise) {
    batchSourceIndexPromise = (async () => {
      const primary = new Map();
      const fallback = new Map();
      await scanBatchSourceDirectory(batchSourceRoot, 0, primary, fallback);
      await scanBatchSourceDirectory(desktopRoot, 0, primary, fallback);
      return new Map([...fallback, ...primary]);
    })();
  }
  return batchSourceIndexPromise;
}

async function refreshBatchSourceIndex() {
  batchSourceIndexPromise = null;
  return getBatchSourceIndex();
}

async function serveBatchSourceImage(url, res) {
  const caseId = String(url.searchParams.get('caseId') || '').toUpperCase();
  const match = caseId.match(/^TC-(\d{3})$/);
  if (!match) {
    sendJson(res, 400, { message: 'Invalid batch case id' });
    return;
  }
  let source = (await getBatchSourceIndex()).get(match[1]);
  if (!source || source.fallback) {
    source = (await refreshBatchSourceIndex()).get(match[1]);
  }
  if (!source) {
    sendJson(res, 404, { message: 'No local source image found for ' + caseId });
    return;
  }
  const body = await readFile(source.path);
  res.writeHead(200, {
    'content-type': mime[extname(source.path).toLowerCase()] || 'application/octet-stream',
    'content-length': String(body.length),
    'cache-control': 'no-store',
    'x-batch-source-name': encodeURIComponent(basename(source.path)),
    'x-batch-source-fallback': source.fallback ? '1' : '0'
  });
  res.end(body);
}

function normalizeProductName(value) {
  return String(value || '')
    .replace(/\.(?:png|jpe?g|jfif|webp)$/i, '')
    .replace(/[（(]\d+[）)]/g, '')
    .replace(/\d+/g, '')
    .replace(/[\s_.\-—]+/g, '')
    .toLowerCase();
}

async function scanProductLibrary(directory, rootDirectory, files) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await scanProductLibrary(path, rootDirectory, files);
    } else if (entry.isFile() && /\.(?:png|jpe?g|jfif|webp)$/i.test(entry.name)) {
      files.push({
        name: entry.name,
        relativeName: path.slice(rootDirectory.length + 1),
        path,
        normalized: normalizeProductName(entry.name)
      });
    }
  }
}

async function getProductLibraryIndex() {
  if (!productLibraryIndexPromise) {
    productLibraryIndexPromise = (async () => {
      const files = [];
      await scanProductLibrary(productLibraryRoot, productLibraryRoot, files);
      files.sort((left, right) => left.relativeName.localeCompare(right.relativeName, 'zh-CN'));
      return {
        files,
        byRelativeName: new Map(files.map((file) => [file.relativeName, file]))
      };
    })();
  }
  return productLibraryIndexPromise;
}

async function refreshProductLibraryIndex() {
  productLibraryIndexPromise = null;
  return getProductLibraryIndex();
}

const PRODUCT_ALIASES = {
  灶台: ['橱柜'],
  炉灶: ['橱柜'],
  电竞桌: ['书桌'],
  电竞椅: ['装饰椅', '阳台单人椅'],
  儿童床: ['上下床', '女孩床', '单人床'],
  男孩床: ['上下床', '单人床'],
  老人床: ['单人床', '床'],
  入户柜: ['矮柜', '餐边柜'],
  玄关柜: ['矮柜', '餐边柜'],
  鞋柜: ['矮柜'],
  收纳柜: ['矮柜', '餐边柜', '阳台储物柜'],
  阳台洗手台: ['阳台功能柜', '阳台洗衣柜', '洗手台'],
  梳妆桌: ['梳妆台'],
  梳妆桌组合: ['梳妆台'],
  床尾凳: ['床尾凳', '装饰凳']
};

function splitProductTerms(query, count) {
  const terms = String(query || '')
    .split(/[\/、，,+＋]|(?:和|与)/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (!terms.length && query) terms.push(String(query).trim());
  return Array.from({ length: Math.max(1, count) }, (_, index) => terms[index] || '');
}

function getProductCandidates(files, term) {
  const normalizedTerm = normalizeProductName(term);
  if (!normalizedTerm) return [];
  const blockedForGenericBed = /^(?:床|床具)$/.test(normalizedTerm)
    ? /床头柜|床尾凳|床边地毯|床场景/
    : null;
  const direct = files.filter((file) => (
    !blockedForGenericBed?.test(file.normalized)
    && (file.normalized === normalizedTerm || file.normalized.includes(normalizedTerm))
  ));
  if (direct.length) return direct;
  const aliases = PRODUCT_ALIASES[term] || PRODUCT_ALIASES[normalizedTerm] || [];
  for (const alias of aliases) {
    const normalizedAlias = normalizeProductName(alias);
    const matches = files.filter((file) => (
      file.normalized === normalizedAlias || file.normalized.includes(normalizedAlias)
    ));
    if (matches.length) return matches;
  }
  return [];
}

function stableProductIndex(value, length) {
  let hash = 2166136261;
  for (const character of String(value || '')) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return length ? (hash >>> 0) % length : 0;
}

async function matchProductLibrary(url, res) {
  const query = url.searchParams.get('query') || '';
  const caseId = url.searchParams.get('caseId') || '';
  const count = Math.min(3, Math.max(1, Number(url.searchParams.get('count')) || 1));
  const { files } = await refreshProductLibraryIndex();
  const terms = splitProductTerms(query, count);
  const matches = terms.map((term, index) => {
    const candidates = getProductCandidates(files, term);
    if (!candidates.length) return { point: index + 1, term, matched: false };
    const selected = candidates[stableProductIndex(caseId + ':' + term + ':' + index, candidates.length)];
    return {
      point: index + 1,
      term,
      matched: true,
      fileName: selected.name,
      relativeName: selected.relativeName,
      url: '/api/product-library/image?name=' + encodeURIComponent(selected.relativeName),
      candidateCount: candidates.length
    };
  });
  sendJson(res, 200, {
    root: productLibraryRoot,
    totalImages: files.length,
    query,
    caseId,
    matches
  });
}

async function listProductLibrary(res) {
  const { files } = await refreshProductLibraryIndex();
  sendJson(res, 200, {
    root: productLibraryRoot,
    totalImages: files.length,
    files: files.map((file) => ({
      name: file.name,
      relativeName: file.relativeName,
      url: '/api/product-library/image?name=' + encodeURIComponent(file.relativeName)
    }))
  });
}

async function serveProductLibraryImage(url, res) {
  const relativeName = url.searchParams.get('name') || '';
  const { byRelativeName } = await getProductLibraryIndex();
  const file = byRelativeName.get(relativeName);
  if (!file) {
    sendJson(res, 404, { message: 'Product image not found' });
    return;
  }
  const body = await readFile(file.path);
  res.writeHead(200, {
    'content-type': mime[extname(file.path).toLowerCase()] || 'application/octet-stream',
    'content-length': String(body.length),
    'cache-control': 'private, max-age=86400',
    'x-product-file-name': encodeURIComponent(file.name)
  });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/api/dify/status') {
      sendJson(res, 200, {
        baseUrl: difyBaseUrl,
        roughConfigured: Boolean(difyKeys.rough_shell),
        finishedConfigured: Boolean(difyKeys.finished_empty)
      });
      return;
    }
    if (url.pathname === '/api/dify/fusion' && req.method === 'POST') {
      sendJson(res, 200, await runDifyFusion(await readJsonBody(req)));
      return;
    }
    if (url.pathname === '/api/batch-source' && req.method === 'GET') {
      await serveBatchSourceImage(url, res);
      return;
    }
    if (url.pathname === '/api/batch-fixed-snapshot' && req.method === 'POST') {
      sendJson(res, 200, await saveFixedBatchSnapshot(await readJsonBody(req, 12 * 1024 * 1024)));
      return;
    }
    if (url.pathname === '/api/batch-history-archive' && req.method === 'POST') {
      sendJson(res, 200, await saveBatchHistoryArchive(await readJsonBody(req, 16 * 1024 * 1024)));
      return;
    }
    if (url.pathname === '/api/batch-history-archive' && req.method === 'DELETE') {
      sendJson(res, 200, await deleteBatchHistoryArchive(url.searchParams.get('batchId')));
      return;
    }
    if (url.pathname === '/api/batch-history-archives' && req.method === 'GET') {
      sendJson(res, 200, await listBatchHistoryArchives());
      return;
    }
    if (url.pathname === '/api/batch-history-archive' && req.method === 'GET') {
      sendJson(res, 200, await readBatchHistoryArchive(url.searchParams.get('batchId')));
      return;
    }
    if (url.pathname === '/api/product-library/match' && req.method === 'GET') {
      await matchProductLibrary(url, res);
      return;
    }
    if (url.pathname === '/api/product-library/list' && req.method === 'GET') {
      await listProductLibrary(res);
      return;
    }
    if (url.pathname === '/api/product-library/image' && req.method === 'GET') {
      await serveProductLibraryImage(url, res);
      return;
    }
    if (url.pathname === '/image-proxy') {
      await proxyRemoteImage(url, res);
      return;
    }
    const requested = (url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '').replaceAll('/', sep);
    const filePath = normalize(join(root, requested));
    if (!filePath.startsWith(root) || filePath.includes('..' + sep)) {
      res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }); res.end('Forbidden'); return;
    }
    const body = await readFile(filePath);
    res.writeHead(200, { 'content-type': mime[extname(filePath).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch (error) {
    const status = error.statusCode || (error.code === 'ENOENT' ? 404 : 500);
    if (String(req.url || '').startsWith('/api/')) {
      sendJson(res, status, { message: error.message || 'Server Error' });
      return;
    }
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(status === 404 ? 'Not Found' : 'Server Error');
  }
});

server.listen(port, host, () => console.log('毛坯生图 Demo 已启动: http://' + host + ':' + port));
