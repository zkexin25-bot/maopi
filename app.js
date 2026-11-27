const STORAGE_KEY = 'rough-image-demo:config:v1';
const AGENT_STORAGE_KEY = 'rough-image-demo:agents:v1';
const HISTORY_DB_NAME = 'rough-image-generation-history';
const HISTORY_STORE_NAME = 'generations';
const BATCH_PLAN_STORE_NAME = 'batchPlans';
const ACTIVE_BATCH_PLAN_ID = 'active';
const FIXED_BATCH_PLAN_ID = 'fixed-v1';
const BATCH_SOURCE_CATALOG_VERSION = 'empty-room-full50-20261125-v1';
const BATCH_SOURCE_CATALOG_STORAGE_KEY = 'canvas-lab-batch-source-catalog';
const HISTORY_DB_VERSION = 2;
const HISTORY_VISIBLE_LIMIT = 2000;
const MAX_HOTSPOTS = 3;
const DEFAULT_REQUEST_TIMEOUT_MS = 45000;
const TEXT_REQUEST_TIMEOUT_MS = 180000;
const FUSION_REQUEST_TIMEOUT_MS = 600000;
const IMAGE_REQUEST_TIMEOUT_MS = 900000;
const BATCH_FUSION_REQUEST_TIMEOUT_MS = 180000;
const BATCH_HISTORY_SAVE_TIMEOUT_MS = 15000;
const DEFAULT_FUSION_MODEL_ID = 'gemini-3.1-pro-preview';
const DEFAULT_IMAGE_MODELS = [
  { id: 'gemini-nano-banana-2.1', label: 'Banana 2.1' },
  { id: 'gpt-image-2.5-sunburst', label: 'GPT Image 2.5 Sunburst' },
  { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst' },
  { id: 'doubao-seedream-5.0-pro', label: 'Seedream 5.0 Pro' }
];
const IMAGE_MODEL_ALLOWLIST = new Map(DEFAULT_IMAGE_MODELS.map((model, index) => [model.id, { ...model, order: index }]));
const SCENE_MODE_DEFINITIONS = {
  rough_shell: {
    label: '毛坯房 · 完整设计硬装、家具和软装',
    shortLabel: '毛坯房全案',
    hint: '毛坯房将调用全案融合 Agent，完成硬装、家具和软装设计。'
  },
  finished_empty: {
    label: '精装空房 · 保留硬装，只做家具软装',
    shortLabel: '精装空房软装',
    hint: '精装空房将调用软装融合 Agent，严格保留现有硬装，只搭配家具和软装。'
  }
};

const DIFY_WORKFLOW_DEFINITIONS = {
  rough_shell: {
    id: 'dify-rough-shell-fusion',
    name: '毛坯生图-单Agent融合',
    label: 'Dify · 毛坯生图-单Agent融合',
    purpose: '由 Dify 工作流读取原图、点位图、商品图、空间类型、Style DNA 与补充输入，返回并原样发送唯一最终生图提示词。'
  },
  finished_empty: {
    id: 'dify-finished-room-fusion',
    name: '精装生图-单Agent融合',
    label: 'Dify · 精装生图-单Agent融合',
    purpose: '由 Dify 工作流读取精装空房、点位图、商品图、空间类型、Style DNA 与补充输入，返回并原样发送唯一最终生图提示词。'
  }
};

const ROOM_TYPE_OPTIONS = [
  '客餐厅',
  '客厅',
  '餐厅',
  '卧室',
  '男孩房',
  '女孩房',
  '老人房',
  '厨房',
  '书房',
  '电竞房',
  '儿童房',
  '卫生间',
  '阳台',
  '衣帽间',
  '玄关',
  '其他'
];

const state = {
  hotspots: [
    { id: 1, x: 27, y: 31, prompt: '在这个位置布置符合整体风格的主沙发', productUrl: '', productName: '', productText: '' },
    { id: 2, x: 72, y: 33, prompt: '在这个位置布置与主沙发协调的收纳或展示家具', productUrl: '', productName: '', productText: '' }
  ],
  nextHotspotId: 3,
  selectedHotspotId: 1,
  uploadTargetHotspotId: null,
  selectedRoomType: '',
  sceneMode: 'rough_shell',
  agentMode: 'platform',
  agentName: '空房智能默认 Agent',
  agentVersion: '',
  agentSystemPrompt: '',
  defaultAgentSystemPrompt: '',
  agentPromptOverride: null,
  fusionAgentName: '空房风格融合 Agent',
  fusionAgentVersion: '',
  fusionAgentSystemPrompt: '',
  defaultFusionAgentSystemPrompt: '',
  fusionAgentPromptOverride: null,
  fusionAgents: {},
  fusionAgentOverrides: {},
  fusionAgentModelOverrides: {},
  fusionAgentOverrideVersions: {},
  legacyFusionAgentPromptOverride: '',
  agentModels: [],
  localAgentModels: [],
  agentModelsSource: 'local',
  externalModels: [],
  selectedAgentModel: '',
  selectedFusionAgentModel: '',
  imageModels: DEFAULT_IMAGE_MODELS,
  imageModelsSource: 'local',
  selectedStyle: '',
  selectedStyleCode: '',
  selectedStyleVersion: '',
  selectedStylePrompt: '',
  selectedStyleDna: null,
  styleReferenceUrl: '',
  styleReferenceName: '',
  styleLibrary: [],
  productLibraryFiles: [],
  results: [],
  fusedPrompt: '',
  finalPrompt: '',
  finalPromptMode: '',
  promptTab: 'composed',
  activePipelineStep: '',
  history: [],
  historyCount: 0,
  historyObjectUrls: [],
  historyBatchSelections: {},
  historyExpandedBatchIds: new Set(),
  historyExpansionInitialized: false,
  historyDiskArchivesHydrated: false,
  historyFilters: { roomType: '', styleLabel: '', promptBatchId: '' },
  historyView: 'active',
  batch: {
    id: '',
    baseline: null,
    tasks: [],
    running: false,
    paused: false,
    stopRequested: false,
    startedAt: 0,
    cases: [],
    activeCaseId: '',
    selectedStyleKeys: new Set(),
    resultObjectUrls: [],
    assetObjectUrls: [],
    persistenceTimer: 0,
    restoring: false,
    workspaceSnapshot: null,
    reviewTaskId: '',
    reviewSearch: '',
    reviewFilter: '',
    pointingCaseId: '',
    pointPresets: [],
    runLabel: '',
    bulkStyleKey: '',
    bulkProductCategory: '',
    bulkInputMode: ''
  },
  sourceUrl: 'assets/rough-room.svg',
  sourceName: '演示空房图'
};

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const els = {
  connectionStatus: $('connectionStatus'), taskSelect: $('taskSelect'), sceneModeHint: $('sceneModeHint'), uploadButton: $('uploadButton'), imageInput: $('imageInput'), uploadDropzone: $('uploadDropzone'), sceneUploadButton: $('sceneUploadButton'), sourceFrame: $('sourceFrame'), sourceImage: $('sourceImage'), hotspotsLayer: $('hotspotsLayer'), clearHotspots: $('clearHotspots'), roomTypeGrid: $('roomTypeGrid'), agentModeSelector: $('agentModeSelector'), agentModeHint: $('agentModeHint'), defaultAgentEditor: $('defaultAgentEditor'), fusionAgentEditor: $('fusionAgentEditor'), agentName: $('agentName'), agentAvailability: $('agentAvailability'), agentModelSelect: $('agentModelSelect'), agentPromptInput: $('agentPromptInput'), agentPromptCount: $('agentPromptCount'), resetAgentPrompt: $('resetAgentPrompt'), fusionAgentSequence: $('fusionAgentSequence'), fusionAgentName: $('fusionAgentName'), fusionAgentAvailability: $('fusionAgentAvailability'), fusionAgentModelSelect: $('fusionAgentModelSelect'), fusionAgentPromptInput: $('fusionAgentPromptInput'), fusionAgentPromptCount: $('fusionAgentPromptCount'), resetFusionAgentPrompt: $('resetFusionAgentPrompt'), fusionAgentPurpose: $('fusionAgentPurpose'), saveAgentSettings: $('saveAgentSettings'), agentSettingsHint: $('agentSettingsHint'), refreshAgentModels: $('refreshAgentModels'), imageModelSelect: $('imageModelSelect'), imageModelAvailability: $('imageModelAvailability'), refreshImageModels: $('refreshImageModels'), modelChoiceStatus: $('modelChoiceStatus'), styleSection: $('styleSection'), styleGrid: $('styleGrid'), styleCount: $('styleCount'), styleReferenceSection: $('styleReferenceSection'), styleReferenceInput: $('styleReferenceInput'), styleReferenceDropzone: $('styleReferenceDropzone'), styleReferenceEmpty: $('styleReferenceEmpty'), styleReferencePreview: $('styleReferencePreview'), styleReferenceImage: $('styleReferenceImage'), styleReferenceName: $('styleReferenceName'), replaceStyleReference: $('replaceStyleReference'), clearStyleReference: $('clearStyleReference'), promptInput: $('promptInput'), promptHelper: $('promptHelper'), negativeInput: $('negativeInput'), baseUrlInput: $('baseUrlInput'), apiKeyInput: $('apiKeyInput'), textModelInput: $('textModelInput'), imageModelInput: $('imageModelInput'), rememberKeyInput: $('rememberKeyInput'), testConnection: $('testConnection'), saveConfig: $('saveConfig'), polishPrompt: $('polishPrompt'), promptPreview: $('promptPreview'), productEditorSummary: $('productEditorSummary'), productEditors: $('productEditors'), productImageInput: $('productImageInput'), resultGallery: $('resultGallery'), resultCount: $('resultCount'), pipelineProgress: $('pipelineProgress'), sizeSelect: $('sizeSelect'), countSelect: $('countSelect'), generateButton: $('generateButton'), demoButton: $('demoButton'), activityLog: $('activityLog'), resetDemo: $('resetDemo'), clearResults: $('clearResults'), fitCanvas: $('fitCanvas'), stageHint: $('stageHint'),
  promptInspector: $('promptInspector'), promptExposed: $('promptExposed'), promptSourceBadge: $('promptSourceBadge'), promptCharCount: $('promptCharCount'), promptTabs: document.querySelector('.prompt-tabs'), copyPrompt: $('copyPrompt'), togglePromptInspector: $('togglePromptInspector'), wrapPromptToggle: $('wrapPromptToggle'), historyList: $('historyList'), historyCount: $('historyCount'), refreshHistory: $('refreshHistory'), historyRoomFilter: $('historyRoomFilter'), historyStyleFilter: $('historyStyleFilter'), historyPromptBatchFilter: $('historyPromptBatchFilter'), clearHistoryFilters: $('clearHistoryFilters'), workspace: $('workspace'), batchPage: $('batchPage'), historyPage: $('historyPage'), topnav: document.querySelector('.topnav'),
  batchPlanPreset: $('batchPlanPreset'), createBatchPlan: $('createBatchPlan'), restoreBatchFromHistory: $('restoreBatchFromHistory'), autoMatchBatchProducts: $('autoMatchBatchProducts'), saveFixedBatchPlan: $('saveFixedBatchPlan'), restoreFixedBatchPlan: $('restoreFixedBatchPlan'), batchBulkStyleSelect: $('batchBulkStyleSelect'), applyBatchBulkStyle: $('applyBatchBulkStyle'), batchBulkStyleHint: $('batchBulkStyleHint'), batchSelectAll: $('batchSelectAll'), batchCaseTableBody: $('batchCaseTableBody'), batchCaseSummary: $('batchCaseSummary'), captureBatchBaseline: $('captureBatchBaseline'), captureBatchBaselineQuick: $('captureBatchBaselineQuick'), batchQuickCaseName: $('batchQuickCaseName'), batchQuickCaseStatus: $('batchQuickCaseStatus'), batchStatusBadge: $('batchStatusBadge'), batchBaselineEmpty: $('batchBaselineEmpty'), batchBaselineSummary: $('batchBaselineSummary'), batchBaselineImage: $('batchBaselineImage'), batchBaselineName: $('batchBaselineName'), batchBaselineMeta: $('batchBaselineMeta'), batchBaselineAgent: $('batchBaselineAgent'), batchStyleOptions: $('batchStyleOptions'), selectAllBatchStyles: $('selectAllBatchStyles'), batchModelOptions: $('batchModelOptions'), batchRepeatSelect: $('batchRepeatSelect'), batchSizeSelect: $('batchSizeSelect'), buildBatchQueue: $('buildBatchQueue'), batchTaskCount: $('batchTaskCount'), batchProgressBar: $('batchProgressBar'), batchProgressText: $('batchProgressText'), batchElapsedText: $('batchElapsedText'), runBatchQueue: $('runBatchQueue'), pauseBatchQueue: $('pauseBatchQueue'), stopBatchQueue: $('stopBatchQueue'), retryBatchFailures: $('retryBatchFailures'), batchRunHint: $('batchRunHint'), batchResultsGrid: $('batchResultsGrid'), batchSuccessCount: $('batchSuccessCount'), batchFailureCount: $('batchFailureCount'), batchReviewPassRate: $('batchReviewPassRate'), batchReviewSearch: $('batchReviewSearch'), batchReviewFilter: $('batchReviewFilter'), batchReviewCaseList: $('batchReviewCaseList'), batchReviewTitle: $('batchReviewTitle'), batchReviewPosition: $('batchReviewPosition'), batchReviewPrev: $('batchReviewPrev'), batchReviewNext: $('batchReviewNext'), batchReviewSourceImage: $('batchReviewSourceImage'), batchReviewSourceEmpty: $('batchReviewSourceEmpty'), batchReviewResultImage: $('batchReviewResultImage'), batchReviewResultEmpty: $('batchReviewResultEmpty'), batchReviewResultStatus: $('batchReviewResultStatus'), batchReviewMeta: $('batchReviewMeta'), batchReviewRating: $('batchReviewRating'), batchReviewReferences: $('batchReviewReferences'), batchReviewPrompt: $('batchReviewPrompt'), batchReviewSnapshot: $('batchReviewSnapshot'), batchQueueList: $('batchQueueList'), batchIdLabel: $('batchIdLabel')
};
els.batchBulkProductCategory = $('batchBulkProductCategory');
els.applyBatchBulkProductCategory = $('applyBatchBulkProductCategory');
els.batchBulkProductHint = $('batchBulkProductHint');
els.historyPageTitle = $('historyPageTitle');
els.historyPageDescription = $('historyPageDescription');
els.batchBulkInputMode = $('batchBulkInputMode');
els.applyBatchBulkInputMode = $('applyBatchBulkInputMode');
els.batchBulkInputModeHint = $('batchBulkInputModeHint');

function syncPageFromHash() {
  const hash = window.location.hash || '#workspace';
  const showHistory = hash === '#history';
  const showArchived = hash === '#archived';
  const showBatch = hash === '#batch';
  state.historyView = showArchived ? 'archived' : 'active';
  els.workspace.hidden = showHistory || showArchived || showBatch;
  els.batchPage.hidden = !showBatch;
  els.historyPage.hidden = !showHistory && !showArchived;
  els.topnav.querySelectorAll('a[data-page]').forEach((link) => {
    const page = link.dataset.page;
    const active = showHistory
      ? page === 'history'
      : showArchived
        ? page === 'archived'
      : showBatch
        ? page === 'batch'
        : page === 'workspace';
    link.classList.toggle('active', active);
  });
  if (showHistory || showArchived) loadGenerationHistory();
  if (showBatch) renderBatchWorkspace();
}

function loadConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object') return;
    if (saved.baseUrl) els.baseUrlInput.value = saved.baseUrl;
    if (saved.apiKey) els.apiKeyInput.value = saved.apiKey;
    if (saved.textModel) {
      els.textModelInput.value = saved.textModel;
      state.selectedAgentModel = saved.textModel;
    }
    if (saved.imageModel) els.imageModelInput.value = saved.imageModel;
    els.rememberKeyInput.checked = Boolean(saved.rememberKey);
  } catch (error) { console.warn('无法读取本地配置', error); }
}

function loadAgentSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(AGENT_STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object') return;
    if (saved.agentMode === 'default' || saved.agentMode === 'platform') state.agentMode = saved.agentMode;
    if (SCENE_MODE_DEFINITIONS[saved.sceneMode]) state.sceneMode = saved.sceneMode;
    if (saved.agentModel) state.selectedAgentModel = saved.agentModel;
    if (saved.fusionAgentModel) state.selectedFusionAgentModel = saved.fusionAgentModel;
    if (typeof saved.agentSystemPrompt === 'string') state.agentPromptOverride = saved.agentSystemPrompt;
    if (saved.fusionAgents && typeof saved.fusionAgents === 'object') {
      Object.entries(saved.fusionAgents).forEach(([mode, agent]) => {
        if (!SCENE_MODE_DEFINITIONS[mode] || !agent || typeof agent !== 'object') return;
        if (typeof agent.systemPrompt === 'string') state.fusionAgentOverrides[mode] = agent.systemPrompt;
        if (typeof agent.modelId === 'string') state.fusionAgentModelOverrides[mode] = agent.modelId;
        if (agent.version !== undefined && agent.version !== null) state.fusionAgentOverrideVersions[mode] = agent.version;
      });
    } else {
      if (typeof saved.fusionAgentSystemPrompt === 'string') state.legacyFusionAgentPromptOverride = saved.fusionAgentSystemPrompt;
      if (typeof saved.fusionAgentModel === 'string') state.fusionAgentModelOverrides.rough_shell = saved.fusionAgentModel;
    }
  } catch (error) {
    console.warn('无法读取 Agent 修改', error);
  }
}

function getSceneModeDefinition(mode = state.sceneMode) {
  return SCENE_MODE_DEFINITIONS[mode] || SCENE_MODE_DEFINITIONS.rough_shell;
}

function getActiveFusionAgentState() {
  return state.fusionAgents[state.sceneMode] || null;
}

function composeFusionSystemPrompt(basePrompt, appendix) {
  return [basePrompt, appendix].filter(Boolean).map((part) => part.trim()).filter(Boolean).join('\n\n');
}

function appendPromptOnce(prompt, appendix, marker = '# Effect goals') {
  if (!appendix || String(prompt || '').includes(marker)) return prompt || '';
  return composeFusionSystemPrompt(prompt, appendix);
}

function syncActiveFusionAgentState() {
  const agent = getActiveFusionAgentState();
  if (!agent) return;
  state.fusionAgentName = agent.name;
  state.fusionAgentVersion = agent.version;
  state.fusionAgentSystemPrompt = agent.systemPrompt;
  state.defaultFusionAgentSystemPrompt = agent.defaultSystemPrompt;
  state.fusionAgentPromptOverride = state.fusionAgentOverrides[state.sceneMode] ?? null;
  state.selectedFusionAgentModel = agent.modelId || state.selectedFusionAgentModel;
}

function hydrateFusionAgents(baseAgent, scenarioConfig) {
  const configuredAgents = scenarioConfig?.agents || {};
  const compactCorePrompt = scenarioConfig?.sharedCorePrompt || '';
  const sharedEffectGoalsPrompt = scenarioConfig?.sharedEffectGoalsCompactPrompt
    || scenarioConfig?.sharedEffectGoalsPrompt
    || '';
  const fallbackBasePrompt = baseAgent?.systemPrompt || '';
  Object.keys(SCENE_MODE_DEFINITIONS).forEach((mode) => {
    const definition = configuredAgents[mode] || {};
    const compactScenarioPrompt = definition.compactScenarioPrompt || '';
    const mandatoryCompletionPrompt = definition.mandatoryCompletionPrompt || '';
    const usesCompactPrompt = Boolean(compactCorePrompt && compactScenarioPrompt);
    const baseDefaultSystemPrompt = definition.systemPrompt
      || (usesCompactPrompt
        ? composeFusionSystemPrompt(
          composeFusionSystemPrompt(compactCorePrompt, compactScenarioPrompt),
          sharedEffectGoalsPrompt
        )
        : composeFusionSystemPrompt(
          composeFusionSystemPrompt(fallbackBasePrompt, definition.systemPromptAppendix || ''),
          sharedEffectGoalsPrompt
        ));
    const defaultSystemPrompt = appendPromptOnce(
      baseDefaultSystemPrompt,
      mandatoryCompletionPrompt,
      '# Rough-shell completion acceptance'
    );
    const existingAgent = state.fusionAgents[mode];
    const migratedLegacyPrompt = !usesCompactPrompt && mode === 'rough_shell' && state.legacyFusionAgentPromptOverride
      ? composeFusionSystemPrompt(
        composeFusionSystemPrompt(state.legacyFusionAgentPromptOverride, definition.systemPromptAppendix || ''),
        sharedEffectGoalsPrompt
      )
      : null;
    const savedPromptMatchesVersion = String(state.fusionAgentOverrideVersions[mode] ?? '') === String(definition.version ?? '');
    const savedPrompt = savedPromptMatchesVersion && state.fusionAgentOverrides[mode]
      ? appendPromptOnce(
        appendPromptOnce(
          state.fusionAgentOverrides[mode],
          mandatoryCompletionPrompt,
          '# Rough-shell completion acceptance'
        ),
        sharedEffectGoalsPrompt
      )
      : migratedLegacyPrompt;
    const existingPromptMatchesVersion = String(existingAgent?.version ?? '') === String(definition.version ?? '');
    const savedModel = savedPromptMatchesVersion ? state.fusionAgentModelOverrides[mode] : '';
    const resolvedSystemPrompt = savedPrompt
      ?? (existingPromptMatchesVersion ? existingAgent?.systemPrompt : null)
      ?? defaultSystemPrompt;
    state.fusionAgents[mode] = {
      code: definition.code || baseAgent?.code || ('fusion-' + mode),
      name: definition.name || baseAgent?.name || '空房风格融合 Agent',
      version: definition.version || baseAgent?.version || '',
      status: definition.status || baseAgent?.status || '上架',
      sequence: definition.sequence || 'AGENT 02 · 多模态融合',
      purpose: definition.purpose || '读取空间、点位、商品图、房间类型与 Style DNA，输出最终生图提示词。',
      defaultSystemPrompt,
      systemPrompt: appendPromptOnce(
        resolvedSystemPrompt,
        mandatoryCompletionPrompt,
        '# Rough-shell completion acceptance'
      ),
      modelId: savedModel || definition.modelId || existingAgent?.modelId || state.selectedFusionAgentModel || DEFAULT_FUSION_MODEL_ID
    };
  });
  syncActiveFusionAgentState();
}

function selectSceneMode(mode, announce = true) {
  if (!SCENE_MODE_DEFINITIONS[mode]) return;
  const currentAgent = getActiveFusionAgentState();
  if (currentAgent) {
    currentAgent.systemPrompt = state.fusionAgentSystemPrompt;
    currentAgent.modelId = state.selectedFusionAgentModel;
  }
  state.sceneMode = mode;
  els.taskSelect.value = mode;
  els.sceneModeHint.textContent = getSceneModeDefinition(mode).hint;
  syncActiveFusionAgentState();
  renderAgentPrompts();
  if (state.agentModels.length) renderAgentModels();
  updatePromptPreview();
  if (announce) {
    const activeAgent = getActiveAgentConfig();
    log('已切换为' + getSceneModeDefinition(mode).shortLabel + '，当前方案 Agent：' + activeAgent.name + '。', 'success');
  }
}

function saveAgentSettings() {
  const activeFusionAgent = getActiveFusionAgentState();
  if (activeFusionAgent) {
    activeFusionAgent.systemPrompt = els.fusionAgentPromptInput.value;
    activeFusionAgent.modelId = state.selectedFusionAgentModel;
    state.fusionAgentOverrides[state.sceneMode] = activeFusionAgent.systemPrompt;
    state.fusionAgentModelOverrides[state.sceneMode] = activeFusionAgent.modelId;
  }
  const settings = {
    agentMode: state.agentMode,
    sceneMode: state.sceneMode,
    agentModel: state.selectedAgentModel,
    agentSystemPrompt: els.agentPromptInput.value,
    fusionAgents: Object.fromEntries(Object.entries(state.fusionAgents).map(([mode, agent]) => [mode, {
      modelId: agent.modelId || '',
      systemPrompt: agent.systemPrompt || '',
      version: agent.version || ''
    }]))
  };
  state.agentSystemPrompt = settings.agentSystemPrompt;
  state.agentPromptOverride = settings.agentSystemPrompt;
  localStorage.setItem(AGENT_STORAGE_KEY, JSON.stringify(settings));
  els.agentPromptInput.classList.remove('modified');
  els.fusionAgentPromptInput.classList.remove('modified');
  log('默认 Agent 与两套平台融合 Agent 的模型和系统提示词已保存在当前浏览器。', 'success');
}

function getActiveAgentConfig() {
  const usePlatformStyle = state.agentMode === 'platform';
  if (usePlatformStyle) {
    const workflow = DIFY_WORKFLOW_DEFINITIONS[state.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
    return {
      mode: 'platform',
      sceneMode: state.sceneMode,
      name: workflow.name,
      version: '',
      modelId: 'Dify 工作流（已发布）',
      systemPrompt: workflow.purpose,
      workflowId: workflow.id
    };
  }
  return {
    mode: 'default',
    sceneMode: state.sceneMode,
    name: state.agentName,
    version: state.agentVersion,
    modelId: state.selectedAgentModel,
    systemPrompt: state.agentSystemPrompt
  };
}

function getRequirementSearchText(extraText = '') {
  const hotspotText = state.hotspots.map((hotspot) => [
    hotspot.prompt,
    hotspot.productText,
    hotspot.productName
  ].filter(Boolean).join(' ')).join(' ');
  return [els.promptInput?.value, hotspotText, extraText].filter(Boolean).join(' ');
}

function hasExplicitToiletExclusion() {
  return /(?:不要|不需要|无需|取消|移除|不设|无)\s*(?:马桶|坐便器)|(?:no|without)\s+(?:toilet|wc)\b/i.test(getRequirementSearchText());
}

function getRoomProgramRule() {
  if (state.selectedRoomType !== '卫生间' || hasExplicitToiletExclusion()) return '';
  return '【卫生间最高优先级：功能完整性】这是完整卫生间，不是仅淋浴间或仅洗漱间。最终方案和最终图必须同时包含可识别、可使用的马桶、洗手台和淋浴区。马桶是必需功能件，即使没有单独编号或商品图也不得省略；应布置在剩余的合理墙地关系中，至少在原始镜头内清晰可见且可识别，并保留坐便与前方使用空间，不得被淋浴房、浴室柜、门扇或窗遮挡，也不得放到画面外。若空间紧凑，优先使用紧凑型壁挂式或落地式马桶并缩减非必要装饰，但不能删除马桶。';
}

function getRoomProgramSystemPolicy() {
  if (state.selectedRoomType !== '卫生间' || hasExplicitToiletExclusion()) return '';
  return [
    '# Bathroom functional completeness',
    'Treat this as a complete bathroom, not a shower-only or washbasin-only room. A clearly recognizable, usable toilet, washbasin or vanity, and shower or wet zone are mandatory unless the user explicitly requests a toilet-free room.',
    'A toilet remains mandatory even when it has no numbered point or product reference. Place it in the remaining valid zone with credible wall and floor contact, visible within the source camera view, with usable clearance. Do not hide it behind the shower enclosure, vanity, door or window, and do not assume it exists outside the frame.',
    'When space is tight, reduce nonessential decoration and use a compact wall-hung or floor-mounted toilet rather than omitting it. Include all three functional zones in placement_plan and final_image_prompt.'
  ].join('\n');
}

function shouldApplyTvSofaRules(extraText = '') {
  if (state.selectedRoomType === '客厅') return true;
  return /电视|电视柜|媒体柜|媒体墙|影音墙|\btv\b|television|media\s+(?:wall|console|cabinet)/i.test(getRequirementSearchText(extraText));
}

function getRuntimeAgentSystemPrompt(activeAgent = getActiveAgentConfig()) {
  if (activeAgent.mode === 'platform' && activeAgent.workflowId) {
    return activeAgent.systemPrompt;
  }
  const basePrompt = activeAgent.systemPrompt || '你是室内空间规划与生图提示词专家。';
  const policies = [basePrompt];
  if (!basePrompt.includes('# Product reference rules')) {
    policies.push(
      '# Runtime product-reference policy',
      'Treat every product-reference image as a complete visual specification. First classify it as either a single item or a coordinated set; never assume only the largest object is required.',
      'For a coordinated set, every clearly intentional core member is mandatory, including rugs, ottomans or decorative stools, coffee and side tables, chairs, lamps and accessories. Preserve their relative left/right/front/back order, adjacency, overlap, orientation, spacing and scale hierarchy.',
      'The numbered point anchors the main item or the set as a whole. Adapt the set only as much as needed for room scale and circulation. User text supplements the image but generic placeholder text must never narrow or replace what is visibly present.'
    );
  }
  const roomProgramPolicy = getRoomProgramSystemPolicy();
  if (roomProgramPolicy && !basePrompt.includes('# Bathroom functional completeness')) {
    policies.push(roomProgramPolicy);
  }
  if (shouldApplyTvSofaRules() && !basePrompt.includes('# TV-sofa relationship')) {
    policies.push(
      '# TV-sofa relationship',
      'Do not invent a television, media wall or media console unless it is explicitly required by the user, a numbered point, a product reference or the design plan. A television console, media cabinet or media wall always counts as an explicit television requirement: include a television centered above or visually integrated with it.',
      'The visible front/open side of the primary sofa must face the screen. The sofa center, coffee-table center and television center must form one clear viewing axis approximately perpendicular to the television plane. Name the exact sofa-facing wall and television wall in placement_plan and final_image_prompt.',
      'Reject a television console without a television, a floating television unrelated to its console, any side-wall television, sofa parallel to the screen, television behind the sofa or ambiguous conversation layout. If the direct viewing axis cannot be achieved while preserving structure and point locks, omit only an unrequested television; never omit a television when a television console, media cabinet or media wall is explicitly present. In a finished room, preserve existing hard finishes; in a rough-shell room, resolve the television and console as one complete wall elevation within the real structural boundaries.'
    );
  }
  if (activeAgent.sceneMode === 'rough_shell' && !basePrompt.includes('# Rough-shell completion acceptance')) {
    policies.push(
      '# Runtime rough-shell completion policy',
      'Preserve only structural geometry, openings, columns, beams, camera and room proportions. Do not preserve unfinished concrete, damaged plaster, exposed substrate, construction seams or incomplete joinery as design features unless the user explicitly requests an industrial raw finish.',
      'Every visible wall, floor, ceiling, trim, door surround, built-in cabinet and fixed feature must read as fully constructed, surfaced, aligned, sealed and finished. No rough-shell residue, broken edges, patchy substrate, exposed gaps or construction-state surfaces may remain.',
      'When a TV or media wall is part of the scheme, design the entire continuous wall elevation between its real structural boundaries and place it directly opposite the primary sofa. The sofa seating direction and television viewing axis must face each other, never share the same wall or form a side-on viewing relationship.'
    );
  }
  if (activeAgent.mode === 'platform' && !basePrompt.includes('# Style fidelity policy')) {
    policies.push(
      '# Style fidelity policy',
      'The selected Style DNA is a binding visual specification, not optional mood language. Translate it into unmistakable choices for full-wall finishes, fixed joinery, dominant materials, palette ratios, furniture silhouette, lighting fixtures and signature details.',
      'The final image model will not receive the raw Style DNA separately. The final_image_prompt must therefore be self-contained: name the selected style and translate it into at least five concrete visible design decisions. Do not paste the Style DNA as metadata; convert it into an executable room design.',
      'Reject generic warm-neutral contemporary styling when it erases the selected style identity.'
    );
  }
  if (activeAgent.mode !== 'default') return policies.join('\n\n');
  policies.push(
    '# Runtime style-source policy',
    'Follow the image labels in the user message rather than assuming image roles from ordinal position.',
    'Image 1 is the clean source room and image 2 is the numbered placement map.',
    'When a user style-reference image is explicitly supplied, it replaces Style DNA as the sole style source. Extract its material hierarchy, color proportions, furniture form language, lighting mood and styling rules, then apply those rules to the source room.',
    'Never copy the style-reference image room geometry, openings, camera, crop, furniture locations or composition. When no style-reference image is supplied, choose a coherent style autonomously.'
  );
  return policies.join('\n\n');
}

function renderStyleReference() {
  const hasReference = Boolean(state.styleReferenceUrl);
  els.styleReferenceEmpty.hidden = hasReference;
  els.styleReferencePreview.hidden = !hasReference;
  els.clearStyleReference.hidden = !hasReference;
  els.replaceStyleReference.textContent = hasReference ? '替换图片' : '选择图片';
  if (hasReference) {
    els.styleReferenceImage.src = state.styleReferenceUrl;
    els.styleReferenceName.textContent = state.styleReferenceName || '用户上传风格参考图';
  } else {
    els.styleReferenceImage.removeAttribute('src');
    els.styleReferenceName.textContent = '已上传风格参考图';
  }
}

function renderAgentMode() {
  const usePlatformStyle = state.agentMode === 'platform';
  const workflow = DIFY_WORKFLOW_DEFINITIONS[state.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
  els.agentModeSelector.querySelectorAll('.agent-mode-button').forEach((button) => {
    const selected = button.dataset.agentMode === state.agentMode;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-checked', String(selected));
  });
  els.defaultAgentEditor.hidden = usePlatformStyle;
  els.fusionAgentEditor.hidden = !usePlatformStyle;
  els.styleSection.hidden = !usePlatformStyle;
  els.styleReferenceSection.hidden = usePlatformStyle;
  els.styleSection.classList.remove('mode-disabled');
  els.styleSection.setAttribute('aria-disabled', 'false');
  els.styleGrid.querySelectorAll('.style-card').forEach((button) => {
    button.disabled = false;
  });
  els.agentModeHint.textContent = usePlatformStyle
    ? '当前使用平台风格，' + getSceneModeDefinition().shortLabel + '将调用 ' + workflow.name + '，并把工作台输入完整传给 Dify。'
    : state.styleReferenceUrl
      ? '当前使用智能默认，空房智能默认 Agent 将以已上传的风格参考图替代 Style DNA，并结合房型、空间和商品生成方案。'
      : '当前使用智能默认，可上传风格参考图替代 Style DNA；未上传时由空房智能默认 Agent 自主判断风格。';
  els.promptHelper.textContent = usePlatformStyle
    ? '不填写时，融合 Agent 会根据已选空间类型（如有）、Style DNA、点位和商品图自动规划。'
    : state.styleReferenceUrl
      ? '不填写时，默认 Agent 会根据已选空间类型（如有）、风格参考图、点位和商品图自动规划。'
      : '不填写时，默认 Agent 会根据已选空间类型（如有）、点位和商品图自主判断空间类型与整体风格。';
  els.styleCount.textContent = usePlatformStyle
    ? state.styleLibrary.length + ' 个上架'
    : '智能默认模式不使用';
  els.fusionAgentPromptInput.readOnly = usePlatformStyle;
  els.resetFusionAgentPrompt.disabled = usePlatformStyle;
  els.saveAgentSettings.hidden = usePlatformStyle;
  els.agentSettingsHint.hidden = usePlatformStyle;
  if (usePlatformStyle && els.fusionAgentPurpose) {
    els.fusionAgentPromptInput.value = workflow.purpose + '\n\n系统提示词与基础模型由 Dify 工作流管理；工作台只负责提交本次原图、点位、商品图、空间类型、Style DNA、补充输入和负向提示词。';
    els.fusionAgentPromptCount.textContent = 'Dify 管理';
    els.fusionAgentPurpose.textContent = workflow.purpose + ' 系统提示词与基础模型请在 Dify 工作流中修改。';
  }
  renderStyleReference();
}

function selectAgentMode(mode, announce = true) {
  if (mode !== 'default' && mode !== 'platform') return;
  state.agentMode = mode;
  renderAgentMode();
  if (state.agentModels.length) renderAgentModels();
  updatePromptPreview();
  if (announce) {
    const active = getActiveAgentConfig();
    log('已切换为' + (mode === 'platform' ? '平台风格' : '智能默认') + '，本次只调用 ' + active.name + '。', 'success');
  }
}

function saveConfig() {
  const config = getConfig();
  els.baseUrlInput.value = config.baseUrl;
  if (config.rememberKey) localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  else localStorage.removeItem(STORAGE_KEY);
  updateConnectionStatus();
  log('配置已保存在当前浏览器。', 'success');
}

function normalizeBaseUrl(value) {
  const trimmed = value.trim().replace(/\/$/, '');
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (!url.pathname || url.pathname === '/') url.pathname = '/v1';
    return url.toString().replace(/\/$/, '');
  } catch {
    return trimmed;
  }
}

function getConfig() {
  return { baseUrl: normalizeBaseUrl(els.baseUrlInput.value), apiKey: els.apiKeyInput.value.trim(), textModel: els.textModelInput.value.trim(), imageModel: els.imageModelInput.value.trim(), rememberKey: els.rememberKeyInput.checked };
}

function updateConnectionStatus(mode = '') {
  const hasKey = Boolean(els.apiKeyInput.value.trim());
  els.connectionStatus.className = 'status-pill' + (mode === 'busy' ? ' busy' : hasKey ? ' connected' : '');
  els.connectionStatus.textContent = mode === 'busy' ? '请求中' : hasKey ? '已配置 Key' : '未连接';
}

function log(message, type = '') {
  els.activityLog.textContent = message;
  els.activityLog.className = 'activity-log' + (type ? ' ' + type : '');
}

function renderHotspots() {
  els.hotspotsLayer.innerHTML = '';
  els.stageHint.textContent = state.hotspots.length >= MAX_HOTSPOTS ? '已达上限 · 按住编号可调整位置' : '点击空白处添加 · 按住编号拖动';
  state.hotspots.forEach((hotspot, index) => {
    const marker = document.createElement('button');
    let dragged = false;
    let dragStart = null;
    marker.type = 'button';
    marker.className = 'hotspot-marker' + (state.selectedHotspotId === hotspot.id ? ' active' : '');
    marker.style.left = hotspot.x + '%'; marker.style.top = hotspot.y + '%'; marker.textContent = String(index + 1); marker.title = hotspot.prompt;
    marker.setAttribute('aria-label', '位置 ' + (index + 1) + '，按住可拖动');
    marker.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      dragged = false;
      dragStart = { x: event.clientX, y: event.clientY };
      state.selectedHotspotId = hotspot.id;
      marker.classList.add('active', 'dragging');
      marker.setPointerCapture(event.pointerId);
    });
    marker.addEventListener('pointermove', (event) => {
      if (!marker.hasPointerCapture(event.pointerId)) return;
      if (dragStart && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 3) dragged = true;
      const rect = els.sourceFrame.getBoundingClientRect();
      hotspot.x = Math.max(3, Math.min(97, ((event.clientX - rect.left) / rect.width) * 100));
      hotspot.y = Math.max(3, Math.min(97, ((event.clientY - rect.top) / rect.height) * 100));
      marker.style.left = hotspot.x + '%';
      marker.style.top = hotspot.y + '%';
    });
    const finishDrag = (event) => {
      if (marker.hasPointerCapture(event.pointerId)) marker.releasePointerCapture(event.pointerId);
      marker.classList.remove('dragging');
      if (dragged) window.setTimeout(renderHotspots, 0);
    };
    marker.addEventListener('pointerup', finishDrag);
    marker.addEventListener('pointercancel', finishDrag);
    marker.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dragged) return;
      state.selectedHotspotId = hotspot.id;
      renderHotspots();
    });
    els.hotspotsLayer.appendChild(marker);

  });
  renderProductEditors();
  updatePromptPreview();
}

function syncModelChoice() {
  const currentModel = els.imageModelInput.value.trim();
  let option = Array.from(els.imageModelSelect.options).find((item) => !item.dataset.custom && item.value === currentModel);
  const oldCustomOption = els.imageModelSelect.querySelector('option[data-custom="true"]');

  if (option) {
    oldCustomOption?.remove();
  } else {
    option = oldCustomOption || document.createElement('option');
    option.dataset.custom = 'true';
    option.value = currentModel;
    option.textContent = currentModel ? '自定义：' + currentModel : '自定义模型';
    if (!oldCustomOption) els.imageModelSelect.appendChild(option);
  }

  els.imageModelSelect.value = option.value;
  els.modelChoiceStatus.textContent = option.dataset.label || (currentModel ? '自定义模型' : '未设置');
  updateImageSizeOptions();
}

function selectImageModel(modelId) {
  const option = Array.from(els.imageModelSelect.options).find((item) => item.value === modelId);
  els.imageModelInput.value = modelId;
  syncModelChoice();
  log('已选择生图模型：' + (option?.dataset.label || option?.textContent || modelId), 'success');
}

function getModelLabel(model) {
  if (typeof model === 'string') return model;
  return model.label || model.name || model.display_name || model.id;
}

function isImageGenerationModel(model) {
  if (typeof model === 'string') model = { id: model };
  const explicitModalities = [
    ...(Array.isArray(model.output_modalities) ? model.output_modalities : []),
    ...(Array.isArray(model.modalities) ? model.modalities : []),
    ...(Array.isArray(model.architecture?.output_modalities) ? model.architecture.output_modalities : [])
  ].map((value) => String(value).toLowerCase());
  if (explicitModalities.includes('image')) return true;
  if (model.capabilities?.image_generation === true || model.capabilities?.imageGeneration === true) return true;
  const searchable = [model.id, model.name, model.display_name, model.owned_by].filter(Boolean).join(' ').toLowerCase();
  return /(gpt-image|dall[\s._-]*e|flux|seedream|imagen|ideogram|stable[\s._-]*diffusion|sdxl|qwen[\s._-]*image|kolors|recraft|nano[\s._-]*banana|image[\s._-]*(gen|generation|edit)|(?:^|[\s/._-])image(?:$|[\s/._-]))/.test(searchable);
}

function isTextGenerationModel(model) {
  if (typeof model === 'string') model = { id: model };
  if (isImageGenerationModel(model)) return false;
  const outputModalities = [
    ...(Array.isArray(model.output_modalities) ? model.output_modalities : []),
    ...(Array.isArray(model.architecture?.output_modalities) ? model.architecture.output_modalities : [])
  ].map((value) => String(value).toLowerCase());
  if (outputModalities.length) return outputModalities.includes('text');
  const searchable = [model.id, model.name, model.display_name, model.owned_by].filter(Boolean).join(' ').toLowerCase();
  return !/(embedding|embed-|rerank|moderation|text-to-speech|\btts\b|speech|whisper|transcri|video|sora|veo|kling|\bbge\b)/.test(searchable);
}

function extractModelList(data) {
  const candidates = [
    data?.data,
    data?.models,
    data?.items,
    data?.result,
    data?.data?.data,
    data?.result?.data,
    data?.result?.models
  ];
  return candidates.find(Array.isArray) || (Array.isArray(data) ? data : []);
}

function normalizeExternalModels(models) {
  return models.map((model) => {
    const source = typeof model === 'string' ? { id: model } : model;
    const id = String(source.id || source.model || source.name || '');
    return { ...source, id, label: getModelLabel({ ...source, id }) };
  }).filter((model) => model.id);
}

function applyExternalModels(models) {
  const normalizedModels = normalizeExternalModels(models);
  const textModels = normalizedModels.filter(isTextGenerationModel).map((model) => ({ ...model, available: true }));
  const imageModels = normalizedModels
    .filter((model) => IMAGE_MODEL_ALLOWLIST.has(model.id))
    .map((model) => ({ ...model, label: IMAGE_MODEL_ALLOWLIST.get(model.id).label }))
    .sort((first, second) => IMAGE_MODEL_ALLOWLIST.get(first.id).order - IMAGE_MODEL_ALLOWLIST.get(second.id).order);
  state.externalModels = normalizedModels;

  if (textModels.length) {
    state.agentModels = textModels;
    state.agentModelsSource = 'external';
    renderAgentModels();
  }
  if (imageModels.length) renderImageModels(imageModels, 'external');
  return { textModels, imageModels };
}

function renderImageModels(models, source = 'local') {
  const currentModel = els.imageModelInput.value.trim();
  const selectedModel = models.find((model) => model.id === currentModel) || models[0];
  state.imageModels = models;
  state.imageModelsSource = source;
  els.imageModelSelect.innerHTML = '';

  models.forEach((model) => {
    const option = document.createElement('option');
    const label = getModelLabel(model);
    option.value = model.id;
    option.dataset.label = label;
    option.textContent = label === model.id ? label : label + ' · ' + model.id;
    option.selected = model.id === selectedModel?.id;
    els.imageModelSelect.appendChild(option);
  });

  els.imageModelSelect.disabled = !selectedModel;
  els.imageModelAvailability.textContent = source === 'external' ? '外部接口 · ' + models.length + ' 个' : '本地默认 · ' + models.length + ' 个';
  if (selectedModel) els.imageModelInput.value = selectedModel.id;
  syncModelChoice();
  renderBatchModelOptions();
}

async function loadImageModels(showLog = true) {
  els.refreshImageModels.disabled = true;
  els.refreshImageModels.classList.add('refreshing');
  try {
    const data = await apiFetch('/models');
    const models = extractModelList(data);
    if (!models.length) throw new Error('接口已响应，但没有返回模型列表。请确认 Key 具有模型列表权限。');
    const external = applyExternalModels(models);
    if (!external.imageModels.length) throw new Error('接口已连接，但 /models 中没有识别到生图模型。');
    if (showLog) log('已同步 ' + external.textModels.length + ' 个外部融合模型和 ' + external.imageModels.length + ' 个生图模型。', 'success');
  } catch (error) {
    renderImageModels(DEFAULT_IMAGE_MODELS, 'local');
    log(error.message + ' 当前保留本地默认模型列表。', 'error');
  } finally {
    els.refreshImageModels.disabled = false;
    els.refreshImageModels.classList.remove('refreshing');
  }
}

function addHotspot(event) {
  if (event.target.closest('.hotspot-marker')) return;
  if (state.hotspots.length >= MAX_HOTSPOTS) { log('最多只能添加 3 个位置标记。'); return; }
  const rect = els.sourceFrame.getBoundingClientRect();
  const x = Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(4, Math.min(96, ((event.clientY - rect.top) / rect.height) * 100));
  const id = state.nextHotspotId++;
  const pointIndex = state.hotspots.length;
  const preset = state.batch.pointPresets[pointIndex] || {};
  state.hotspots.push({
    id,
    x,
    y,
    prompt: preset.prompt || '在此处加入希望生成或替换的内容',
    productUrl: preset.productUrl || '',
    productName: preset.productName || '',
    productText: preset.productText || '',
    productLibrarySource: Boolean(preset.productLibrarySource)
  });
  state.selectedHotspotId = id;
  renderHotspots();
  if (preset.productText || preset.productUrl) {
    log(
      '位置 ' + (pointIndex + 1) + ' 已添加，并预填'
      + (preset.productText ? '商品类型“' + preset.productText + '”' : '')
      + (preset.productUrl ? (preset.productText ? '及' : '') + '商品图“' + preset.productName + '”' : '')
      + '。',
      'success'
    );
  }
}

function renderProductEditors() {
  els.productEditors.innerHTML = '';
  els.productEditorSummary.textContent = state.hotspots.length + ' 个位置';
  if (!state.hotspots.length) {
    const presetCount = state.batch.pointPresets.length;
    els.productEditors.innerHTML = '<div class="product-editors-empty">'
      + (presetCount
        ? '已准备 ' + presetCount + ' 个点位的商品类型与商品图。点击上方场景图添加编号后，将按顺序自动填入。'
        : '点击上方场景图添加编号后，这里会出现对应的商品上传卡。')
      + '</div>';
    return;
  }

  state.hotspots.forEach((hotspot, index) => {
    const card = document.createElement('article');
    card.className = 'product-editor-card' + (state.selectedHotspotId === hotspot.id ? ' active' : '');
    card.dataset.hotspotId = String(hotspot.id);
    card.innerHTML = '<div class="product-card-heading"><div class="product-position-title"><span class="product-position-badge">' + (index + 1) + '</span><div><strong>位置 ' + (index + 1) + '</strong><span>' + escapeHtml(hotspot.productName || '可上传商品图或只输入文字') + '</span></div></div><span class="product-upload-status' + (hotspot.productUrl ? ' ready' : '') + '">' + (hotspot.productUrl ? '已上传' : '待配置') + '</span></div><div class="product-card-media"></div><label class="product-text-label">自定义替换要求<textarea rows="3" placeholder="例如：替换成浅灰色布艺床，保留原尺寸和摆放角度"></textarea></label><div class="product-upload-actions"><button class="product-action-button primary" type="button" data-action="upload">' + (hotspot.productUrl ? '重新上传' : '上传商品') + '</button><button class="product-action-button" type="button" data-action="library">企业库</button></div>';

    const media = card.querySelector('.product-card-media');
    if (hotspot.productUrl) {
      const image = document.createElement('img');
      image.className = 'product-preview-image';
      image.src = hotspot.productUrl;
      image.alt = '位置 ' + (index + 1) + ' 商品图片';
      media.appendChild(image);
    } else {
      media.innerHTML = '<div class="product-upload-placeholder"><span class="product-upload-icon">＋</span><strong>上传替换商品图片</strong><span>也可以只填写下方文字要求</span></div>';
    }

    const textarea = card.querySelector('textarea');
    textarea.value = hotspot.productText || '';
    textarea.addEventListener('focus', () => {
      state.selectedHotspotId = hotspot.id;
      document.querySelectorAll('.product-editor-card').forEach((entry) => entry.classList.toggle('active', entry === card));
    });
    textarea.addEventListener('input', () => {
      hotspot.productText = textarea.value;
      updatePromptPreview();
    });
    card.addEventListener('click', () => {
      if (state.selectedHotspotId === hotspot.id) return;
      state.selectedHotspotId = hotspot.id;
      renderHotspots();
    });
    card.querySelector('[data-action="upload"]').addEventListener('click', (event) => {
      event.stopPropagation();
      state.selectedHotspotId = hotspot.id;
      state.uploadTargetHotspotId = hotspot.id;
      els.productImageInput.click();
    });
    card.querySelector('[data-action="library"]').addEventListener('click', (event) => {
      event.stopPropagation();
      state.selectedHotspotId = hotspot.id;
      log('位置 ' + (index + 1) + ' 的企业商品库入口已预留。');
    });
    els.productEditors.appendChild(card);
  });
}

function getPreferredFusionModel(models) {
  const preferredPatterns = [
    /qwen.*(vl|vision)/i,
    /gemini.*(pro|flash)/i,
    /gpt-(5|4\.1|4o)/i,
    /claude.*sonnet/i,
    /glm.*(vl|vision|4v)/i
  ];
  for (const pattern of preferredPatterns) {
    const match = models.find((model) => pattern.test(model.id + ' ' + getModelLabel(model)));
    if (match) return match;
  }
  return models[0];
}

function isLikelyMultimodalTextModel(model) {
  if (!model || model.available === false || isImageGenerationModel(model)) return false;
  const inputModalities = [
    ...(Array.isArray(model.input_modalities) ? model.input_modalities : []),
    ...(Array.isArray(model.modalities) ? model.modalities : []),
    ...(Array.isArray(model.architecture?.input_modalities) ? model.architecture.input_modalities : [])
  ].map((value) => String(value).toLowerCase());
  if (inputModalities.includes('image')) return true;
  const searchable = [model.id, model.name, model.display_name, model.owned_by].filter(Boolean).join(' ');
  return /(qwen.*(?:vl|vision)|gemini|gpt-(?:4o|4\.1|5)|claude.*(?:sonnet|opus)|glm.*(?:vl|vision|4v)|deepseek.*vision|kimi-k2\.5)/i.test(searchable);
}

function updateAgentPromptCounts() {
  els.agentPromptCount.textContent = els.agentPromptInput.value.length.toLocaleString() + ' 字';
  els.fusionAgentPromptCount.textContent = els.fusionAgentPromptInput.value.length.toLocaleString() + ' 字';
}

function renderAgentPrompts() {
  els.agentName.textContent = state.agentName;
  els.fusionAgentName.textContent = state.fusionAgentName;
  const activeFusionAgent = getActiveFusionAgentState();
  if (els.fusionAgentSequence) els.fusionAgentSequence.textContent = activeFusionAgent?.sequence || 'AGENT 02 · 多模态融合';
  if (els.fusionAgentPurpose) els.fusionAgentPurpose.textContent = activeFusionAgent?.purpose || '读取空间、点位、商品图、房间类型与 Style DNA，输出最终生图提示词。';
  els.agentPromptInput.value = state.agentSystemPrompt || '';
  els.fusionAgentPromptInput.value = state.fusionAgentSystemPrompt || '';
  els.agentPromptInput.classList.remove('modified');
  els.fusionAgentPromptInput.classList.remove('modified');
  updateAgentPromptCounts();
  renderAgentMode();
}

function populateAgentModelSelect(select, selectedId) {
  select.innerHTML = '';
  state.agentModels.forEach((model) => {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = getModelLabel(model) + (getModelLabel(model) === model.id ? '' : ' · ' + model.id) + (model.available === false ? '（不可用）' : '');
    option.disabled = model.available === false;
    option.selected = model.id === selectedId;
    select.appendChild(option);
  });
  select.disabled = !selectedId;
}

function renderAgentModels() {
  const availableModels = state.agentModels.filter((model) => model.available !== false);
  const planningModel = availableModels.find((model) => model.id === state.selectedAgentModel) || availableModels[0];
  const fusionModel = availableModels.find((model) => model.id === state.selectedFusionAgentModel) || getPreferredFusionModel(availableModels);
  state.selectedAgentModel = planningModel?.id || '';
  state.selectedFusionAgentModel = fusionModel?.id || '';
  const activeFusionAgent = getActiveFusionAgentState();
  if (activeFusionAgent) activeFusionAgent.modelId = state.selectedFusionAgentModel;
  const availabilityText = state.agentModelsSource === 'external'
    ? 'V' + state.agentVersion + ' · 外部接口 · ' + availableModels.length + ' 个'
    : 'V' + state.agentVersion + ' · ' + availableModels.length + ' / ' + state.agentModels.length + ' 可选';
  els.agentAvailability.textContent = availabilityText;
  populateAgentModelSelect(els.agentModelSelect, state.selectedAgentModel);
  if (state.agentMode === 'platform') {
    const workflow = DIFY_WORKFLOW_DEFINITIONS[state.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
    els.fusionAgentModelSelect.innerHTML = '<option value="' + escapeHtml(workflow.id) + '">' + escapeHtml(workflow.label) + '</option>';
    els.fusionAgentModelSelect.disabled = true;
    els.fusionAgentAvailability.textContent = 'Dify API · 已接入';
  } else {
    populateAgentModelSelect(els.fusionAgentModelSelect, state.selectedFusionAgentModel);
    els.fusionAgentAvailability.textContent = availabilityText.replace('V' + state.agentVersion, 'V' + state.fusionAgentVersion);
  }
  if (planningModel) els.textModelInput.value = planningModel.id;
  renderBatchModelOptions();
  renderBatchCaseTable();
}

async function loadAgentConfig(showLog = false) {
  els.refreshAgentModels.disabled = true;
  els.refreshAgentModels.classList.add('refreshing');
  try {
    const response = await fetch('assets/agent-config.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Agent 配置读取失败（' + response.status + '）');
    const data = await response.json();
    let fusionScenarioConfig = {};
    try {
      const fusionResponse = await fetch('assets/fusion-agent-config.json', { cache: 'no-store' });
      if (fusionResponse.ok) fusionScenarioConfig = await fusionResponse.json();
    } catch (fusionConfigError) {
      console.warn('两套融合 Agent 配置读取失败，将使用旧融合 Agent 兜底。', fusionConfigError);
    }
    if (!data.agent || !Array.isArray(data.models)) throw new Error('Agent 配置格式不正确');
    state.agentName = data.agent.name;
    state.agentVersion = data.agent.version;
    state.defaultAgentSystemPrompt = data.agent.systemPrompt;
    state.agentSystemPrompt = state.agentPromptOverride ?? data.agent.systemPrompt;
    hydrateFusionAgents(data.fusionAgent || {}, fusionScenarioConfig);
    renderAgentPrompts();
    state.localAgentModels = data.models;
    if (state.externalModels.length) {
      applyExternalModels(state.externalModels);
    } else {
      state.agentModels = data.models;
      state.agentModelsSource = 'local';
      renderAgentModels();
    }
    if (showLog) log('已刷新默认 Agent 和两套平台融合 Agent，当前有 ' + state.agentModels.filter((model) => model.available).length + ' 个基础模型可选。', 'success');
  } catch (error) {
    els.agentAvailability.textContent = '读取失败';
    els.fusionAgentAvailability.textContent = '读取失败';
    els.agentModelSelect.innerHTML = '<option>Agent 配置读取失败</option>';
    els.fusionAgentModelSelect.innerHTML = '<option>融合 Agent 配置读取失败</option>';
    els.agentModelSelect.disabled = true;
    els.fusionAgentModelSelect.disabled = true;
    log(error.message, 'error');
  } finally {
    els.refreshAgentModels.disabled = false;
    els.refreshAgentModels.classList.remove('refreshing');
  }
}

function selectAgentModel(modelId) {
  const model = state.agentModels.find((item) => item.id === modelId && item.available !== false);
  if (!model) return;
  state.selectedAgentModel = model.id;
  els.textModelInput.value = model.id;
  log(state.agentName + ' 的基础模型已切换为：' + getModelLabel(model), 'success');
}

function selectFusionAgentModel(modelId) {
  const model = state.agentModels.find((item) => item.id === modelId && item.available !== false);
  if (!model) return;
  state.selectedFusionAgentModel = model.id;
  const activeFusionAgent = getActiveFusionAgentState();
  if (activeFusionAgent) activeFusionAgent.modelId = model.id;
  state.fusionAgentModelOverrides[state.sceneMode] = model.id;
  state.fusionAgentOverrideVersions[state.sceneMode] = activeFusionAgent?.version || '';
  try {
    const saved = JSON.parse(localStorage.getItem(AGENT_STORAGE_KEY) || '{}');
    const fusionAgents = saved?.fusionAgents && typeof saved.fusionAgents === 'object'
      ? { ...saved.fusionAgents }
      : {};
    fusionAgents[state.sceneMode] = {
      ...(fusionAgents[state.sceneMode] || {}),
      modelId: model.id,
      version: activeFusionAgent?.version || ''
    };
    localStorage.setItem(AGENT_STORAGE_KEY, JSON.stringify({
      ...(saved && typeof saved === 'object' ? saved : {}),
      fusionAgents
    }));
  } catch (error) {
    console.warn('融合 Agent 模型选择未能写入本地配置。', error);
  }
  log(state.fusionAgentName + ' 的基础模型已切换为：' + getModelLabel(model), 'success');
}

function editAgentPrompt(kind) {
  const isFusion = kind === 'fusion';
  const input = isFusion ? els.fusionAgentPromptInput : els.agentPromptInput;
  if (isFusion) {
    state.fusionAgentSystemPrompt = input.value;
    state.fusionAgentPromptOverride = input.value;
    state.fusionAgentOverrides[state.sceneMode] = input.value;
    const activeFusionAgent = getActiveFusionAgentState();
    if (activeFusionAgent) activeFusionAgent.systemPrompt = input.value;
  } else {
    state.agentSystemPrompt = input.value;
    state.agentPromptOverride = input.value;
  }
  input.classList.add('modified');
  updateAgentPromptCounts();
}

function resetAgentPrompt(kind) {
  const isFusion = kind === 'fusion';
  if (isFusion) {
    state.fusionAgentSystemPrompt = state.defaultFusionAgentSystemPrompt;
    state.fusionAgentPromptOverride = state.defaultFusionAgentSystemPrompt;
    state.fusionAgentOverrides[state.sceneMode] = state.defaultFusionAgentSystemPrompt;
    const activeFusionAgent = getActiveFusionAgentState();
    if (activeFusionAgent) activeFusionAgent.systemPrompt = state.defaultFusionAgentSystemPrompt;
    els.fusionAgentPromptInput.value = state.defaultFusionAgentSystemPrompt;
    els.fusionAgentPromptInput.classList.add('modified');
  } else {
    state.agentSystemPrompt = state.defaultAgentSystemPrompt;
    state.agentPromptOverride = state.defaultAgentSystemPrompt;
    els.agentPromptInput.value = state.defaultAgentSystemPrompt;
    els.agentPromptInput.classList.add('modified');
  }
  updateAgentPromptCounts();
  log((isFusion ? state.fusionAgentName : state.agentName) + ' 已恢复为内置默认提示词，点击「保存 Agent 修改」后持久化。');
}

function getStyleKey(style) {
  return style.code + '@' + style.version;
}

function setSelectedStyle(style) {
  state.selectedStyle = style.name;
  state.selectedStyleCode = style.code;
  state.selectedStyleVersion = style.version;
  state.selectedStylePrompt = style.prompt;
  state.selectedStyleDna = style.styleDna || null;
}

function buildSelectedStyleSignature() {
  if (!state.selectedStyle) return '';
  const dna = state.selectedStyleDna;
  if (!dna) return state.selectedStylePrompt || '';
  const form = dna.form_and_space || {};
  const material = dna.material_and_color || {};
  const furniture = dna.furniture_and_details || {};
  const lighting = dna.lighting || {};
  const materials = Array.isArray(material.materials) ? material.materials.join('、') : '';
  return [
    '核心气质：' + (dna.overall_style || ''),
    '空间造型：' + (form.language || ''),
    '构图秩序：' + (form.composition || ''),
    '主材质：' + materials,
    '色彩比例：' + (material.palette || ''),
    '家具语言：' + (furniture.furniture_language || ''),
    '标志细节：' + (furniture.details || ''),
    '视觉焦点：' + (furniture.focus || ''),
    '灯光特征：' + (lighting.artificial || lighting.daylight || '')
  ].filter((line) => !line.endsWith('：')).join('\n');
}

function renderStyleLibrary() {
  els.styleGrid.innerHTML = '';
  els.styleCount.textContent = state.agentMode === 'platform'
    ? state.styleLibrary.length + ' 个上架'
    : '智能默认模式不使用';

  state.styleLibrary.forEach((style, index) => {
    const button = document.createElement('button');
    const selected = state.selectedStyleCode === style.code && String(state.selectedStyleVersion) === String(style.version);
    button.className = 'style-card' + (selected ? ' selected' : '');
    button.type = 'button';
    button.dataset.styleKey = getStyleKey(style);
    button.disabled = state.agentMode !== 'platform';
    button.setAttribute('aria-pressed', String(selected));
    button.title = style.name + ' V' + style.version;
    button.innerHTML = '<span class="style-swatch library-' + (index % 6) + '"></span><span class="style-card-copy"><strong>' + escapeHtml(style.name) + '</strong><span class="style-version">V' + escapeHtml(style.version) + '</span></span>';
    els.styleGrid.appendChild(button);
  });
  renderBatchStyleOptions();
  renderBatchCaseTable();
  renderBatchBulkStyleControl();
  renderBatchBulkProductControl();
  renderBatchBulkInputModeControl();
}

function selectStyle(button) {
  const style = state.styleLibrary.find((item) => getStyleKey(item) === button.dataset.styleKey);
  if (!style) return;
  setSelectedStyle(style);
  els.styleGrid.querySelectorAll('.style-card').forEach((card) => {
    const selected = card === button;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });
  updatePromptPreview();
  log('已选择风格：' + style.name + ' V' + style.version, 'success');
}

async function loadStyleLibrary() {
  try {
    const response = await fetch('assets/style-library.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('风格库读取失败（' + response.status + '）');
    const data = await response.json();
    const styles = Array.isArray(data.styles) ? data.styles.filter((style) => style.status === '上架') : [];
    if (!styles.length) throw new Error('风格库中没有已上架的风格');
    state.styleLibrary = styles;
    setSelectedStyle(styles[0]);
    renderStyleLibrary();
    updatePromptPreview();
    log('已加载 ' + styles.length + ' 个上架风格。', 'success');
  } catch (error) {
    state.styleLibrary = [];
    els.styleCount.textContent = '读取失败';
    els.styleGrid.innerHTML = '<div class="style-library-error">' + escapeHtml(error.message) + '</div>';
    log(error.message, 'error');
  }
}

function selectRoomType(button) {
  const roomType = button.dataset.roomType;
  const shouldClear = state.selectedRoomType === roomType;
  state.selectedRoomType = shouldClear ? '' : roomType;
  els.roomTypeGrid.querySelectorAll('.room-type-button').forEach((item) => {
    const selected = !shouldClear && item === button;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  });
  updatePromptPreview();
}

function getHotspotRequirement(hotspot) {
  const customText = hotspot.productText?.trim();
  if (customText) return customText;
  if (hotspot.productUrl) {
    return '完整识别该点位商品参考图：若为单品则忠实还原单品；若包含成套家具或软装组合，则全部核心成员都必须出现，并保持参考图中的相对布局、朝向、间距和尺度层级';
  }
  const pointPrompt = hotspot.prompt?.trim();
  if (pointPrompt && pointPrompt !== '在此处加入希望生成或替换的内容') return pointPrompt;
  return '根据原图空间关系、已选空间类型（如有）与整体风格智能选择合适的家具或功能';
}

function getProductReferenceScope(hotspot) {
  const searchable = [hotspot.productName, hotspot.productText].filter(Boolean).join(' ');
  return /(组合|套装|套组|成套|全套|场景|group|set|suite|collection)/i.test(searchable)
    ? 'coordinated_set_expected'
    : 'auto_detect_single_or_coordinated_set';
}

function getProductReferenceScopeLabel(hotspot) {
  return getProductReferenceScope(hotspot) === 'coordinated_set_expected'
    ? '完整组合 · 成员与布局锁定'
    : '单品/组合自动识别';
}

function getPointRegionLabel(hotspot) {
  const x = Number(hotspot.x);
  const y = Number(hotspot.y);
  const horizontal = x <= 33 ? '画面左侧' : x >= 67 ? '画面右侧' : '画面中部';
  const vertical = y <= 33 ? '上部/远端' : y >= 67 ? '下部/前景' : '中部';
  return horizontal + vertical;
}

function buildPrompt() {
  const isFinishedRoom = state.sceneMode === 'finished_empty';
  const base = els.promptInput.value.trim() || (isFinishedRoom
    ? '保留这张精装空房的现有硬装，完成可落地的家具和软装搭配'
    : '把这张毛坯空间图转化为可落地的完整室内设计效果图，完成硬装、家具和软装');
  const hotspots = state.hotspots
    .map((item, index) => !item.productUrl && item.prompt.trim() ? '区域 ' + (index + 1) + '：' + getHotspotRequirement(item) : '')
    .filter(Boolean)
    .join('；');
  const usePlatformStyle = state.agentMode === 'platform';
  const styleLabel = usePlatformStyle && state.selectedStyle ? state.selectedStyle + (state.selectedStyleVersion ? ' V' + state.selectedStyleVersion : '') : '';
  const styleReferenceRule = !usePlatformStyle && state.styleReferenceUrl
    ? '整体风格依据：用户上传风格参考图 ' + (state.styleReferenceName || '未命名图片') + '，该图替代 Style DNA；仅提取材质、配色、家具造型、灯光和软装语言，不复制参考图的户型、镜头或家具位置'
    : '';
  const products = state.hotspots.map((item, index) => {
    const details = [
      item.productName ? '已上传参考商品图 ' + item.productName : '',
      item.productUrl ? '需识别单品或完整组合并保留组合成员与相对布局' : '',
      item.productText?.trim()
    ].filter(Boolean).join('，');
    return details ? '区域 ' + (index + 1) + ' 替换商品：' + details : '';
  }).filter(Boolean).join('；');
  const preservationRule = isFinishedRoom
    ? '要求：严格保留现有墙地顶、门窗、固定柜体和其他硬装，只通过家具与软装完成设计；保持原始镜头和户型关系。'
    : '要求：只保留墙体位置、梁柱、门窗洞口、结构比例、原始镜头和户型关系；所有可见毛坯墙地顶、柜体、收口和固定构件必须完成为连续、完整、无破损的竣工硬装。若包含电视墙，必须按真实结构边界设计整面连续墙体立面，并与主沙发正对形成合理观看轴线，不得只做局部悬浮电视柜或残留毛坯底面。';
  const roomTypeRule = state.selectedRoomType
    ? '空间类型：' + state.selectedRoomType
    : '空间类型未指定，请根据原图中的固定设施、门窗、尺度和空间关系自行判断，不得套用默认客厅';
  return [getSceneModeDefinition().label, roomTypeRule, base, getRoomProgramRule(), styleLabel ? '整体风格：' + styleLabel + '。风格识别签名：' + buildSelectedStyleSignature() : '', styleReferenceRule, hotspots ? '局部修改：' + hotspots : '', products ? '商品替换要求：' + products : '', preservationRule].filter(Boolean).join('。');
}

function renderPromptPreview() {
  const prompt = state.fusedPrompt || buildPrompt();
  els.promptPreview.textContent = prompt;
  els.promptPreview.title = prompt;
  renderPromptInspector();
}

function getPromptSnapshot(tab) {
  if (tab === 'fusion') {
    const activeAgent = getActiveAgentConfig();
    const systemPrompt = getRuntimeAgentSystemPrompt(activeAgent);
    const lines = [
      '【方案 Agent】' + activeAgent.name + (activeAgent.version ? ' V' + activeAgent.version : ''),
      '模式：' + (activeAgent.mode === 'platform' ? '平台风格' : '智能默认'),
      '空间现状：' + getSceneModeDefinition().label,
      '模型：' + (activeAgent.modelId || '未选择'),
      '',
      '—— System Prompt ——',
      systemPrompt || '（未加载 Agent 配置，将使用内置空间规划兜底提示词。）',
      '',
      '—— 实际输入上下文 ——',
      buildFusionInputText(),
      '',
      '—— 图像输入顺序 ——',
      '图像 1：用户上传的原始空房图（无编号）',
      '图像 2：同一张空房图的点位标注版本',
      activeAgent.mode === 'default' && state.styleReferenceUrl
        ? '图像 3：智能默认风格参考图，替代 Style DNA'
        : '',
      '后续图像：按照点位编号排列的商品参考图',
      '',
      '—— 输出提示词 ——',
      state.fusedPrompt || '（尚未运行。点击「立即生成效果图」后，当前方案 Agent 的输出会原样显示在这里。）'
    ];
    return lines.join('\n');
  }
  if (tab === 'final') {
    if (!state.finalPrompt) {
      return '（尚未发送）\n点击「立即生成效果图」后，这里会逐字显示真正提交给最终生图接口的 prompt，包含融合结果、结构保留约束、商品参考图清单与负向词。';
    }
    return '【最终生图请求】' + (state.finalPromptMode ? ' · ' + state.finalPromptMode : '') + '\n模型：' + (els.imageModelInput.value.trim() || '未设置') + ' · 尺寸：' + els.sizeSelect.value + ' · 张数：' + els.countSelect.value + '\n\n—— prompt ——\n' + state.finalPrompt;
  }
  return buildPrompt();
}

function renderPromptInspector() {
  if (!els.promptExposed) return;
  const snapshot = getPromptSnapshot(state.promptTab);
  const isEmpty = !snapshot || !snapshot.trim();
  els.promptExposed.textContent = isEmpty ? '（暂无内容）' : snapshot;
  els.promptExposed.classList.toggle('empty', isEmpty);
  els.promptCharCount.textContent = snapshot.replace(/\s+/g, '').length + ' 字';

  const isSent = Boolean(state.finalPrompt);
  els.promptSourceBadge.textContent = isSent ? '最终版就绪' : state.fusedPrompt ? '融合完成' : '组装态';
  els.promptSourceBadge.className = 'prompt-source-badge' + (isSent ? ' sent' : state.fusedPrompt ? ' fused' : '');

  els.promptTabs?.querySelectorAll('.prompt-tab').forEach((tab) => {
    const active = tab.dataset.promptTab === state.promptTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
}

function selectPromptTab(tab) {
  state.promptTab = tab;
  if (els.promptInspector.classList.contains('collapsed')) {
    els.promptInspector.classList.remove('collapsed');
    els.togglePromptInspector.textContent = '收起';
    els.togglePromptInspector.setAttribute('aria-expanded', 'true');
  }
  renderPromptInspector();
}

function setFinalPrompt(prompt, mode = '') {
  state.finalPrompt = prompt || '';
  state.finalPromptMode = mode;
  if (state.promptTab !== 'final') selectPromptTab('final');
  else renderPromptInspector();
}

function updatePromptPreview() {
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
  renderPromptPreview();
}

function setFusedPrompt(prompt) {
  state.fusedPrompt = prompt;
  state.finalPrompt = '';
  state.finalPromptMode = '';
  state.promptTab = 'fusion';
  renderPromptPreview();
}

async function copyPromptSnapshot() {
  const text = els.promptExposed.textContent || '';
  if (!text.trim()) { log('当前没有可复制的提示词。', 'error'); return; }
  try {
    await navigator.clipboard.writeText(text);
    log('已复制「' + ({ composed: '组装态', fusion: '融合 Agent', final: '最终发送' }[state.promptTab] || '提示词') + '」提示词，共 ' + text.length + ' 字符。', 'success');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(els.promptExposed);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    log('浏览器限制了剪贴板权限，已为你选中提示词，按 Ctrl+C 复制。', 'error');
  }
}

function resetPipeline() {
  state.activePipelineStep = '';
  els.pipelineProgress.querySelectorAll('.pipeline-step').forEach((step) => {
    step.classList.remove('busy', 'done', 'error');
    step.querySelector('.pipeline-step-state').textContent = '等待';
  });
}

function setPipelineStep(name, status) {
  const step = els.pipelineProgress.querySelector('[data-step="' + name + '"]');
  if (!step) return;
  step.classList.remove('busy', 'done', 'error');
  if (status !== 'idle') step.classList.add(status);
  step.querySelector('.pipeline-step-state').textContent = ({ busy: '处理中', done: '完成', error: '失败', idle: '等待' })[status] || '等待';
  state.activePipelineStep = status === 'busy' ? name : state.activePipelineStep === name ? '' : state.activePipelineStep;
}

function setBusy(isBusy) {
  els.generateButton.disabled = isBusy; els.demoButton.disabled = isBusy; els.polishPrompt.disabled = isBusy; els.testConnection.disabled = isBusy;
  els.generateButton.querySelector('span:first-child').textContent = isBusy ? '处理中...' : '立即生成效果图'; updateConnectionStatus(isBusy ? 'busy' : '');
}

async function apiFetch(path, options = {}, timeoutMs = path === '/chat/completions' ? TEXT_REQUEST_TIMEOUT_MS : DEFAULT_REQUEST_TIMEOUT_MS) {
  const config = getConfig();
  if (!config.apiKey) throw new Error('请先填写 API Key，或使用「本地演示生成」。');
  if (!config.baseUrl) throw new Error('请先填写 API Base URL。');
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(config.baseUrl + path, { ...options, signal: controller.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.apiKey, ...(options.headers || {}) } });
  } catch (error) {
    if (error.name === 'AbortError') {
      const requestName = path === '/chat/completions' ? '文字模型请求' : '接口请求';
      throw new Error(requestName + '超过 ' + Math.round(timeoutMs / 60) + ' 分钟仍未返回，浏览器已停止本次等待。');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
  const text = await response.text(); let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!response.ok) throw new Error(data.error?.message || data.message || 'API 请求失败（' + response.status + '）');
  return data;
}

async function apiFetchForm(path, formData, timeoutMs = IMAGE_REQUEST_TIMEOUT_MS) {
  const config = getConfig();
  if (!config.apiKey) throw new Error('请先填写 API Key，或使用「本地演示生成」。');
  if (!config.baseUrl) throw new Error('请先填写 API Base URL。');
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(config.baseUrl + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.apiKey },
      body: formData,
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('最终生图超过 ' + Math.round(timeoutMs / 60) + ' 分钟仍未返回，浏览器已停止本次等待。');
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
  const text = await response.text(); let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!response.ok) throw new Error(data.error?.message || data.message || 'API 请求失败（' + response.status + '）');
  return data;
}

function extractText(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((item) => item.text || '').join('');
  if (typeof data?.output_text === 'string') return data.output_text;
  return '';
}

function isInvalidFusionOutput(prompt) {
  if (!prompt) return true;
  if (/image_generation_call|aigcImageGenFile|background_responses\/files/i.test(prompt)) return true;
  try {
    const parsed = JSON.parse(prompt);
    const serialized = JSON.stringify(parsed);
    return /image_generation_call|aigcImageGenFile|background_responses\/files/i.test(serialized);
  } catch {
    return false;
  }
}

function parseFusionAgentOutput(rawOutput) {
  const raw = String(rawOutput || '').trim();
  const jsonText = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(jsonText);
    const finalPrompt = [
      parsed.final_image_prompt,
      parsed.generation_prompt,
      parsed.prompt
    ].find((value) => typeof value === 'string' && value.trim());
    return {
      raw,
      parsed,
      finalPrompt: finalPrompt?.trim() || jsonText
    };
  } catch {
    return { raw, parsed: null, finalPrompt: raw };
  }
}

async function polishPrompt() {
  const activeAgent = getActiveAgentConfig();
  const polishModelId = activeAgent.mode === 'platform' ? state.selectedAgentModel : activeAgent.modelId;
  const polishSystemPrompt = activeAgent.mode === 'platform'
    ? (state.agentSystemPrompt || '你是室内空间规划与生图提示词专家。')
    : getRuntimeAgentSystemPrompt(activeAgent);
  setBusy(true); log('正在让 ' + activeAgent.name + ' 整理补充输入...');
  try {
    const data = await apiFetch('/chat/completions', { method: 'POST', body: JSON.stringify({ model: polishModelId || 'gpt-4o-mini', temperature: 0.65, messages: [{ role: 'system', content: polishSystemPrompt }, { role: 'user', content: buildPrompt() + '\n请根据当前房间类型、当前方案模式、局部标记和商品替换要求整理完整方案。' }] }) });
    const text = extractText(data); if (!text) throw new Error('文本模型返回为空。');
    els.promptInput.value = text.trim(); updatePromptPreview(); log('补充输入已由 ' + activeAgent.name + ' 整理。', 'success');
  } catch (error) { log(error.message, 'error'); } finally { setBusy(false); }
}

function normalizeImageResult(data) {
  const list = Array.isArray(data?.data) ? data.data : [];
  return list.map((item) => item.url || (item.b64_json ? 'data:image/png;base64,' + item.b64_json : '')).filter(Boolean);
}

async function ensureSourceImageReady() {
  if (!els.sourceImage.complete || !els.sourceImage.naturalWidth) {
    await new Promise((resolve, reject) => {
      els.sourceImage.addEventListener('load', resolve, { once: true });
      els.sourceImage.addEventListener('error', () => reject(new Error('空房图读取失败。')), { once: true });
    });
  }
  try { await els.sourceImage.decode(); } catch { /* The load event is enough for older browsers. */ }
}

async function buildSceneCanvas(includeMarkers) {
  await ensureSourceImageReady();
  const canvas = document.createElement('canvas');
  const imageWidth = els.sourceImage.naturalWidth || 1536;
  const imageHeight = els.sourceImage.naturalHeight || 1024;
  const scale = Math.min(1, 1536 / Math.max(imageWidth, imageHeight));
  canvas.width = Math.max(1, Math.round(imageWidth * scale));
  canvas.height = Math.max(1, Math.round(imageHeight * scale));
  const context = canvas.getContext('2d');
  context.drawImage(els.sourceImage, 0, 0, canvas.width, canvas.height);

  if (includeMarkers) {
    const outerRadius = Math.max(18, Math.round(Math.min(canvas.width, canvas.height) * 0.03));
    const innerRadius = Math.max(14, outerRadius - 6);
    state.hotspots.forEach((hotspot, index) => {
      const x = hotspot.x / 100 * canvas.width;
      const y = hotspot.y / 100 * canvas.height;
      context.beginPath();
      context.arc(x, y, outerRadius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(255,255,255,.94)';
      context.fill();
      context.beginPath();
      context.arc(x, y, innerRadius, 0, Math.PI * 2);
      context.fillStyle = '#f26d21';
      context.fill();
      context.fillStyle = '#ffffff';
      context.font = '700 ' + Math.max(15, Math.round(innerRadius)) + 'px Arial, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(String(index + 1), x, y + 1);
    });
  }
  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('场景图转换失败。')), 'image/png');
  });
}

async function urlToDataUrl(url) {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error('商品参考图读取失败。');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('商品参考图转换失败。'));
    reader.readAsDataURL(blob);
  });
}

async function imageUrlToAgentDataUrl(url, maxDimension = 1024, quality = 0.84) {
  const image = await loadImageElement(url);
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function urlToBlob(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('商品参考图读取失败。');
  return response.blob();
}

async function loadImageElement(url) {
  const image = new Image();
  image.src = url;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('商品参考图绘制失败。'));
  });
  return image;
}

function drawContainedImage(context, image, x, y, width, height) {
  const imageWidth = image.naturalWidth || image.width;
  const imageHeight = image.naturalHeight || image.height;
  const scale = Math.min(width / imageWidth, height / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}

async function buildReferenceBoard(sourceCanvas, productReferences, styleReference = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f2f2f2';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#e9e9e6';
  context.fillRect(0, 0, 2048, 1365);
  drawContainedImage(context, sourceCanvas, 0, 0, 2048, 1365);
  context.fillStyle = 'rgba(17, 17, 17, .82)';
  context.fillRect(24, 22, 920, 58);
  context.fillStyle = '#ffffff';
  context.font = '700 27px Arial, sans-serif';
  context.fillText('上图编号圆点 = 对应商品的精确落位锚点', 44, 60);

  context.fillStyle = '#171717';
  context.font = '700 34px Arial, sans-serif';
  context.fillText(styleReference ? '下方包含风格依据与商品参考' : '商品参考图：单品或完整组合均为强制视觉约束', 32, 1425);

  const references = [
    ...(styleReference ? [{ ...styleReference, kind: 'style' }] : []),
    ...productReferences.map((reference) => ({ ...reference, kind: 'product' }))
  ];
  const gap = 24;
  const columns = Math.max(1, Math.min(4, references.length));
  const cardWidth = (canvas.width - 64 - gap * (columns - 1)) / columns;
  for (let itemIndex = 0; itemIndex < references.length; itemIndex += 1) {
    const reference = references[itemIndex];
    const x = 32 + itemIndex * (cardWidth + gap);
    const y = 1460;
    context.fillStyle = '#ffffff';
    context.fillRect(x, y, cardWidth, 540);
    context.fillStyle = '#171717';
    context.font = '700 30px Arial, sans-serif';
    context.fillText(reference.kind === 'style' ? '风格参考图' : '位置 ' + reference.position, x + 22, y + 46);
    context.fillStyle = '#666666';
    context.font = '24px Arial, sans-serif';
    context.fillText(reference.name.slice(0, 24), x + 22, y + 82);
    if (reference.kind === 'product') {
      context.fillStyle = '#d95718';
      context.font = '700 21px Arial, sans-serif';
      context.fillText(reference.scopeLabel || '单品/组合自动识别', x + 22, y + 112);
    }

    const objectUrl = URL.createObjectURL(reference.blob);
    try {
      const image = await loadImageElement(objectUrl);
      const imageY = reference.kind === 'product' ? y + 130 : y + 105;
      const imageHeight = reference.kind === 'product' ? 380 : 405;
      drawContainedImage(context, image, x + 22, imageY, cardWidth - 44, imageHeight);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
  return canvasToBlob(canvas);
}

function createImageFile(blob, name) {
  const type = blob.type || 'image/png';
  const extension = type.includes('jpeg') ? 'jpg' : type.includes('webp') ? 'webp' : 'png';
  return new File([blob], name + '.' + extension, { type });
}

function getSourceImageDimensions() {
  return {
    width: els.sourceImage.naturalWidth || 1536,
    height: els.sourceImage.naturalHeight || 1024
  };
}

function updateSourceImagePresentation() {
  if (!els.sourceImage.naturalWidth || !els.sourceImage.naturalHeight) return;
  const { width, height } = getSourceImageDimensions();
  const ratio = width / height;
  els.sourceFrame.style.setProperty('--source-aspect-ratio', width + ' / ' + height);
  els.sourceFrame.classList.toggle('source-portrait', ratio < 0.9);
  els.sourceFrame.classList.toggle('source-square', ratio >= 0.9 && ratio <= 1.1);
  updateImageSizeOptions();
}

function scaleImageSize(width, height, minimumPixels = 0, maximumDimension = 4096, multiple = 64) {
  let scale = Math.max(1, Math.sqrt(minimumPixels / Math.max(1, width * height)));
  if (Math.max(width, height) * scale > maximumDimension) {
    scale = maximumDimension / Math.max(width, height);
  }
  let scaledWidth = Math.max(multiple, Math.round(width * scale / multiple) * multiple);
  let scaledHeight = Math.max(multiple, Math.round(height * scale / multiple) * multiple);
  while (scaledWidth * scaledHeight < minimumPixels && Math.max(scaledWidth, scaledHeight) < maximumDimension) {
    scaledWidth = Math.min(maximumDimension, scaledWidth + multiple);
    scaledHeight = Math.min(maximumDimension, scaledHeight + multiple);
  }
  return scaledWidth + 'x' + scaledHeight;
}

function getClosestFixedImageSize(width, height) {
  const ratio = width / Math.max(1, height);
  if (ratio > 1.15) return '1536x1024';
  if (ratio < 0.87) return '1024x1536';
  return '1024x1024';
}

function isBananaImageModel(modelId) {
  return /(?:gemini[-_/].*banana|nano[-_/]?banana)/i.test(modelId || '');
}

function getBananaAspectRatio(requestedSize) {
  const fixedRatios = {
    '1024x1024': '1:1',
    '1536x1024': '3:2',
    '1024x1536': '2:3'
  };
  if (fixedRatios[requestedSize]) return fixedRatios[requestedSize];

  const sourceSize = getSourceImageDimensions();
  const sourceRatio = sourceSize.width / Math.max(1, sourceSize.height);
  const supportedRatios = [
    ['1:1', 1],
    ['3:2', 3 / 2],
    ['2:3', 2 / 3],
    ['3:4', 3 / 4],
    ['4:3', 4 / 3],
    ['4:5', 4 / 5],
    ['5:4', 5 / 4],
    ['9:16', 9 / 16],
    ['16:9', 16 / 9],
    ['21:9', 21 / 9]
  ];
  return supportedRatios.reduce((best, candidate) => {
    const bestDistance = Math.abs(Math.log(sourceRatio / best[1]));
    const candidateDistance = Math.abs(Math.log(sourceRatio / candidate[1]));
    return candidateDistance < bestDistance ? candidate : best;
  })[0];
}

function getCompatibleImageSize(modelId, requestedSize) {
  const sourceSize = getSourceImageDimensions();
  const followsSource = requestedSize === 'source';
  const resolvedSize = followsSource ? sourceSize.width + 'x' + sourceSize.height : requestedSize;

  if (/seedream/i.test(modelId || '')) {
    if (followsSource) return scaleImageSize(sourceSize.width, sourceSize.height, 3686400);
    return {
      '1024x1024': '2048x2048',
      '1536x1024': '2496x1664',
      '1024x1536': '1664x2496'
    }[resolvedSize] || scaleImageSize(sourceSize.width, sourceSize.height, 3686400);
  }

  if (followsSource && /(gpt-image|dall-e)/i.test(modelId || '')) {
    return getClosestFixedImageSize(sourceSize.width, sourceSize.height);
  }

  return followsSource
    ? scaleImageSize(sourceSize.width, sourceSize.height, 0)
    : resolvedSize;
}

function updateImageSizeOptions() {
  const modelId = els.imageModelInput.value.trim();
  const sourceSize = getSourceImageDimensions();
  const ratioLabels = {
    source: '跟随原图 · ' + sourceSize.width + '×' + sourceSize.height,
    '1024x1024': '1:1',
    '1536x1024': '3:2 · 横图',
    '1024x1536': '2:3 · 竖图'
  };
  Array.from(els.sizeSelect.options).forEach((option) => {
    const effectiveSize = getCompatibleImageSize(modelId, option.value);
    const adapted = option.value === 'source'
      ? effectiveSize !== sourceSize.width + 'x' + sourceSize.height
      : effectiveSize !== option.value;
    option.textContent = ratioLabels[option.value] + ' · ' + effectiveSize.replace('x', '×') + (adapted ? '（模型适配）' : '');
  });
}

function buildImageEditForm(config, prompt, files, useArrayField, highInputFidelity = false, preservePrompt = false) {
  const usesBananaAdapter = isBananaImageModel(config.imageModel);
  const formData = new FormData();
  formData.append('model', config.imageModel || 'gpt-image-1');
  formData.append(
    'prompt',
    usesBananaAdapter && !preservePrompt
      ? prompt + '\nOutput requirement: return exactly one image using a ' + getBananaAspectRatio(els.sizeSelect.value) + ' aspect ratio.'
      : prompt
  );
  files.forEach((file) => {
    const fieldName = usesBananaAdapter ? 'image' : (useArrayField ? 'image[]' : 'image');
    formData.append(fieldName, file);
  });
  if (usesBananaAdapter) {
    formData.append('size', 'auto');
    formData.append('resolution', '1K');
    formData.append('n', '1');
  } else {
    formData.append('size', getCompatibleImageSize(config.imageModel, els.sizeSelect.value));
    formData.append('n', String(Number(els.countSelect.value)));
  }
  if (highInputFidelity && /gpt-image-1(?:\.5)?(?:$|[-_])/i.test(config.imageModel || '')) {
    formData.append('input_fidelity', 'high');
  }
  return formData;
}

function buildFusionInputText() {
  const usePlatformStyle = state.agentMode === 'platform';
  const useStyleReference = !usePlatformStyle && Boolean(state.styleReferenceUrl);
  const styleLabel = usePlatformStyle && state.selectedStyle
    ? state.selectedStyle + (state.selectedStyleVersion ? ' V' + state.selectedStyleVersion : '')
    : useStyleReference
      ? '智能默认 · 用户风格参考图'
      : '智能默认 · Agent 自主判断';
  const points = state.hotspots.map((hotspot, index) => {
    const hasProduct = Boolean(hotspot.productUrl);
    const userRequirement = hotspot.productText?.trim() || '';
    const requirement = hasProduct ? userRequirement : getHotspotRequirement(hotspot);
    return {
      point_id: index + 1,
      position_percent: {
        x: Number(Number(hotspot.x).toFixed(1)),
        y: Number(Number(hotspot.y).toFixed(1))
      },
      input_type: hasProduct
        ? (userRequirement ? 'product_image_and_text' : 'product_image')
        : (requirement ? 'text_only' : 'auto'),
      product_name: hasProduct ? (hotspot.productName || '用户上传商品') : null,
      requirement: requirement || null,
      product_reference_scope: hasProduct ? getProductReferenceScope(hotspot) : null,
      product_reference_rule: hasProduct
        ? '先检查整张商品图并判定单品或组合。组合内所有明确呈现的核心成员都必须保留，且锁定成员之间的相对方位、朝向、邻接/重叠、间距和尺度层级。'
        : null,
      anchor_rule: hasProduct
        ? '以图像 2 中同编号圆点锚定主件或整套组合。靠墙主件必须贴合并平行于对应墙面，其余组合成员从主件向室内展开，并保持参考图中的相对布局。'
        : '以图像 2 中同编号圆点实际落在的墙面、地面或墙地交界为准。'
    };
  });
  const structuredInput = {
    scene_mode: state.sceneMode,
    scene_scope: getSceneModeDefinition().label,
    room_type: state.selectedRoomType || null,
    room_type_rule: state.selectedRoomType
      ? '用户已明确选择空间类型，按该类型规划'
      : '用户未指定空间类型，必须根据原图固定设施、尺度和空间关系判断，不得默认按客厅规划',
    required_room_program: getRoomProgramRule() || null,
    plan_mode: usePlatformStyle ? 'platform_style' : 'smart_default',
    supplemental_input: els.promptInput.value.trim() || null,
    style: usePlatformStyle ? {
      name: state.selectedStyle || null,
      version: state.selectedStyleVersion || null,
      style_dna: buildSelectedStyleSignature() || null,
      fidelity_rule: '该风格是强制视觉规范，不是氛围参考；必须在墙面/柜体、主材质、配色比例、家具轮廓、灯具和标志细节中形成一眼可辨的差异'
    } : null,
    style_reference: useStyleReference ? {
      provided: true,
      file_name: state.styleReferenceName || '用户上传风格参考图',
      role: '替代 Style DNA，提取材质、配色、家具造型、灯光与软装语言；不得复制参考图的户型、镜头或家具位置'
    } : null,
    points
  };
  return [
    '请同时理解原始空间图、点位标注图、已选空间类型（如有）、空间现状、补充输入、当前风格依据，以及各编号的商品图或文字要求。',
    '当前场景必须使用“' + getSceneModeDefinition().label + '”的设计边界。',
    '当前风格依据：' + styleLabel,
    useStyleReference
      ? '智能默认模式已上传风格参考图。该图完全替代 Style DNA：提取并归纳其材质、配色比例、家具造型语言、灯光氛围和软装规则，再应用到用户原始房间；严禁复制参考图的户型、门窗、镜头、家具位置或具体空间构图。'
      : '',
    state.sceneMode === 'rough_shell'
      ? '毛坯模式竣工验收：原图只用于锁定结构几何、门窗洞口、梁柱、镜头和比例，不用于保留毛坯材质。逐面检查所有可见墙、地、顶、门套、踢脚线、柜体及固定构件，必须全部完成饰面、封边、收口和接缝，不得残留裸露水泥、破损抹灰、斑驳基层、施工缝、缺失侧板或未完成柜体。'
      : '',
    getRoomProgramRule(),
    shouldApplyTvSofaRules()
      ? '电视与沙发关系：用户、点位、商品图或方案没有明确要求电视、电视柜或媒体墙时，禁止自行添加。只要出现电视柜、媒体柜或媒体墙，就视为已经明确要求电视，必须同时生成电视，并将电视居中布置在柜体上方或与媒体墙完整整合，禁止只有电视柜没有电视。主沙发可见座面/开口必须正对屏幕，沙发中心、茶几中心和电视中心形成一条清晰观看轴线，并在 placement_plan 与 final_image_prompt 中写明沙发朝向的墙面和电视所在墙面。禁止侧墙电视、沙发与电视平行、电视位于沙发背后或关系模糊。精装房保留现有硬装；毛坯房中的电视和电视柜必须作为完整整面电视墙立面共同设计。'
      : '',
    '结构化用户输入：',
    JSON.stringify(structuredInput, null, 2),
    '图像 1 是原始空房图，负责锁定墙体、门窗、梁柱、透视、镜头和空间比例。',
    '图像 2 是同一场景的编号标注图。编号圆点是精确的表面落位锚点，不是可随意移动的大致区域；必须识别圆点所在的具体墙面、地面或墙地交界。',
    '对于沙发、床、柜体、书桌等通常靠墙的商品，只要编号圆点靠近墙面或墙地交界，就必须让商品背面贴合并平行于该最近墙面，主体从墙面向室内展开，不得移到房间中央。',
    '后续商品参考图按照相同编号排列。商品图是必须识别和保真的视觉约束；没有商品图的点位按文字要求设计。',
    '每张商品参考图必须先判断是单品还是完整组合。不得只识别画面中最大的主体；组合图中的地毯、装饰凳/脚凳、茶几、边几、椅子、灯具及其他明确参与构图的核心成员均不可省略。',
    '若为组合图，必须在 placement_plan.visual_lock 和 final_image_prompt 中逐项列出核心成员，并锁定它们的左右、前后、邻接或重叠关系、朝向、间距及尺度层级；仅允许为房间尺度和通行做最小调整。',
    '商品图已存在时，以商品图识别出的品类为准；自定义文字只作补充。不得用演示默认文字把沙发误判成柜体、把茶几误判成沙发，或改变商品品类。',
    '用户没有填写自定义文字时，不得把点位占位文案当作商品描述；商品图本身就是完整要求。用户补充文字可以强调成员，但不得让未被点名的可见组合成员消失。',
    '对每张商品图建立不可改款的商品身份锁。placement_plan.visual_lock 必须具体写出：商品类别、整体轮廓、长宽高比例、主体颜色、主材质、关键结构、腿脚/扶手/门板/把手/灯臂等部件数量与形态、纹理图案、组合成员清单，以及成员间相对布局。不得只写“保持参考图”或“忠实还原”。',
    '最终生图模型不会再次接收原始 Style DNA。严格按系统提示词的 JSON 输出协议返回；final_image_prompt 必须把 Style DNA 转译为具体可见的硬装、材质、配色、家具、灯具与细节方案，并能直接独立交给最终生图模型。'
  ].filter(Boolean).join('\n');
}

async function buildFusionContent(annotatedSceneUrl) {
  const originalSceneUrl = (await buildSceneCanvas(false)).toDataURL('image/jpeg', 0.86);
  const content = [
    { type: 'text', text: buildFusionInputText() },
    { type: 'text', text: '图像 1：用户上传的原始空房图（无编号），以此图锁定结构和镜头。' },
    { type: 'image_url', image_url: { url: originalSceneUrl, detail: 'high' } },
    { type: 'text', text: '图像 2：同一张空房图的点位标注版本，编号对应下方要求和商品图。' },
    { type: 'image_url', image_url: { url: annotatedSceneUrl, detail: 'high' } }
  ];

  if (state.agentMode === 'default' && state.styleReferenceUrl) {
    content.push({
      type: 'text',
      text: '风格参考图：' + (state.styleReferenceName || '用户上传图片') + '。该图替代 Style DNA，只提取材质、色彩、家具语言、灯光与软装氛围；不得复制其户型、镜头、家具位置或空间构图。'
    });
    content.push({ type: 'image_url', image_url: { url: await imageUrlToAgentDataUrl(state.styleReferenceUrl), detail: 'high' } });
  }

  for (let index = 0; index < state.hotspots.length; index += 1) {
    const hotspot = state.hotspots[index];
    if (!hotspot.productUrl) continue;
    content.push({
      type: 'text',
      text: '位置 ' + (index + 1) + ' 的商品参考图：' + (hotspot.productName || '用户上传商品')
        + '。参考范围：' + getProductReferenceScopeLabel(hotspot)
        + '。必须检查整张图；若包含多个协同家具或软装，它们全部属于必须还原的组合成员，并保持原组合的相对布局。'
    });
    content.push({ type: 'image_url', image_url: { url: await imageUrlToAgentDataUrl(hotspot.productUrl), detail: 'high' } });
  }
  return content;
}

async function fetchLocalJson(path, options = {}, timeoutMs = FUSION_REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(path, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Dify 工作流请求超时。');
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!response.ok) throw new Error(data.message || 'Dify 工作流请求失败（' + response.status + '）');
  return data;
}

async function buildDifyFusionPayload(annotatedSceneUrl) {
  const cleanSourceUrl = (await buildSceneCanvas(false)).toDataURL('image/jpeg', 0.86);
  const images = [
    { name: '01-clean-source-room.jpg', dataUrl: cleanSourceUrl },
    { name: '02-room-with-placement-points.jpg', dataUrl: annotatedSceneUrl }
  ];
  const pointManifest = [];

  for (let index = 0; index < state.hotspots.length; index += 1) {
    const hotspot = state.hotspots[index];
    const customText = hotspot.productText?.trim() || '';
    let productImageIndex = null;
    if (hotspot.productUrl) {
      productImageIndex = images.length + 1;
      images.push({
        name: 'point-' + (index + 1) + '-' + (hotspot.productName || 'product.jpg'),
        dataUrl: await imageUrlToAgentDataUrl(hotspot.productUrl)
      });
    }
    pointManifest.push({
      point_id: index + 1,
      x_percent: Number(Number(hotspot.x).toFixed(1)),
      y_percent: Number(Number(hotspot.y).toFixed(1)),
      input_type: hotspot.productUrl
        ? (customText ? 'product_image_and_text' : 'product_image')
        : (getHotspotRequirement(hotspot) ? 'text_only' : 'auto'),
      product_image_index: productImageIndex,
      product_name: hotspot.productUrl ? (hotspot.productName || '用户上传商品') : '',
      requirement: getHotspotRequirement(hotspot),
      product_reference_scope: hotspot.productUrl ? getProductReferenceScope(hotspot) : null
    });
  }

  return {
    sceneMode: state.sceneMode,
    images,
    inputs: {
      point_count: state.hotspots.length,
      point_manifest: JSON.stringify(pointManifest, null, 2),
      room_type: String(state.selectedRoomType || ''),
      style_name: String(state.selectedStyle || '未命名平台风格'),
      style_version: String(state.selectedStyleVersion || ''),
      style_dna: String(buildSelectedStyleSignature() || state.selectedStylePrompt || ''),
      supplemental_input: String(els.promptInput.value || '').trim(),
      negative_prompt: String(els.negativeInput.value || '').trim()
    }
  };
}

function parseDifyJsonValue(value) {
  if (value && typeof value === 'object') return value;
  const text = String(value || '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function runDifyFusionAgent(annotatedSceneUrl, timeoutMs) {
  const result = await fetchLocalJson('/api/dify/fusion', {
    method: 'POST',
    body: JSON.stringify(await buildDifyFusionPayload(annotatedSceneUrl))
  }, timeoutMs);
  const outputs = result.outputs && typeof result.outputs === 'object' ? result.outputs : {};
  const parsedFusion = parseDifyJsonValue(outputs.fusion_result);
  const placementPlan = parseDifyJsonValue(outputs.placement_plan);
  const parsed = parsedFusion || {
    ...outputs,
    placement_plan: Array.isArray(placementPlan) ? placementPlan : []
  };
  const finalPrompt = String(outputs.final_image_prompt || parsed?.final_image_prompt || '').trim();
  if (!finalPrompt) throw new Error('Dify 工作流没有返回 final_image_prompt。');
  const raw = typeof outputs.fusion_result === 'string' && outputs.fusion_result.trim()
    ? outputs.fusion_result
    : JSON.stringify(parsed);
  return {
    raw,
    parsed,
    finalPrompt,
    directFinalPrompt: true,
    workflowRunId: result.workflowRunId || '',
    workflowElapsedTime: result.elapsedTime ?? null
  };
}

function getFusionModelCandidates(selectedModelId) {
  const availableModels = state.agentModels.filter((model) => model.available !== false && !isImageGenerationModel(model));
  const availableIds = new Set(availableModels.map((model) => model.id));
  const preferredIds = [
    selectedModelId,
    'qwen3-vl-plus',
    'qwen-vl-max',
    'qwen3-vl-flash',
    'qwen-vl-plus',
    'gemini-3.1-pro-preview',
    'gemini-2.5-pro',
    'gpt-5.2-chat'
  ];
  const discoveredIds = availableModels.filter(isLikelyMultimodalTextModel).map((model) => model.id);
  return [...preferredIds, ...discoveredIds].filter((id, index, ids) => id && availableIds.has(id) && ids.indexOf(id) === index);
}

function isRetryableFusionModelError(error) {
  return /(not available|not found|not accessible|invalid model|does not exist|unsupported|NO_IMAGE|image_generation_call|upstream[_\s-]*error|上游服务暂时不可用|service unavailable|bad gateway|gateway timeout|too many requests|rate limit|overloaded|timeout|timed out|超时|status[^0-9]*(429|500|502|503|504)|api error\s*\((429|500|502|503|504)\))/i.test(error.message || '');
}

async function runFusionAgent(annotatedSceneUrl, options = {}) {
  const activeAgent = getActiveAgentConfig();
  const timeoutMs = Number(options.timeoutMs) || FUSION_REQUEST_TIMEOUT_MS;
  if (activeAgent.mode === 'platform' && ['rough_shell', 'finished_empty'].includes(state.sceneMode)) {
    return runDifyFusionAgent(annotatedSceneUrl, timeoutMs);
  }
  const fusionModelId = activeAgent.modelId || 'gemini-3.1-pro';
  const allowFallback = options.allowFallback !== false;
  if (isImageGenerationModel({ id: fusionModelId })) {
    throw new Error('Agent 基础模型不能使用生图模型 ' + fusionModelId + '。请选择 Gemini Pro、GPT、Claude 或 Qwen VL 等能看图并返回文字的模型。');
  }
  const content = await buildFusionContent(annotatedSceneUrl);
  const candidates = allowFallback ? getFusionModelCandidates(fusionModelId) : [fusionModelId];
  let lastError = null;

  for (let index = 0; index < candidates.length; index += 1) {
    const modelId = candidates[index];
    try {
      const data = await apiFetch('/chat/completions', {
        method: 'POST',
        body: JSON.stringify({
          model: modelId,
          temperature: 0.35,
          messages: [
            {
              role: 'system',
              content: getRuntimeAgentSystemPrompt(activeAgent)
            },
            { role: 'user', content }
          ]
        })
      }, timeoutMs);
      const prompt = extractText(data).trim();
      if (!prompt) throw new Error('融合模型没有返回最终提示词。');
      if (isInvalidFusionOutput(prompt)) throw new Error('模型返回了 image_generation_call，而不是文字提示词。');
      if (modelId !== fusionModelId) {
        if (activeAgent.mode === 'platform') {
          state.selectedFusionAgentModel = modelId;
          const activeFusionAgent = getActiveFusionAgentState();
          if (activeFusionAgent) activeFusionAgent.modelId = modelId;
          state.fusionAgentModelOverrides[state.sceneMode] = modelId;
          els.fusionAgentModelSelect.value = modelId;
        } else {
          state.selectedAgentModel = modelId;
          els.agentModelSelect.value = modelId;
          els.textModelInput.value = modelId;
        }
      }
      return parseFusionAgentOutput(prompt);
    } catch (error) {
      lastError = error;
      if (!isRetryableFusionModelError(error)) throw error;
      const nextModelId = candidates[index + 1];
      if (nextModelId) {
        const transientFailure = /(429|500|502|503|504|上游服务暂时不可用|service unavailable|bad gateway|gateway timeout|rate limit|overloaded|timeout|超时)/i.test(error.message || '');
        log(
          '融合模型 ' + modelId + (transientFailure ? ' 暂时不可用' : ' 不可用')
          + '，正在自动切换到 ' + nextModelId + '...'
        );
      }
    }
  }
  throw lastError || new Error('没有可用的多模态融合模型。');
}

async function syncExternalModelsForGeneration() {
  const data = await apiFetch('/models');
  const models = extractModelList(data);
  if (!models.length) throw new Error('接口已响应，但没有返回模型列表。');
  const external = applyExternalModels(models);
  if (!external.textModels.length) throw new Error('/models 中没有可用于融合理解的文字模型。');
  return external;
}

function buildFusionProductIdentityLock(fusionOutput) {
  const placements = fusionOutput?.parsed?.placement_plan;
  if (!Array.isArray(placements)) return '';
  const locks = placements.map((placement) => {
    const pointId = placement?.point_id ?? placement?.position ?? placement?.id;
    const generatedLock = [
      Array.isArray(placement?.items) && placement.items.length ? '核心成员：' + placement.items.join('、') : '',
      Array.isArray(placement?.identity_features) && placement.identity_features.length ? '身份特征：' + placement.identity_features.join('、') : '',
      Array.isArray(placement?.relative_layout) && placement.relative_layout.length ? '组合布局：' + placement.relative_layout.join('、') : '',
      Array.isArray(placement?.preservation) && placement.preservation.length ? '保真要求：' + placement.preservation.join('、') : ''
    ].filter(Boolean).join('；');
    const visualLock = String(placement?.visual_lock || generatedLock).trim();
    if (!pointId || !visualLock) return '';
    const placementRule = String(placement?.placement || '').trim();
    return '位置 ' + pointId + ' 商品身份锁：' + visualLock
      + (placementRule ? '；落位与朝向：' + placementRule : '');
  }).filter(Boolean);
  if (!locks.length) return '';
  return [
    '【最高优先级：商品身份锁】以下内容由融合 Agent 对商品原图逐张识别得出，属于不可改款约束。',
    ...locks,
    '风格、灯光和空间适配只能改变周围环境、真实光照与必要透视，禁止改变上述商品的类别、轮廓、比例、颜色、材质、结构、部件数量、纹理和组合成员。若商品身份锁与风格冲突，以商品身份锁为准。'
  ].join('\n');
}

function buildFinalPromptText(finalPrompt, fusionOutput = null) {
  const referenceManifest = state.hotspots.map((hotspot, index) => hotspot.productUrl
    ? '位置 ' + (index + 1) + ' 商品参考：' + (hotspot.productName || '用户上传商品')
      + '（' + getProductReferenceScopeLabel(hotspot) + '）'
    : '').filter(Boolean).join('；');
  const styleReferenceRule = state.agentMode === 'default' && state.styleReferenceUrl
    ? '智能默认模式使用用户上传的风格参考图“' + (state.styleReferenceName || '未命名图片') + '”替代 Style DNA。必须将其材质、配色比例、家具造型语言、灯光氛围和软装规则应用到用户原始房间，但不得复制参考图的户型、门窗、镜头、家具位置或具体构图。'
    : '';
  const placementManifest = state.hotspots.map((hotspot, index) => {
    const requirement = getHotspotRequirement(hotspot);
    return '位置 ' + (index + 1)
      + ' 锚点（' + getPointRegionLabel(hotspot) + '，横向 ' + Number(hotspot.x).toFixed(1) + '%，纵向 ' + Number(hotspot.y).toFixed(1) + '%）：'
      + requirement + '。具体落位以输入参考板上同编号圆点实际所在的墙面、地面或墙地交界为准';
  }).join('；');
  const preservationRule = state.sceneMode === 'finished_empty'
    ? '这是精装空房软装任务：必须严格保留原始场景的墙体、门窗、梁柱、透视、镜头位置、空间比例，以及现有墙面、地面、天花、踢脚线、门套、固定柜体和固定灯具等全部硬装；只允许新增或调整家具与软装。'
    : '这是毛坯房全案任务：只锁定原始场景的墙体位置、门窗洞口、梁柱、透视、镜头位置与空间比例。原图中的裸露水泥、破损抹灰、斑驳基层、施工缝和未完成柜体不是需要保留的硬装，必须按照方案全部完成为可交付的墙地顶、门套、踢脚线、固定柜体、灯光、家具和软装设计。';
  const roughShellCompletionRule = state.sceneMode === 'rough_shell'
    ? '执行逐面竣工检查：画面中每一面可见墙体、地面、天花、梁柱饰面、门窗收口、踢脚线、固定柜体及其侧板/顶板/底板/接缝都必须完整、连续、平整并符合选定风格。最终图不得出现任何残留毛坯、破损、裸露基层、临时施工面、缺失封板或未完成收口。'
    : '';
  const applyTvSofaRules = shouldApplyTvSofaRules();
  const tvSofaRule = !applyTvSofaRules
    ? ''
    : state.sceneMode === 'rough_shell'
    ? '【最高优先级：电视柜、电视与沙发轴线】用户、点位、商品图或融合方案未明确要求电视、电视柜或媒体墙时，不得自行添加。只要出现电视柜、媒体柜或媒体墙，就必须同时生成电视，将电视居中布置在柜体上方或完整整合进媒体墙，禁止只有电视柜没有电视。主沙发可见座面/开口必须正对屏幕，沙发中心、茶几中心和电视中心必须形成同一条清晰观看轴线，电视平面与观看轴线接近垂直。电视与柜体必须按真实墙角、柱、转折或洞口边界共同组成整面连续电视墙。禁止侧墙电视、沙发与电视平行、电视位于沙发背后、电视与柜体分离、关系模糊或局部悬浮电视板。'
    : '【最高优先级：电视柜、电视与沙发轴线】用户、点位、商品图或融合方案未明确要求电视、电视柜或媒体墙时，不得自行添加。只要出现电视柜、媒体柜或媒体墙，就必须同时生成电视，将电视居中布置在柜体上方或完整整合进媒体墙，禁止只有电视柜没有电视。必须保留现有硬装，主沙发可见座面/开口正对屏幕，沙发中心、茶几中心和电视中心形成同一条清晰观看轴线，电视平面与观看轴线接近垂直。禁止侧墙电视、沙发与电视平行、电视位于沙发背后、电视与柜体分离或关系模糊。';
  const tvSofaVerificationRule = applyTvSofaRules
    ? '最终构图验收：若画面出现电视，必须能从画面中直接看出主沙发座面朝向电视，且电视中心位于主沙发的正前方视线范围内；若只能侧看、斜看或关系无法确认，则该构图不合格。'
    : '';
  const tvSofaNegativeRule = applyTvSofaRules
    ? '禁止：出现电视柜却没有电视、电视与电视柜分离、未经要求自行添加电视系统、侧墙电视、沙发与电视平行、电视位于沙发背后、主沙发未朝向屏幕、电视与沙发观看轴线不清晰。'
    : '';
  const productIdentityLock = buildFusionProductIdentityLock(fusionOutput);
  return [
    getRoomProgramRule(),
    tvSofaRule,
    finalPrompt,
    productIdentityLock,
    preservationRule,
    roughShellCompletionRule,
    '清理原图中所有人物、建筑垃圾、垃圾、散落工具、临时施工材料、保护包装及无关杂物，但不得误删或遮挡任何固定建筑结构。',
    placementManifest ? '严格遵守以下点位锚点，不得把对应家具或商品移动到其他墙面、开口另一侧、房间中央或无关区域；只允许为尺度和通行做最小幅度调整：' + placementManifest : '',
    placementManifest ? '编号圆点不是大致区域，而是商品落位的表面锚点。先识别圆点所在的具体墙面、地面或墙地交界。对于沙发、床、柜体、书桌等通常靠墙的商品，如果圆点靠近墙面或墙地交界，必须让商品背面贴合并平行于该最近墙面，主体从墙面向室内展开；严禁为了构图把它移到房间中央。' : '',
    referenceManifest,
    referenceManifest ? '逐张检查整张商品参考图并判断其为单品还是完整组合。单品必须严格保留品类、轮廓、结构、比例、颜色、材质、纹理、部件关系和识别特征；组合图中的所有核心成员都必须出现，不得只保留最大主体，也不得替换、泛化或重新设计。' : '',
    referenceManifest ? '若参考图包含沙发、地毯、装饰凳/脚凳、茶几、边几、椅子、灯具或其他协同软装，必须全部还原，并保持参考图中的左右、前后、邻接或重叠关系、朝向、间距及尺度层级。编号点锚定主件或整套组合，只允许为房间尺度、门窗使用和通行做最小布局适配。' : '',
    styleReferenceRule,
    '家具、硬装（如当前场景允许）、灯光和软装必须自然融合为同一套风格，同时保证尺度可信、家具落地、门窗可用、通道畅通和整体布局合理。',
    tvSofaVerificationRule,
    tvSofaNegativeRule,
    '最终只输出一张完整室内效果图，不得输出拼版、白底商品图、编号、文字或参考板。',
    els.negativeInput.value.trim() ? '负向要求：' + els.negativeInput.value.trim() : ''
  ].filter(Boolean).join('\n');
}

async function runFinalImageModel(fusionOutput) {
  const config = getConfig();
  const usesDirectFinalPrompt = fusionOutput?.directFinalPrompt === true;
  const cleanSourceCanvas = await buildSceneCanvas(false);
  const annotatedSourceCanvas = await buildSceneCanvas(true);
  const productReferences = [];
  const styleReference = state.agentMode === 'default' && state.styleReferenceUrl
    ? {
        name: state.styleReferenceName || '用户上传风格参考图',
        blob: await urlToBlob(state.styleReferenceUrl)
      }
    : null;

  for (let index = 0; index < state.hotspots.length; index += 1) {
    const hotspot = state.hotspots[index];
    if (!hotspot.productUrl) continue;
    productReferences.push({
      position: index + 1,
      name: hotspot.productName || '用户上传商品',
      scopeLabel: getProductReferenceScopeLabel(hotspot),
      blob: await urlToBlob(hotspot.productUrl)
    });
  }

  const fullPrompt = usesDirectFinalPrompt
    ? String(fusionOutput.finalPrompt || '').trim()
    : buildFinalPromptText(fusionOutput.finalPrompt, fusionOutput);
  if (!fullPrompt) throw new Error('融合 Agent 没有返回可发送给生图模型的最终提示词。');

  if (usesDirectFinalPrompt || productReferences.length || styleReference) {
    const cleanSourceBlob = await canvasToBlob(cleanSourceCanvas);
    const annotatedSourceBlob = await canvasToBlob(annotatedSourceCanvas);
    const multiImageFiles = [
      new File([cleanSourceBlob], '01-clean-source-room.png', { type: 'image/png' }),
      new File([annotatedSourceBlob], '02-room-with-placement-points.png', { type: 'image/png' })
    ];
    const multiImageDescriptions = [
      '图像 1：无编号的原始房间，是唯一的基础场景与最终构图依据；必须保留其结构、镜头、透视和画幅。',
      '图像 2：同一房间的点位标注图，只用于读取编号所在的精确墙面、地面或墙地交界；最终结果必须移除编号圆点。'
    ];

    if (styleReference) {
      multiImageFiles.push(new File(
        [styleReference.blob],
        '03-style-reference.png',
        { type: styleReference.blob.type || 'image/png' }
      ));
      multiImageDescriptions.push(
        '图像 ' + multiImageFiles.length + '：风格参考原图“' + styleReference.name
        + '”，仅提取材质、配色、家具语言、灯光和软装，不复制其户型、镜头或家具位置。'
      );
    }

    productReferences.forEach((reference) => {
      multiImageFiles.push(new File(
        [reference.blob],
        String(multiImageFiles.length + 1).padStart(2, '0') + '-point-' + reference.position + '-product-reference.png',
        { type: reference.blob.type || 'image/png' }
      ));
      multiImageDescriptions.push(
        '图像 ' + multiImageFiles.length + '：位置 ' + reference.position + ' 的商品原图“' + reference.name
        + '”（' + reference.scopeLabel + '）。这是不可改款的商品身份图，不是风格灵感图。必须直接复现其品类、整体轮廓、长宽高比例、主体颜色、主材质、关键结构、部件数量与形态、纹理和识别特征；禁止重新设计、同类替换或仅保留大致风格。若图中是组合，所有核心成员及其相对布局都必须保留。'
      );
    });

    const multiImagePrompt = usesDirectFinalPrompt
      ? fullPrompt
      : fullPrompt
        + '\n【多图输入顺序与用途】\n' + multiImageDescriptions.join('\n')
        + '\n商品原图均以独立完整图片传入，不得把它们视为缩略图、情绪图或可自由改款的灵感。商品造型优先级高于整体风格；整体风格只能作用于房间硬装、环境配色和未指定物件。仅允许为原始房间的透视、光照和真实尺度做必要适配。'
        + '\n最终只输出以图像 1 为基础的一张完整房间效果图，不得输出图像 2 的圆点、商品白底、参考图边框、拼版或文字。';

    setFinalPrompt(
      multiImagePrompt,
      usesDirectFinalPrompt ? 'Dify 最终提示词 · 多图输入' : '商品原图多图融合'
    );
    try {
      const multiImageData = await apiFetchForm(
        '/images/edits',
        buildImageEditForm(
          config,
          multiImagePrompt,
          multiImageFiles,
          true,
          productReferences.length > 0,
          usesDirectFinalPrompt
        )
      );
      const multiImageResults = normalizeImageResult(multiImageData);
      if (!multiImageResults.length) throw new Error('多图生图接口没有返回图片。');
      return {
        images: multiImageResults,
        mode: usesDirectFinalPrompt ? 'Dify 最终提示词 · 多图输入' : '商品原图多图融合'
      };
    } catch (multiImageError) {
      const canFallback = /(image\[\]|multiple images|multi-image|array|too many images|only one image|invalid.*image|invalid request|unsupported|gemini api error\s*\(400\)|不支持多图|多图.*不支持|没有返回图片|status[^0-9]*(400|415|422))/i.test(multiImageError.message || '');
      if (!canFallback) throw multiImageError;
      log('当前最终生图接口不支持独立多图输入，已自动回退到综合参考板。商品保真度可能低于多图模式。', 'error');
    }

    const referenceBoardBlob = await buildReferenceBoard(annotatedSourceCanvas, productReferences, styleReference);
    const referenceBoardFile = new File([referenceBoardBlob], 'scene-style-and-products-reference-board.png', { type: 'image/png' });
    const modeLabel = [
      styleReference ? '风格参考' : '',
      productReferences.length ? '商品参考' : ''
    ].filter(Boolean).join('与') + '板融合';
    const boardPrompt = usesDirectFinalPrompt
      ? fullPrompt
      : fullPrompt
        + '\n当前唯一输入图是一张综合参考板：上方是带橙色编号圆点的用户原始房间；下方是风格参考图和/或同编号商品参考图。'
        + (styleReference ? '\n下方标为“风格参考图”的图片替代 Style DNA，只用于提取材质、配色、家具造型、灯光和软装语言；不得复制其房间结构、镜头、家具位置或构图。' : '')
        + (productReferences.length ? '\n必须先判断每个圆点实际位于哪个墙面、地面或墙地交界，再把同编号单品或完整组合放在该表面区域。靠墙主件在圆点靠墙时必须背靠并平行于该墙，其余组合成员从主件向室内展开，不得为了居中构图移入房间中央。' : '')
        + (productReferences.length ? '\n逐张检查下方商品参考图的全部内容。若一张图包含成套家具或软装组合，图中的地毯、装饰凳/脚凳、茶几、边几、椅子、灯具等核心成员全部必须保留，并维持原图中的相对方位、朝向、邻接/重叠、间距和尺度层级；不得只生成最大的主体。' : '')
        + '\n最终结果必须恢复为单张完整房间效果图，并清除所有橙色圆点、编号、参考板排版、商品白底、风格参考图边框和文字。';
    setFinalPrompt(boardPrompt, modeLabel);
    try {
      const data = await apiFetchForm(
        '/images/edits',
        buildImageEditForm(config, boardPrompt, [referenceBoardFile], false, false, usesDirectFinalPrompt)
      );
      const images = normalizeImageResult(data);
      if (!images.length) throw new Error('综合参考板图生图接口没有返回图片。');
      return { images, mode: modeLabel };
    } catch (boardError) {
      if (isBananaImageModel(config.imageModel)) {
        throw new Error('Banana 2.1 综合参考板请求失败：' + boardError.message);
      }
      throw boardError;
    }
  }

  const annotatedBlob = await canvasToBlob(annotatedSourceCanvas);
  const annotatedFile = new File([annotatedBlob], '01-room-with-placement-points.png', { type: 'image/png' });
  const pointPrompt = fullPrompt
    + '\n输入图中的橙色编号圆点是精确落位锚点。按编号要求在圆点实际所在的墙面、地面或墙地交界布置内容；靠墙类家具在点位靠墙时必须贴合并平行于该墙。最终图中移除全部圆点和编号。';
  setFinalPrompt(pointPrompt, '点位图生图');
  const data = await apiFetchForm('/images/edits', buildImageEditForm(config, pointPrompt, [annotatedFile], false));
  const images = normalizeImageResult(data);
  if (!images.length) throw new Error('图生图接口没有返回可展示的图片。');
  return { images, mode: '图生图' };
}

function createGenerationTimer() {
  const startedAt = Date.now();
  const durationKeyByStage = {
    modelSync: 'modelSyncMs',
    annotate: 'annotateMs',
    fusion: 'fusionMs',
    render: 'renderMs'
  };
  const durations = {
    modelSyncMs: null,
    annotateMs: null,
    fusionMs: null,
    renderMs: null
  };
  let activeStage = '';
  let stageStartedAt = 0;

  const finish = (stage = activeStage) => {
    if (!stage || stage !== activeStage) return;
    const durationKey = durationKeyByStage[stage];
    if (durationKey) durations[durationKey] = Date.now() - stageStartedAt;
    activeStage = '';
    stageStartedAt = 0;
  };

  return {
    start(stage) {
      if (activeStage) finish(activeStage);
      activeStage = stage;
      stageStartedAt = Date.now();
    },
    finish,
    snapshot(failedStage = '') {
      const activeStageAtSnapshot = activeStage;
      if (activeStage) finish(activeStage);
      return {
        ...durations,
        totalMs: Date.now() - startedAt,
        failedStage: failedStage || activeStageAtSnapshot || ''
      };
    }
  };
}

async function generateWithApi() {
  if (!state.hotspots.length) { log('请先在空房图上添加至少一个点位。', 'error'); return; }
  const timer = createGenerationTimer();
  let completedTimings = null;
  setBusy(true);
  resetPipeline();
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
  state.promptTab = 'composed';
  renderPromptInspector();
  try {
    log('正在同步当前 API Key 可用的模型...');
    timer.start('modelSync');
    try {
      const external = await syncExternalModelsForGeneration();
      const activeAgent = getActiveAgentConfig();
      log(
        state.agentMode === 'platform'
          ? '已同步最终生图接口模型；方案理解将使用 ' + activeAgent.name + '。'
          : '已同步 ' + external.textModels.length + ' 个融合模型，当前使用 ' + activeAgent.modelId + '。',
        'success'
      );
    } catch (error) {
      log('模型列表同步失败，将按当前选择继续：' + error.message, 'error');
    } finally {
      timer.finish('modelSync');
    }

    setPipelineStep('annotate', 'busy');
    log('正在把编号绘制到空房图...');
    timer.start('annotate');
    const annotatedSceneUrl = (await buildSceneCanvas(true)).toDataURL('image/jpeg', 0.88);
    timer.finish('annotate');
    setPipelineStep('annotate', 'done');

    setPipelineStep('fusion', 'busy');
    const activeAgent = getActiveAgentConfig();
    const fusionMessage = '正在调用 ' + activeAgent.name + (activeAgent.version ? ' V' + activeAgent.version : '') + ' 理解房间、点位和商品';
    const fusionStartedAt = Date.now();
    log(fusionMessage + '...');
    const fusionElapsedTimer = window.setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - fusionStartedAt) / 1000);
      log(fusionMessage + '（已等待 ' + elapsedSeconds + ' 秒）...');
    }, 10000);
    let fusionOutput;
    timer.start('fusion');
    try {
      fusionOutput = await runFusionAgent(annotatedSceneUrl);
    } finally {
      timer.finish('fusion');
      window.clearInterval(fusionElapsedTimer);
    }
    setFusedPrompt(fusionOutput.raw);
    setPipelineStep('fusion', 'done');

    setPipelineStep('render', 'busy');
    const productCount = state.hotspots.filter((hotspot) => hotspot.productUrl).length;
    const styleReferenceNote = state.agentMode === 'default' && state.styleReferenceUrl ? '、1 张风格参考图' : '';
    const config = getConfig();
    const requestedSize = els.sizeSelect.value;
    const effectiveSize = getCompatibleImageSize(config.imageModel, requestedSize);
    const sizeNote = effectiveSize !== requestedSize ? '，输出尺寸已自动适配为 ' + effectiveSize : '，输出尺寸 ' + effectiveSize;
    const renderMessage = '正在把原始空房图、' + productCount + ' 张商品图' + styleReferenceNote + '和方案提示词发送给最终生图模型' + sizeNote;
    const renderStartedAt = Date.now();
    log(renderMessage + '...');
    const elapsedTimer = window.setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - renderStartedAt) / 1000);
      log(renderMessage + '（已等待 ' + elapsedSeconds + ' 秒）...');
    }, 10000);
    let result;
    timer.start('render');
    try {
      result = await runFinalImageModel(fusionOutput);
    } finally {
      timer.finish('render');
      window.clearInterval(elapsedTimer);
    }
    releaseGeneratedResultUrls();
    state.results = await cacheGeneratedResults(
      result.images.map((url) => ({ url, label: result.mode + ' · ' + (config.imageModel || 'image') }))
    );
    renderResults();
    setPipelineStep('render', 'done');
    completedTimings = timer.snapshot();
    let historySaved = false;
    try {
      await saveGenerationHistory({ status: 'success', results: state.results, timings: completedTimings });
      historySaved = true;
    } catch (historyError) {
      console.warn('生成成功，但本地记录保存失败。', historyError);
    }
    log('三步生成流程已完成，本次只调用了 ' + activeAgent.name + '，最终模型已接收商品参考图'
      + (styleReferenceNote ? '和风格参考图' : '')
      + '，总耗时 ' + formatDuration(completedTimings.totalMs)
      + (historySaved ? '，并已保存到本地记录。' : '。'), 'success');
  } catch (error) {
    if (state.activePipelineStep) setPipelineStep(state.activePipelineStep, 'error');
    const failedTimings = completedTimings || timer.snapshot(state.activePipelineStep || '');
    if (!failedTimings.failedStage) failedTimings.failedStage = 'setup';
    try {
      await saveGenerationHistory({ status: 'failed', errorMessage: error.message, timings: failedTimings });
    } catch (historyError) {
      console.warn('失败记录保存失败。', historyError);
    }
    const retryHint = /(超过|超时|未返回)/.test(error.message)
      ? '；请重试，或在 Agent 下拉框切换到响应更快的多模态模型。'
      : '；你也可以先点击「本地演示生成」验证流程。';
    log(error.message + '（本次耗时 ' + formatDuration(failedTimings.totalMs) + '）' + retryHint, 'error');
  } finally {
    setBusy(false);
  }
}

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function withTimeout(promise, timeoutMs, message) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(message)), timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => window.clearTimeout(timeoutId));
}

function saveBatchHistoryInBackground(options) {
  void withTimeout(
    saveGenerationHistory(options),
    BATCH_HISTORY_SAVE_TIMEOUT_MS,
    '批量测试记录保存超过 ' + Math.round(BATCH_HISTORY_SAVE_TIMEOUT_MS / 1000) + ' 秒，队列已继续执行。'
  ).catch((error) => {
    console.warn('批量测试记录未能及时保存，但不会阻塞后续任务。', error);
  });
}

async function generateDemo() {
  if (!state.hotspots.length) { log('请先在空房图上添加至少一个点位。', 'error'); return; }
  const timer = createGenerationTimer();
  let completedTimings = null;
  setBusy(true);
  resetPipeline();
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
  state.promptTab = 'composed';
  renderPromptInspector();
  try {
    setPipelineStep('annotate', 'busy');
    log('本地演示：正在合成带编号的空房图...');
    timer.start('annotate');
    await buildSceneCanvas(true);
    await wait(260);
    timer.finish('annotate');
    setPipelineStep('annotate', 'done');

    setPipelineStep('fusion', 'busy');
    log('本地演示：正在由当前方案 Agent 理解房间类型、商品图和文字要求...');
    timer.start('fusion');
    await wait(420);
    setFusedPrompt(buildPrompt() + '。方案输出：严格按照编号位置进行商品替换与空间规划，商品外观以用户参考图为准。');
    timer.finish('fusion');
    setPipelineStep('fusion', 'done');

    setPipelineStep('render', 'busy');
    log('本地演示：正在用原始空房图生成最终效果...');
    timer.start('render');
    await wait(300);
    setFinalPrompt(buildFinalPromptText(state.fusedPrompt), '本地演示预览 · 不发起真实请求');
    await wait(140);
    const count = Number(els.countSelect.value);
    const resultStyleLabel = state.agentMode === 'platform'
      ? state.selectedStyle + (state.selectedStyleVersion ? ' V' + state.selectedStyleVersion : '')
      : state.styleReferenceUrl
        ? '智能默认 · 风格参考图'
        : '智能默认';
    releaseGeneratedResultUrls();
    state.results = Array.from({ length: count }, (_, index) => ({ url: 'assets/rough-result.svg?variant=' + index, label: '本地演示 · ' + resultStyleLabel }));
    timer.finish('render');
    renderResults();
    setPipelineStep('render', 'done');
    completedTimings = timer.snapshot();
    let historySaved = false;
    try {
      await saveGenerationHistory({ status: 'success', results: state.results, isDemo: true, timings: completedTimings });
      historySaved = true;
    } catch (historyError) {
      console.warn('本地演示成功，但记录保存失败。', historyError);
    }
    log('本地三步流程演示完成'
      + '，总耗时 ' + formatDuration(completedTimings.totalMs)
      + (historySaved ? '，并已保存到本地记录。' : '。')
      + ' 填写 API Key 后可调用融合模型和最终生图模型。', 'success');
  } catch (error) {
    if (state.activePipelineStep) setPipelineStep(state.activePipelineStep, 'error');
    const failedTimings = completedTimings || timer.snapshot(state.activePipelineStep || '');
    if (!failedTimings.failedStage) failedTimings.failedStage = 'setup';
    try {
      await saveGenerationHistory({ status: 'failed', errorMessage: error.message, isDemo: true, timings: failedTimings });
    } catch (historyError) {
      console.warn('本地演示失败记录保存失败。', historyError);
    }
    log(error.message + '（本次耗时 ' + formatDuration(failedTimings.totalMs) + '）', 'error');
  } finally {
    setBusy(false);
  }
}

function renderResults() {
  els.resultCount.textContent = state.results.length + ' 张'; els.resultGallery.innerHTML = '';
  if (!state.results.length) { els.resultGallery.innerHTML = '<div class="empty-result"><div class="empty-orb">✦</div><strong>等待生成</strong><span>本地演示可验证点位合成、融合理解和最终出图流程。</span></div>'; return; }
  state.results.forEach((result, index) => {
    const card = document.createElement('article'); card.className = 'result-card';
    const displayUrl = result.localUrl || result.url;
    const imageShell = document.createElement('div'); imageShell.className = 'result-image-shell';
    const image = document.createElement('img'); image.src = displayUrl; image.alt = '生成结果 ' + (index + 1);
    const imageError = document.createElement('div'); imageError.className = 'result-image-error'; imageError.hidden = true;
    imageError.innerHTML = '<strong>结果图片未能加载</strong><span>外部临时链接可能已失效，请重新生成。</span>';
    const meta = document.createElement('div'); meta.className = 'result-meta';
    const label = document.createElement('span'); label.textContent = result.label;
    const link = document.createElement('a'); link.href = displayUrl; link.target = '_blank'; link.rel = 'noreferrer'; link.textContent = result.localUrl ? '打开本地副本' : '打开';
    image.addEventListener('error', () => {
      image.hidden = true;
      imageError.hidden = false;
      link.textContent = '重试打开';
    });
    imageShell.append(image, imageError);
    meta.append(label, link); card.append(imageShell, meta); els.resultGallery.appendChild(card);
  });
}

let historyDbPromise = null;
let batchPersistencePromise = Promise.resolve();
const historyRepairAttempts = new Set();
const historyInputRepairAttempts = new Set();

function openHistoryDatabase() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('当前浏览器不支持 IndexedDB。'));
  if (historyDbPromise) return historyDbPromise;
  historyDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(HISTORY_DB_NAME, HISTORY_DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      const store = database.objectStoreNames.contains(HISTORY_STORE_NAME)
        ? request.transaction.objectStore(HISTORY_STORE_NAME)
        : database.createObjectStore(HISTORY_STORE_NAME, { keyPath: 'id' });
      if (!store.indexNames.contains('createdAt')) store.createIndex('createdAt', 'createdAt');
      if (!database.objectStoreNames.contains(BATCH_PLAN_STORE_NAME)) {
        database.createObjectStore(BATCH_PLAN_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('本地记录数据库打开失败。'));
  });
  return historyDbPromise;
}

function getImageRequestUrl(url) {
  if (!url) return '';
  return /^https?:\/\//i.test(url)
    ? '/image-proxy?url=' + encodeURIComponent(url)
    : url;
}

async function fetchHistoryImageBlob(url) {
  if (!url) return null;
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      const response = await fetch(getImageRequestUrl(url), {
        signal: controller.signal,
        cache: attempt === 0 ? 'default' : 'reload'
      });
      if (!response.ok) throw new Error('图片读取失败（' + response.status + '）');
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith('image/')) throw new Error('返回内容不是有效图片。');
      return blob;
    } catch (error) {
      lastError = error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
  throw lastError || new Error('图片读取失败。');
}

function releaseGeneratedResultUrls(results = state.results) {
  results.forEach((result) => {
    if (result.localUrl?.startsWith('blob:')) URL.revokeObjectURL(result.localUrl);
  });
}

async function cacheGeneratedResults(results) {
  return Promise.all(results.map(async (result) => {
    try {
      const blob = await fetchHistoryImageBlob(result.url);
      if (!blob) throw new Error('图片内容为空。');
      return {
        ...result,
        remoteUrl: result.url,
        blob,
        localUrl: URL.createObjectURL(blob)
      };
    } catch (error) {
      console.warn('结果图片本地缓存失败，将保留原始链接。', error);
      return { ...result, remoteUrl: result.url, cacheError: error.message };
    }
  }));
}

function buildHistoryMetadata(status, errorMessage = '', isDemo = false, timings = null, batchContext = null) {
  const config = getConfig();
  const activeAgent = getActiveAgentConfig();
  const promptBatch = buildCurrentPromptBatch(activeAgent);
  const imageModelId = isDemo ? 'local-demo' : config.imageModel;
  const imageModelDefinition = state.imageModels.find((model) => model.id === imageModelId)
    || IMAGE_MODEL_ALLOWLIST.get(imageModelId);
  const styleLabel = state.agentMode === 'platform'
    ? state.selectedStyle + (state.selectedStyleVersion ? ' V' + state.selectedStyleVersion : '')
    : state.styleReferenceUrl
      ? '智能默认 · 风格参考图 ' + (state.styleReferenceName || '')
      : '智能默认';
  return {
    id: (crypto.randomUUID?.() || (Date.now() + '-' + Math.random().toString(16).slice(2))),
    createdAt: Date.now(),
    status,
    errorMessage,
    isDemo,
    task: getSceneModeDefinition().label,
    sceneMode: state.sceneMode,
    roomType: state.selectedRoomType || '未指定',
    styleLabel,
    styleReferenceName: state.agentMode === 'default' ? state.styleReferenceName : '',
    agentMode: state.agentMode,
    agentName: activeAgent.name,
    agentVersion: activeAgent.version || '',
    agentModel: activeAgent.modelId,
    promptBatchId: promptBatch.id,
    promptBatchLabel: promptBatch.label,
    imageModel: imageModelId,
    imageModelLabel: isDemo ? '本地演示' : (imageModelDefinition?.label || getModelLabel(imageModelDefinition || { id: imageModelId })),
    testBatchId: batchContext?.batchId || '',
    testTaskId: batchContext?.taskId || '',
    testCaseId: batchContext?.caseId || '',
    testRunIndex: batchContext?.runIndex || 0,
    testRating: batchContext?.rating || '',
    testBatchLabel: batchContext?.batchLabel || '',
    testInputMode: batchContext?.inputMode || '',
    size: getCompatibleImageSize(config.imageModel, els.sizeSelect.value),
    count: Number(els.countSelect.value),
    products: state.hotspots.map((hotspot, index) => ({
      position: index + 1,
      name: hotspot.productName || '',
      prompt: hotspot.prompt || '',
      customText: hotspot.productText || '',
      referenceScope: hotspot.productUrl ? getProductReferenceScope(hotspot) : '',
      x: Number(hotspot.x),
      y: Number(hotspot.y),
      region: getPointRegionLabel(hotspot)
    })),
    fusedPrompt: state.fusedPrompt,
    finalPrompt: state.finalPrompt || state.fusedPrompt || buildPrompt(),
    finalPromptMode: state.finalPromptMode,
    timings: timings ? { ...timings } : null
  };
}

function canvasToHistoryBlob(canvas, type = 'image/jpeg', quality = 0.86) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('历史图片快照转换失败。')),
      type,
      quality
    );
  });
}

async function buildHistoryImageSnapshot(url, maxDimension = 1200) {
  if (!url) return null;
  const image = await loadImageElement(url);
  const sourceWidth = image.naturalWidth || image.width || maxDimension;
  const sourceHeight = image.naturalHeight || image.height || maxDimension;
  const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#f5f4f0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvasToHistoryBlob(canvas);
}

async function safelyCaptureHistoryImage(capture, label) {
  try {
    return await capture();
  } catch (error) {
    console.warn(label + '未能写入本地生成记录。', error);
    return null;
  }
}

async function captureGenerationInputs() {
  const sourcePromise = safelyCaptureHistoryImage(async () => ({
    name: state.sourceName || '原始房间图',
    blob: await canvasToHistoryBlob(await buildSceneCanvas(false))
  }), '原始房间图');
  const annotatedPromise = safelyCaptureHistoryImage(async () => ({
    name: '点位标注图',
    blob: await canvasToHistoryBlob(await buildSceneCanvas(true))
  }), '点位标注图');
  const productsPromise = Promise.all(state.hotspots.map(async (hotspot, index) => {
    if (!hotspot.productUrl) return null;
    return safelyCaptureHistoryImage(async () => ({
      position: index + 1,
      name: hotspot.productName || '商品图 ' + (index + 1),
      blob: await buildHistoryImageSnapshot(hotspot.productUrl, 1024)
    }), '位置 ' + (index + 1) + ' 商品图');
  }));
  const styleReferencePromise = state.agentMode === 'default' && state.styleReferenceUrl
    ? safelyCaptureHistoryImage(async () => ({
        name: state.styleReferenceName || '风格参考图',
        blob: await buildHistoryImageSnapshot(state.styleReferenceUrl, 1200)
      }), '风格参考图')
    : Promise.resolve(null);
  const [source, annotated, products, styleReference] = await Promise.all([
    sourcePromise,
    annotatedPromise,
    productsPromise,
    styleReferencePromise
  ]);
  return {
    source,
    annotated,
    products: products.filter(Boolean),
    styleReference
  };
}

async function saveGenerationHistory({ status, errorMessage = '', results = [], isDemo = false, timings = null, batchContext = null, deferReload = false, capturedInputs = null }) {
  const record = buildHistoryMetadata(status, errorMessage, isDemo, timings, batchContext);
  const [inputs, storedResults] = await Promise.all([
    capturedInputs ? Promise.resolve(capturedInputs) : captureGenerationInputs(),
    Promise.all(results.map(async (result) => {
      let blob = result.blob || null;
      const remoteUrl = result.remoteUrl || result.url;
      if (!blob) {
        try {
          blob = await fetchHistoryImageBlob(remoteUrl);
        } catch (error) {
          console.warn('结果图未能写入本地数据库，将保留原始链接。', error);
        }
      }
      return { label: result.label, url: remoteUrl, blob };
    }))
  ]);
  record.inputs = inputs;
  record.inputSnapshotVersion = 2;
  record.results = storedResults;

  const database = await openHistoryDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
    transaction.objectStore(HISTORY_STORE_NAME).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('本地记录保存失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('本地记录保存被中断。'));
  });
  if (!deferReload) await loadGenerationHistory();
  return record;
}

async function repairHistoryResultBlobs(records) {
  const database = await openHistoryDatabase();
  for (const record of records.slice(0, 12)) {
    for (let index = 0; index < (record.results || []).length; index += 1) {
      const result = record.results[index];
      const repairKey = record.id + ':' + index;
      const hasBlob = result.blob instanceof Blob
        && result.blob.size > 0
        && result.blob.type.startsWith('image/');
      if (hasBlob || !/^https?:\/\//i.test(result.url || '') || historyRepairAttempts.has(repairKey)) continue;
      historyRepairAttempts.add(repairKey);
      try {
        const blob = await fetchHistoryImageBlob(result.url);
        record.results[index] = { ...result, blob };
        await new Promise((resolve, reject) => {
          const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
          transaction.objectStore(HISTORY_STORE_NAME).put(record);
          transaction.oncomplete = resolve;
          transaction.onerror = () => reject(transaction.error || new Error('历史结果图补存失败。'));
          transaction.onabort = () => reject(transaction.error || new Error('历史结果图补存被中断。'));
        });
        renderGenerationHistory();
      } catch (error) {
        console.warn('历史结果图仍可通过原始地址显示，但未能补存到本地数据库。', error);
      }
    }
  }
}

async function buildRepairedAnnotatedHistoryBlob(sourceBlob, products = []) {
  const sourceUrl = URL.createObjectURL(sourceBlob);
  try {
    const image = await loadImageElement(sourceUrl);
    const sourceWidth = image.naturalWidth || image.width || 1200;
    const sourceHeight = image.naturalHeight || image.height || 800;
    const scale = Math.min(1, 1200 / Math.max(sourceWidth, sourceHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const outerRadius = Math.max(14, Math.round(Math.min(canvas.width, canvas.height) * 0.03));
    const innerRadius = Math.max(10, outerRadius - 5);
    products.forEach((product, index) => {
      const x = Number(product.x) / 100 * canvas.width;
      const y = Number(product.y) / 100 * canvas.height;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      context.beginPath();
      context.arc(x, y, outerRadius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(255,255,255,.94)';
      context.fill();
      context.beginPath();
      context.arc(x, y, innerRadius, 0, Math.PI * 2);
      context.fillStyle = '#f26d21';
      context.fill();
      context.fillStyle = '#ffffff';
      context.font = '700 ' + Math.max(12, Math.round(innerRadius)) + 'px Arial, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(String(product.position || index + 1), x, y + 1);
    });
    return canvasToHistoryBlob(canvas);
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function repairBatchHistoryInputBlobs(records) {
  const candidates = records.filter((record) => (
    record.testCaseId
    && (
      record.inputSnapshotVersion !== 2
      || /^orig_\d{3}\./i.test(record.inputs?.source?.name || '')
      || !record.inputs?.source?.blob?.size
      || !record.inputs?.annotated?.blob?.size
    )
    && !historyInputRepairAttempts.has(record.id)
  ));
  if (!candidates.length) return;
  const database = await openHistoryDatabase();
  let repairedCount = 0;
  for (const record of candidates) {
    historyInputRepairAttempts.add(record.id);
    try {
      const response = await fetch('/api/batch-source?caseId=' + encodeURIComponent(record.testCaseId), {
        cache: 'no-store'
      });
      if (!response.ok) continue;
      const sourceBlob = await response.blob();
      if (!sourceBlob.size || !sourceBlob.type.startsWith('image/')) continue;
      const encodedName = response.headers.get('x-batch-source-name') || '';
      let sourceName = record.inputs?.source?.name || record.testCaseId + ' 原始房间图';
      if (encodedName) {
        try {
          sourceName = decodeURIComponent(encodedName);
        } catch {
          sourceName = encodedName;
        }
      }
      const annotatedBlob = await buildRepairedAnnotatedHistoryBlob(sourceBlob, record.products || []);
      record.inputs = {
        ...(record.inputs || {}),
        source: { name: sourceName, blob: sourceBlob },
        annotated: { name: '点位标注图', blob: annotatedBlob }
      };
      record.inputSnapshotVersion = 2;
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
        transaction.objectStore(HISTORY_STORE_NAME).put(record);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('历史输入图修复失败。'));
        transaction.onabort = () => reject(transaction.error || new Error('历史输入图修复被中断。'));
      });
      repairedCount += 1;
    } catch (error) {
      console.warn(record.testCaseId + ' 的历史输入图未能自动修复。', error);
    }
  }
  if (repairedCount) renderGenerationHistory();
}

async function loadGenerationHistory() {
  try {
    const database = await openHistoryDatabase();
    const historyData = await new Promise((resolve, reject) => {
      const records = [];
      let total = 0;
      const transaction = database.transaction(HISTORY_STORE_NAME, 'readonly');
      const store = transaction.objectStore(HISTORY_STORE_NAME);
      const countRequest = store.count();
      const cursorRequest = store.index('createdAt').openCursor(null, 'prev');
      countRequest.onsuccess = () => { total = countRequest.result; };
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor || records.length >= HISTORY_VISIBLE_LIMIT) return;
        records.push(cursor.value);
        cursor.continue();
      };
      transaction.oncomplete = () => resolve({ records, total });
      transaction.onerror = () => reject(transaction.error || new Error('本地记录读取失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('本地记录读取被中断。'));
    });
    state.history = historyData.records;
    state.historyCount = historyData.total;
    if (state.historyView === 'archived' && !state.historyDiskArchivesHydrated) {
      state.historyDiskArchivesHydrated = true;
      const importedCount = await restoreDiskHistoryArchives(state.history);
      if (importedCount) {
        await loadGenerationHistory();
        return;
      }
    }
    renderHistoryFilterOptions();
    renderGenerationHistory();
    void repairHistoryResultBlobs(state.history).catch((error) => {
      console.warn('历史结果图后台补存失败。', error);
    });
    void repairBatchHistoryInputBlobs(state.history).catch((error) => {
      console.warn('批量历史输入图后台修复失败。', error);
    });
  } catch (error) {
    console.warn(error);
    state.history = [];
    state.historyCount = 0;
    renderHistoryFilterOptions();
    renderGenerationHistory('本地记录不可用');
  }
}

function normalizeArchivedRecord(record, archive) {
  const normalizeMedia = (media) => {
    if (!media || typeof media !== 'object') return media;
    return media.url || !media.remoteUrl
      ? media
      : { ...media, url: media.remoteUrl };
  };
  return {
    ...record,
    archivedAt: record.archivedAt || archive.archivedAt || Date.now(),
    archiveLabel: record.archiveLabel || ('批量测试 · ' + (record.testBatchId || archive.batchId || '')),
    inputs: record.inputs ? {
      ...record.inputs,
      source: normalizeMedia(record.inputs.source),
      annotated: normalizeMedia(record.inputs.annotated),
      styleReference: normalizeMedia(record.inputs.styleReference),
      products: (record.inputs.products || []).map(normalizeMedia)
    } : record.inputs,
    results: (record.results || []).map(normalizeMedia)
  };
}

async function restoreDiskHistoryArchives(existingRecords) {
  try {
    const listResponse = await fetch('/api/batch-history-archives', { cache: 'no-store' });
    if (!listResponse.ok) return 0;
    const archives = await listResponse.json();
    if (!Array.isArray(archives) || !archives.length) return 0;
    const existingIds = new Set(existingRecords.map((record) => record.id));
    const missingRecords = [];
    for (const archiveInfo of archives) {
      const response = await fetch(
        '/api/batch-history-archive?batchId=' + encodeURIComponent(archiveInfo.batchId),
        { cache: 'no-store' }
      );
      if (!response.ok) continue;
      const archive = await response.json();
      (archive.records || []).forEach((record) => {
        if (!record.id || existingIds.has(record.id)) return;
        existingIds.add(record.id);
        missingRecords.push(normalizeArchivedRecord(record, archive));
      });
    }
    if (!missingRecords.length) return 0;
    const database = await openHistoryDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
      const store = transaction.objectStore(HISTORY_STORE_NAME);
      missingRecords.forEach((record) => store.put(record));
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('磁盘存档导入失败'));
      transaction.onabort = () => reject(transaction.error || new Error('磁盘存档导入被中断'));
    });
    return missingRecords.length;
  } catch (error) {
    console.warn('磁盘存档未能导入浏览器记录', error);
    return 0;
  }
}

function formatHistoryTime(timestamp) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date(timestamp));
}

function formatDuration(milliseconds) {
  if (milliseconds === null || milliseconds === undefined || milliseconds === '') return '';
  const value = Number(milliseconds);
  if (!Number.isFinite(value) || value < 0) return '';
  if (value < 1000) return Math.round(value) + ' ms';
  const totalSeconds = value / 1000;
  if (totalSeconds < 60) return totalSeconds.toFixed(totalSeconds < 10 ? 1 : 0) + ' 秒';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return minutes + ' 分 ' + seconds + ' 秒';
}

function formatTimingSummary(timings) {
  if (!timings || typeof timings !== 'object') return '';
  const parts = [
    ['总计', timings.totalMs],
    ['模型同步', timings.modelSyncMs],
    ['点位合成', timings.annotateMs],
    ['融合 Agent', timings.fusionMs],
    ['最终生图', timings.renderMs]
  ].map(([label, value]) => {
    const formatted = formatDuration(value);
    return formatted ? label + ' ' + formatted : '';
  }).filter(Boolean);
  if (timings.failedStage) {
    const stageLabels = {
      setup: '准备阶段',
      modelSync: '模型同步',
      annotate: '点位合成',
      fusion: '融合 Agent',
      render: '最终生图'
    };
    parts.push('失败阶段 ' + (stageLabels[timings.failedStage] || timings.failedStage));
  }
  return parts.join(' · ');
}

function formatHistoryFusionModel(record) {
  const agentName = record.agentName || '融合 Agent';
  const isDifyWorkflow = /Dify 工作流/i.test(record.agentModel || '') || /单Agent融合/.test(agentName);
  const version = record.agentVersion
    ? ' V' + record.agentVersion
    : (isDifyWorkflow ? '' : '（旧记录未记录 Agent 版本）');
  return '融合：' + agentName + version + ' · ' + (record.agentModel || '未记录基础模型');
}

function formatHistoryFinalModel(record) {
  if (record.isDemo || record.imageModel === 'local-demo' || record.imageModel === '本地演示') {
    return '最终：本地演示 · 不调用外部生图模型';
  }
  const definition = state.imageModels.find((model) => model.id === record.imageModel)
    || IMAGE_MODEL_ALLOWLIST.get(record.imageModel);
  const label = record.imageModelLabel || definition?.label || getModelLabel(definition || { id: record.imageModel });
  const modelDetail = record.imageModel && record.imageModel !== label
    ? (label || '未记录模型') + ' · ' + record.imageModel
    : (label || record.imageModel || '未记录模型');
  return '最终：' + modelDetail;
}

function hashPromptBatch(value) {
  let hash = 2166136261;
  const text = String(value || '');
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
}

function buildCurrentPromptBatch(activeAgent = getActiveAgentConfig()) {
  const fingerprint = hashPromptBatch([
    activeAgent.mode || state.agentMode,
    activeAgent.sceneMode || state.sceneMode,
    getRuntimeAgentSystemPrompt(activeAgent)
  ].join('\n'));
  const version = activeAgent.version ? ' V' + activeAgent.version : '';
  return {
    id: 'prompt:' + fingerprint,
    label: (activeAgent.name || '融合 Agent') + version + ' · P-' + fingerprint
  };
}

function getHistoryPromptBatch(record) {
  if (record.promptBatchId) {
    return {
      id: record.promptBatchId,
      label: record.promptBatchLabel || record.promptBatchId
    };
  }
  const agentName = record.agentName || '融合 Agent';
  const version = record.agentVersion ? ' V' + record.agentVersion : '';
  const legacyKey = hashPromptBatch([agentName, record.agentVersion || '', record.sceneMode || ''].join('\n'));
  return {
    id: 'legacy:' + legacyKey,
    label: '旧记录 · ' + agentName + version
  };
}

function getHistoryStyleLabel(record) {
  return record.styleLabel || '未记录风格';
}

function buildHistoryFilterOptions(getValue) {
  const options = new Map();
  getHistoryViewRecords().forEach((record) => {
    const value = getValue(record);
    if (!value?.id) return;
    const existing = options.get(value.id);
    options.set(value.id, {
      id: value.id,
      label: value.label,
      count: (existing?.count || 0) + 1
    });
  });
  return [...options.values()].sort((left, right) => left.label.localeCompare(right.label, 'zh-CN'));
}

function syncHistoryFilterSelect(select, options, allLabel, filterKey) {
  const selectedValue = state.historyFilters[filterKey];
  select.innerHTML = '';
  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = allLabel;
  select.appendChild(allOption);
  options.forEach((option) => {
    const element = document.createElement('option');
    element.value = option.id;
    element.textContent = option.label + '（' + option.count + '）';
    select.appendChild(element);
  });
  const available = options.some((option) => option.id === selectedValue);
  state.historyFilters[filterKey] = available ? selectedValue : '';
  select.value = state.historyFilters[filterKey];
}

function renderHistoryFilterOptions() {
  syncHistoryFilterSelect(
    els.historyRoomFilter,
    buildHistoryFilterOptions((record) => ({
      id: record.roomType || '未记录房间',
      label: record.roomType || '未记录房间'
    })),
    '全部房间',
    'roomType'
  );
  syncHistoryFilterSelect(
    els.historyStyleFilter,
    buildHistoryFilterOptions((record) => ({
      id: getHistoryStyleLabel(record),
      label: getHistoryStyleLabel(record)
    })),
    '全部风格',
    'styleLabel'
  );
  syncHistoryFilterSelect(
    els.historyPromptBatchFilter,
    buildHistoryFilterOptions(getHistoryPromptBatch),
    '全部提示词批次',
    'promptBatchId'
  );
}

function getHistoryViewRecords() {
  const archived = state.historyView === 'archived';
  return state.history.filter((record) => Boolean(record.archivedAt) === archived);
}

function getHistoryBatchRatingSummary(records) {
  const evaluatedRecords = records.filter((record) => (
    ['pass', 'usable', 'weak', 'fail'].includes(record.testRating)
  ));
  const passed = evaluatedRecords.filter((record) => (
    record.testRating === 'pass' || record.testRating === 'usable'
  )).length;
  return {
    evaluated: evaluatedRecords.length,
    passed,
    total: records.length,
    rate: evaluatedRecords.length ? Math.round(passed / evaluatedRecords.length * 100) : 0
  };
}

function getFilteredHistoryRecords() {
  return getHistoryViewRecords().filter((record) => {
    const roomMatches = !state.historyFilters.roomType
      || (record.roomType || '未记录房间') === state.historyFilters.roomType;
    const styleMatches = !state.historyFilters.styleLabel
      || getHistoryStyleLabel(record) === state.historyFilters.styleLabel;
    const batchMatches = !state.historyFilters.promptBatchId
      || getHistoryPromptBatch(record).id === state.historyFilters.promptBatchId;
    return roomMatches && styleMatches && batchMatches;
  });
}

function updateHistoryFilterState(filterKey, value) {
  state.historyFilters[filterKey] = value;
  renderGenerationHistory();
}

function getHistoryMediaUrl(media) {
  if (!media) return '';
  if (media.blob instanceof Blob && media.blob.size > 0 && media.blob.type.startsWith('image/')) {
    const objectUrl = URL.createObjectURL(media.blob);
    state.historyObjectUrls.push(objectUrl);
    return objectUrl;
  }
  // Cross-origin images can be displayed directly. The proxy is only needed
  // while reading image bytes for durable IndexedDB storage.
  return media.url || '';
}

function createHistoryReviewMedia(media, label, note = '', preferredUrl = '') {
  const figure = document.createElement('figure');
  figure.className = 'history-review-media';
  const imageUrl = preferredUrl || getHistoryMediaUrl(media);
  const caption = document.createElement('figcaption');
  const title = document.createElement('strong');
  title.textContent = label;
  const openHint = document.createElement('span');
  openHint.className = 'history-review-open-hint';
  openHint.textContent = imageUrl ? '打开 ↗' : '无图片';
  caption.append(title, openHint);
  figure.appendChild(caption);

  if (imageUrl) {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.className = 'history-review-image-link';
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = label;
    image.loading = 'lazy';
    link.appendChild(image);
    figure.appendChild(link);
  } else {
    const empty = document.createElement('div');
    empty.className = 'history-review-image-empty';
    empty.textContent = '图片未保存';
    figure.appendChild(empty);
  }
  if (note) {
    const description = document.createElement('span');
    description.className = 'history-review-note';
    description.textContent = note;
    figure.appendChild(description);
  }
  return figure;
}

function appendHistoryReviewSection(container, titleText, mediaItems, variant = '') {
  if (!mediaItems.length) return;
  const section = document.createElement('section');
  section.className = 'history-review-section' + (variant ? ' history-review-section-' + variant : '');
  const title = document.createElement('h3');
  title.textContent = titleText;
  const grid = document.createElement('div');
  grid.className = 'history-review-grid';
  mediaItems.forEach((item) => grid.appendChild(item));
  section.append(title, grid);
  container.appendChild(section);
}

function createHistoryBatchImagePanel(titleText, note, imageUrl, emptyText) {
  const panel = document.createElement('article');
  panel.className = 'batch-review-image-panel';
  const label = document.createElement('div');
  label.className = 'batch-review-image-label';
  const title = document.createElement('strong');
  title.textContent = titleText;
  const description = document.createElement('span');
  description.textContent = note;
  label.append(title, description);
  const shell = document.createElement('div');
  shell.className = 'batch-review-image-shell';
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = titleText;
    shell.appendChild(image);
  } else {
    const empty = document.createElement('span');
    empty.textContent = emptyText;
    shell.appendChild(empty);
  }
  panel.append(label, shell);
  return panel;
}

function sortHistoryBatchReviewRecords(records) {
  return [...records].sort((left, right) => {
    const leftCase = String(left.testCaseId || '').match(/(\d+)/);
    const rightCase = String(right.testCaseId || '').match(/(\d+)/);
    const leftNumber = leftCase ? Number(leftCase[1]) : Number.MAX_SAFE_INTEGER;
    const rightNumber = rightCase ? Number(rightCase[1]) : Number.MAX_SAFE_INTEGER;
    if (leftNumber !== rightNumber) return leftNumber - rightNumber;
    return Number(left.createdAt || 0) - Number(right.createdAt || 0);
  });
}

function createHistoryBatchReview(groupId, group) {
  const records = sortHistoryBatchReviewRecords(group.records);
  let selectedRecord = records.find((record) => record.id === state.historyBatchSelections[groupId]);
  if (!selectedRecord) {
    selectedRecord = records.find((record) => record.status === 'success') || records[0];
    state.historyBatchSelections[groupId] = selectedRecord.id;
  }
  const selectedIndex = records.findIndex((record) => record.id === selectedRecord.id);
  const mediaCache = new Map();
  const getMedia = (record) => {
    if (!mediaCache.has(record.id)) {
      mediaCache.set(record.id, {
        source: getHistoryMediaUrl(record.inputs?.source),
        annotated: getHistoryMediaUrl(record.inputs?.annotated),
        result: getHistoryMediaUrl(record.results?.[0])
      });
    }
    return mediaCache.get(record.id);
  };

  const workspace = document.createElement('div');
  workspace.className = 'batch-review-workspace history-batch-review-workspace';

  const sidebar = document.createElement('aside');
  sidebar.className = 'batch-review-sidebar';
  const list = document.createElement('div');
  list.className = 'batch-review-case-list';
  records.forEach((record) => {
    const media = getMedia(record);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'batch-review-case ' + (record.status === 'success' ? 'success' : 'failed')
      + (record.id === selectedRecord.id ? ' active' : '');
    button.dataset.historyBatchId = groupId;
    button.dataset.historyRecordId = record.id;
    const thumbnailUrl = media.result || media.source;
    if (thumbnailUrl) {
      const image = document.createElement('img');
      image.src = thumbnailUrl;
      image.alt = record.testCaseId || record.roomType;
      button.appendChild(image);
    }
    const copy = document.createElement('span');
    copy.className = 'batch-review-case-copy';
    const ratingLabel = {
      pass: '可用',
      usable: '基本可用',
      weak: '基本不可用',
      fail: '不可用'
    }[record.testRating] || '';
    copy.innerHTML = '<strong>' + escapeHtml(record.testCaseId || '批量任务')
      + ' · ' + escapeHtml(record.roomType || '未指定')
      + '</strong><span>' + escapeHtml(record.styleLabel || '未选风格')
      + '</span><small>' + escapeHtml(record.status === 'success' ? '完成' : '失败')
      + (ratingLabel ? ' · ' + escapeHtml(ratingLabel) : '') + '</small>';
    button.appendChild(copy);
    list.appendChild(button);
  });
  sidebar.appendChild(list);
  requestAnimationFrame(() => {
    const activeButton = list.querySelector('.batch-review-case.active');
    if (!activeButton) return;
    const top = activeButton.offsetTop;
    const bottom = top + activeButton.offsetHeight;
    const visibleTop = list.scrollTop;
    const visibleBottom = visibleTop + list.clientHeight;
    if (top < visibleTop) {
      list.scrollTo({ top: Math.max(0, top - 8), behavior: 'smooth' });
    } else if (bottom > visibleBottom) {
      list.scrollTo({
        top: Math.max(0, bottom - list.clientHeight + 8),
        behavior: 'smooth'
      });
    }
  });

  const stage = document.createElement('section');
  stage.className = 'batch-review-stage';
  const stageHeader = document.createElement('header');
  stageHeader.className = 'batch-review-stage-header';
  const heading = document.createElement('div');
  const headingTitle = document.createElement('strong');
  headingTitle.textContent = (selectedRecord.testCaseId || '批量任务')
    + ' · ' + (selectedRecord.roomType || '空间类型未指定')
    + ' · ' + (selectedRecord.styleLabel || '未选风格');
  const position = document.createElement('span');
  position.textContent = (selectedIndex + 1) + ' / ' + records.length;
  heading.append(headingTitle, position);
  const navigation = document.createElement('div');
  navigation.className = 'batch-review-navigation';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.className = 'subtle-button';
  previous.textContent = '←';
  previous.title = '上一条';
  previous.dataset.historyBatchMove = '-1';
  previous.dataset.historyBatchId = groupId;
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'subtle-button';
  next.textContent = '→';
  next.title = '下一条';
  next.dataset.historyBatchMove = '1';
  next.dataset.historyBatchId = groupId;
  previous.disabled = records.length < 2;
  next.disabled = records.length < 2;
  navigation.append(previous, next);
  stageHeader.append(heading, navigation);
  const compare = document.createElement('div');
  compare.className = 'batch-review-compare';
  const selectedMedia = getMedia(selectedRecord);
  compare.append(
    createHistoryBatchImagePanel('原始房间', '结构与镜头依据', selectedMedia.source, '原图未保存'),
    createHistoryBatchImagePanel(
      '最终结果',
      selectedRecord.status === 'success' ? '生成完成' : '生成失败',
      selectedMedia.result,
      selectedRecord.errorMessage || '结果未保存'
    )
  );
  stage.append(stageHeader, compare);

  const inspector = document.createElement('aside');
  inspector.className = 'batch-review-inspector';
  const metaSection = document.createElement('section');
  const metaTitle = document.createElement('h3');
  metaTitle.textContent = '案例信息';
  const meta = document.createElement('div');
  meta.className = 'batch-review-meta';
  [
    ['空间状态', getSceneModeDefinition(selectedRecord.sceneMode).shortLabel],
    ['空间类型', selectedRecord.roomType || '未指定'],
    ['风格', selectedRecord.styleLabel || '未选风格'],
    ['融合链路', formatHistoryFusionModel(selectedRecord).replace(/^融合：/, '')],
    ['最终模型', formatHistoryFinalModel(selectedRecord).replace(/^最终：/, '')],
    ['本次耗时', formatDuration(selectedRecord.timings?.totalMs || 0)]
  ].forEach(([label, value]) => {
    const row = document.createElement('div');
    const name = document.createElement('span');
    name.textContent = label;
    const content = document.createElement('strong');
    content.textContent = value;
    row.append(name, content);
    meta.appendChild(row);
  });
  metaSection.append(metaTitle, meta);

  const rating = document.createElement('label');
  rating.className = 'batch-review-rating';
  const ratingLabel = document.createElement('span');
  ratingLabel.textContent = '人工评价';
  const ratingSelect = document.createElement('select');
  ratingSelect.dataset.historyRatingRecordId = selectedRecord.id;
  [
    ['', '未评价'],
    ['pass', '可用'],
    ['usable', '基本可用'],
    ['weak', '基本不可用'],
    ['fail', '不可用']
  ].forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    option.selected = selectedRecord.testRating === value;
    ratingSelect.appendChild(option);
  });
  rating.append(ratingLabel, ratingSelect);

  const referenceSection = document.createElement('section');
  const referenceTitle = document.createElement('h3');
  referenceTitle.textContent = '点位与参考输入';
  const references = document.createElement('div');
  references.className = 'batch-review-references history-batch-references';
  const productInputs = selectedRecord.inputs?.products || [];
  const productInputByPosition = new Map(
    productInputs.map((product) => [Number(product.position), product])
  );
  const referenceItems = [
    selectedMedia.annotated ? { label: '点位标注图', url: selectedMedia.annotated } : null,
    ...productInputs.map((product) => ({
      label: '位置 ' + product.position + ' · ' + (product.name || '商品图'),
      url: getHistoryMediaUrl(product)
    })),
    ...(selectedRecord.products || [])
      .filter((product) => (
        product.customText
        && (selectedRecord.testInputMode === 'text' || !productInputByPosition.get(Number(product.position)))
      ))
      .map((product) => ({
        label: '位置 ' + product.position + ' · 文字描述',
        text: product.customText
      }))
  ].filter(Boolean);
  if (referenceItems.length) {
    referenceItems.forEach((item) => {
      if (!item.url && item.text) {
        const textCard = document.createElement('div');
        textCard.className = 'history-batch-reference history-batch-text-reference';
        const label = document.createElement('strong');
        label.textContent = item.label;
        const text = document.createElement('span');
        text.textContent = item.text;
        textCard.append(label, text);
        references.appendChild(textCard);
        return;
      }
      if (!item.url) return;
      const link = document.createElement('a');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.className = 'history-batch-reference';
      const image = document.createElement('img');
      image.src = item.url;
      image.alt = item.label;
      const label = document.createElement('span');
      label.textContent = item.label;
      link.append(image, label);
      references.appendChild(link);
    });
  } else {
    references.textContent = '无商品参考图';
  }
  referenceSection.append(referenceTitle, references);

  const promptDetails = document.createElement('details');
  promptDetails.className = 'batch-review-details';
  const promptSummary = document.createElement('summary');
  promptSummary.textContent = '最终发送提示词';
  const prompt = document.createElement('pre');
  prompt.textContent = selectedRecord.finalPrompt || selectedRecord.fusedPrompt || '未记录提示词';
  promptDetails.append(promptSummary, prompt);

  const snapshotDetails = document.createElement('details');
  snapshotDetails.className = 'batch-review-details';
  const snapshotSummary = document.createElement('summary');
  snapshotSummary.textContent = '任务快照';
  const snapshot = document.createElement('pre');
  snapshot.textContent = JSON.stringify({
    batchId: selectedRecord.testBatchId,
    taskId: selectedRecord.testTaskId,
    caseId: selectedRecord.testCaseId,
    runIndex: selectedRecord.testRunIndex,
    roomType: selectedRecord.roomType,
    style: selectedRecord.styleLabel,
    imageModel: selectedRecord.imageModel,
    size: selectedRecord.size,
    status: selectedRecord.status,
    products: selectedRecord.products || []
  }, null, 2);
  snapshotDetails.append(snapshotSummary, snapshot);
  inspector.append(metaSection, rating, referenceSection, promptDetails, snapshotDetails);

  workspace.append(sidebar, stage, inspector);
  return workspace;
}

function renderHistoryPreservingPageScroll() {
  const pageScrollTop = window.scrollY;
  const pageScrollLeft = window.scrollX;
  renderGenerationHistory();
  requestAnimationFrame(() => {
    window.scrollTo({ top: pageScrollTop, left: pageScrollLeft, behavior: 'auto' });
  });
}

function moveHistoryBatchSelection(groupId, offset) {
  const records = sortHistoryBatchReviewRecords(
    getFilteredHistoryRecords().filter((record) => record.testBatchId === groupId)
  );
  if (!records.length) return;
  const currentId = state.historyBatchSelections[groupId];
  const currentIndex = Math.max(0, records.findIndex((record) => record.id === currentId));
  const nextIndex = (currentIndex + offset + records.length) % records.length;
  state.historyBatchSelections[groupId] = records[nextIndex].id;
  renderHistoryPreservingPageScroll();
}

function buildHistoryArchiveManifest(batchId, records) {
  const serializeMedia = (media) => media ? {
    name: media.name || '',
    remoteUrl: media.remoteUrl || (!String(media.url || '').startsWith('blob:') ? media.url || '' : ''),
    hasLocalBlob: Boolean(media.blob?.size)
  } : null;
  return {
    schemaVersion: 1,
    batchId,
    archivedAt: Date.now(),
    records: records.map((record) => ({
      ...record,
      inputs: record.inputs ? {
        source: serializeMedia(record.inputs.source),
        annotated: serializeMedia(record.inputs.annotated),
        products: (record.inputs.products || []).map((product) => ({
          ...product,
          ...serializeMedia(product),
          blob: undefined,
          url: undefined
        })),
        styleReference: serializeMedia(record.inputs.styleReference)
      } : null,
      results: (record.results || []).map((result) => ({
        ...result,
        ...serializeMedia(result),
        blob: undefined,
        localUrl: undefined,
        url: undefined
      }))
    }))
  };
}

async function archiveHistoryBatch(batchId) {
  const records = state.history.filter((record) => record.testBatchId === batchId);
  if (!records.length) return;
  const archivedAt = Date.now();
  try {
    const database = await openHistoryDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
      const store = transaction.objectStore(HISTORY_STORE_NAME);
      records.forEach((record) => {
        record.archivedAt = archivedAt;
        record.archiveLabel = '批量测试 · ' + batchId;
        store.put(record);
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('批次存档保存失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('批次存档被中断。'));
    });
    const response = await fetch('/api/batch-history-archive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildHistoryArchiveManifest(batchId, records))
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || '批次磁盘存档失败。');
    renderGenerationHistory();
    log('批次 ' + batchId + ' 已存档：' + result.file, 'success');
  } catch (error) {
    log('批次 ' + batchId + ' 存档失败：' + error.message, 'error');
  }
}

async function deleteHistoryBatch(batchId) {
  const records = state.history.filter((record) => record.testBatchId === batchId);
  if (!records.length) return;
  const confirmed = window.confirm(
    '确定删除存档项目 ' + batchId + ' 吗？\n\n该批次的全部案例、评价和本地存档文件都会被删除，无法恢复。'
  );
  if (!confirmed) return;

  try {
    let serverArchiveMissing = false;
    const response = await fetch('/api/batch-history-archive?batchId=' + encodeURIComponent(batchId), {
      method: 'DELETE',
      cache: 'no-store'
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      // Older local server processes do not expose the delete route yet; the
      // browser archive is still authoritative for what the user sees.
      if (response.status === 404) serverArchiveMissing = true;
      else throw new Error(result.message || '服务器存档文件删除失败');
    }

    const database = await openHistoryDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
      const store = transaction.objectStore(HISTORY_STORE_NAME);
      records.forEach((record) => store.delete(record.id));
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('本地批次记录删除失败'));
      transaction.onabort = () => reject(transaction.error || new Error('本地批次记录删除被中断'));
    });
    delete state.historyBatchSelections[batchId];
    state.historyExpandedBatchIds.delete(batchId);
    await loadGenerationHistory();
    log(
      '存档项目 ' + batchId + ' 已删除。'
        + (serverArchiveMissing ? '当前服务未重载，磁盘存档文件将在服务重启后由删除接口清理。' : ''),
      'success'
    );
  } catch (error) {
    log('存档项目 ' + batchId + ' 删除失败：' + error.message, 'error');
  }
}

async function mergeHistoryBatches(targetBatchId, sourceBatchId) {
  if (!targetBatchId || !sourceBatchId || targetBatchId === sourceBatchId) {
    throw new Error('请选择两个不同的批次。');
  }
  const database = await openHistoryDatabase();
  const records = await new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readonly');
    const request = transaction.objectStore(HISTORY_STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('生成记录读取失败。'));
  });
  const targetRecords = records.filter((record) => record.testBatchId === targetBatchId);
  const sourceRecords = records.filter((record) => record.testBatchId === sourceBatchId);
  if (!targetRecords.length) throw new Error('目标批次不存在：' + targetBatchId);
  if (!sourceRecords.length) throw new Error('来源批次不存在：' + sourceBatchId);

  const targetLabel = targetRecords.find((record) => record.testBatchLabel)?.testBatchLabel || '';
  const sourceLabel = sourceRecords.find((record) => record.testBatchLabel)?.testBatchLabel || '';
  if (targetLabel && sourceLabel && targetLabel !== sourceLabel) {
    throw new Error('两个批次的测试条件不同，不能直接合并。');
  }

  await new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(HISTORY_STORE_NAME);
    sourceRecords.forEach((record) => {
      store.put({
        ...record,
        testBatchId: targetBatchId,
        testBatchLabel: targetLabel || sourceLabel,
        archivedAt: 0,
        archiveLabel: ''
      });
    });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('批次合并保存失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('批次合并被中断。'));
  });

  if (!state.historyBatchSelections[targetBatchId] && state.historyBatchSelections[sourceBatchId]) {
    state.historyBatchSelections[targetBatchId] = state.historyBatchSelections[sourceBatchId];
  }
  delete state.historyBatchSelections[sourceBatchId];
  state.historyExpandedBatchIds.delete(sourceBatchId);
  state.historyExpandedBatchIds.add(targetBatchId);
  await loadGenerationHistory();
  await archiveHistoryBatch(targetBatchId);

  const mergedCaseIds = new Set(
    [...targetRecords, ...sourceRecords]
      .map((record) => record.testCaseId || record.testTaskId || record.id)
      .filter(Boolean)
  );
  return {
    targetBatchId,
    sourceBatchId,
    movedCount: sourceRecords.length,
    uniqueCaseCount: mergedCaseIds.size
  };
}

async function replaceHistoryBatchCases(targetBatchId, sourceBatchByCase) {
  const database = await openHistoryDatabase();
  const records = await new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readonly');
    const request = transaction.objectStore(HISTORY_STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('生成记录读取失败。'));
  });
  const replacements = [];
  Object.entries(sourceBatchByCase || {}).forEach(([caseId, sourceBatchId]) => {
    const sourceRecord = records
      .filter((record) => (
        record.testBatchId === sourceBatchId
        && record.testCaseId === caseId
        && record.status === 'success'
      ))
      .sort((left, right) => right.createdAt - left.createdAt)[0];
    if (!sourceRecord) throw new Error(caseId + ' 没有找到可用的正确记录。');
    const existing = records.some((record) => (
      record.testBatchId === targetBatchId
      && record.replacedFromRecordId === sourceRecord.id
    ));
    if (existing) return;
    replacements.push({
      ...sourceRecord,
      id: crypto.randomUUID?.() || (Date.now() + '-' + Math.random().toString(16).slice(2)),
      createdAt: Date.now() + replacements.length,
      testBatchId: targetBatchId,
      testTaskId: targetBatchId + '-replacement-' + caseId,
      replacedFromBatchId: sourceBatchId,
      replacedFromRecordId: sourceRecord.id,
      archiveLabel: '',
      archivedAt: 0
    });
  });
  if (replacements.length) {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
      const store = transaction.objectStore(HISTORY_STORE_NAME);
      replacements.forEach((record) => store.put(record));
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('更正记录写入失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('更正记录写入被中断。'));
    });
  }
  await loadGenerationHistory();
  state.historyExpandedBatchIds.add(targetBatchId);
  renderGenerationHistory();
  return {
    targetBatchId,
    replacedCases: Object.keys(sourceBatchByCase || {}),
    inserted: replacements.length
  };
}

function getHistoryBatchCorrectionMap(targetBatchId) {
  const targetByCase = new Map();
  state.history
    .filter((record) => record.testBatchId === targetBatchId && record.testCaseId)
    .forEach((record) => {
      const current = targetByCase.get(record.testCaseId);
      if (!current || record.createdAt > current.createdAt) targetByCase.set(record.testCaseId, record);
    });
  const corrections = new Map();
  state.history.forEach((record) => {
    if (
      !record.testCaseId
      || record.testBatchId === targetBatchId
      || record.status !== 'success'
    ) return;
    const targetRecord = targetByCase.get(record.testCaseId);
    if (!targetRecord || record.createdAt <= targetRecord.createdAt) return;
    const current = corrections.get(record.testCaseId);
    if (!current || record.createdAt > current.createdAt) corrections.set(record.testCaseId, record);
  });
  return Object.fromEntries(
    [...corrections.entries()].map(([caseId, record]) => [caseId, record.testBatchId])
  );
}

function renderGenerationHistory(emptyText = '暂无记录') {
  state.historyObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  state.historyObjectUrls = [];
  const archivedView = state.historyView === 'archived';
  if (els.historyPageTitle) {
    els.historyPageTitle.textContent = archivedView ? '存档项目' : '生成记录';
  }
  if (els.historyPageDescription) {
    els.historyPageDescription.textContent = archivedView
      ? '已存档的批量测试项目集中展示，保留原图、点位、商品图、结果与提示词，方便后续复盘。'
      : '记录保存在当前浏览器本地，包含原始房间图、点位图、商品图、风格依据、生成结果、模型版本与最终发送提示词，可直接进行忠实度核对。';
  }
  const filteredRecords = getFilteredHistoryRecords();
  const hasActiveFilters = Object.values(state.historyFilters).some(Boolean);
  els.historyCount.textContent = hasActiveFilters
    ? filteredRecords.length + ' / ' + getHistoryViewRecords().length + ' 条'
    : getHistoryViewRecords().length + ' 条';
  els.clearHistoryFilters.disabled = !hasActiveFilters;
  els.historyList.innerHTML = '';
  if (!state.history.length) {
    els.historyList.innerHTML = '<div class="history-empty">' + escapeHtml(emptyText) + '</div>';
    return;
  }
  if (!filteredRecords.length) {
    els.historyList.innerHTML = '<div class="history-empty">没有符合当前筛选条件的记录</div>';
    return;
  }

  const batchGroups = new Map();
  filteredRecords.forEach((record) => {
    if (!record.testBatchId) return;
    const group = batchGroups.get(record.testBatchId) || {
      records: [],
      rooms: new Set(),
      styles: new Set(),
      labels: new Set()
    };
    group.records.push(record);
    if (record.roomType) group.rooms.add(record.roomType);
    if (record.styleLabel) group.styles.add(record.styleLabel);
    if (record.testBatchLabel) group.labels.add(record.testBatchLabel);
    batchGroups.set(record.testBatchId, group);
  });
  batchGroups.forEach((group) => {
    const latestByCase = new Map();
    group.records.forEach((record) => {
      const key = record.testCaseId || record.testTaskId || record.id;
      const current = latestByCase.get(key);
      if (!current || Number(record.createdAt) > Number(current.createdAt)) {
        latestByCase.set(key, record);
      }
    });
    group.attemptCount = group.records.length;
    group.latestRecords = [...latestByCase.values()].sort((left, right) => right.createdAt - left.createdAt);
    group.success = group.latestRecords.filter((record) => record.status === 'success').length;
    group.failed = group.latestRecords.length - group.success;
    group.ratingSummary = getHistoryBatchRatingSummary(group.latestRecords);
  });
  const orderedBatchGroups = [...batchGroups.entries()].sort((left, right) => {
    const leftTime = Number(left[1].latestRecords[0]?.createdAt || 0);
    const rightTime = Number(right[1].latestRecords[0]?.createdAt || 0);
    return rightTime - leftTime;
  });
  const mergeTargetBySource = new Map();
  orderedBatchGroups.forEach(([sourceBatchId, sourceGroup], sourceIndex) => {
    const sourceLabel = [...sourceGroup.labels][0] || '';
    if (!sourceLabel) return;
    const target = orderedBatchGroups
      .slice(sourceIndex + 1)
      .find(([, targetGroup]) => ([...targetGroup.labels][0] || '') === sourceLabel);
    if (target) mergeTargetBySource.set(sourceBatchId, target[0]);
  });
  const batchGroupContainers = new Map();

  filteredRecords.forEach((record, recordIndex) => {
    if (record.testBatchId) {
      let groupBody = batchGroupContainers.get(record.testBatchId);
      if (!groupBody) {
        const group = batchGroups.get(record.testBatchId);
        const details = document.createElement('details');
        details.className = 'history-batch-group';
        details.dataset.historyBatchId = record.testBatchId;
        if (!state.historyExpansionInitialized) {
          details.open = batchGroupContainers.size === 0;
          if (details.open) state.historyExpandedBatchIds.add(record.testBatchId);
        } else {
          details.open = state.historyExpandedBatchIds.has(record.testBatchId);
        }
        const summary = document.createElement('summary');
        const heading = document.createElement('div');
        heading.className = 'history-batch-group-heading';
        const title = document.createElement('strong');
        const batchLabel = [...group.labels][0] || '';
        title.textContent = '批量测试 · ' + record.testBatchId + (batchLabel ? ' · ' + batchLabel : '');
        const meta = document.createElement('span');
        const roomSummary = [...group.rooms].slice(0, 4).join('、');
        const ratingSummary = group.ratingSummary;
        const ratingText = ratingSummary.evaluated
          ? ' · 人工通过 ' + ratingSummary.passed + '/' + ratingSummary.evaluated
            + '（' + ratingSummary.rate + '%）'
            + (ratingSummary.evaluated < ratingSummary.total
              ? ' · 已评 ' + ratingSummary.evaluated + '/' + ratingSummary.total
              : '')
          : ' · 人工评价待填写';
        meta.textContent = formatHistoryTime(group.latestRecords[0]?.createdAt || group.records[0].createdAt)
          + ' · ' + group.latestRecords.length + ' 用例'
          + (group.attemptCount > group.latestRecords.length ? ' · ' + group.attemptCount + ' 次执行' : '')
          + ' · 完成 ' + group.success
          + ' · 失败 ' + group.failed
          + ratingText
          + (roomSummary ? ' · ' + roomSummary : '');
        heading.append(title, meta);
        const badge = document.createElement('span');
        badge.className = 'history-batch-group-badge' + (group.failed ? ' has-failure' : '');
        badge.textContent = group.failed ? group.failed + ' 项失败' : '全部完成';
        const correctionMap = getHistoryBatchCorrectionMap(record.testBatchId);
        const correctionCount = Object.keys(correctionMap).length;
        const correctionButton = document.createElement('button');
        correctionButton.type = 'button';
        correctionButton.className = 'history-batch-archive-button';
        correctionButton.dataset.historyBatchCorrections = record.testBatchId;
        correctionButton.textContent = '应用 ' + correctionCount + ' 项更正';
        correctionButton.hidden = !correctionCount;
        const mergeButton = document.createElement('button');
        const mergeTargetBatchId = mergeTargetBySource.get(record.testBatchId);
        mergeButton.type = 'button';
        mergeButton.className = 'history-batch-archive-button';
        mergeButton.dataset.historyBatchMergeSource = record.testBatchId;
        mergeButton.dataset.historyBatchMergeTarget = mergeTargetBatchId || '';
        mergeButton.textContent = mergeTargetBatchId ? '合并到 ' + mergeTargetBatchId : '合并批次';
        mergeButton.hidden = !mergeTargetBatchId;
        const archiveButton = document.createElement('button');
        const archived = group.records.every((item) => item.archivedAt);
        archiveButton.type = 'button';
        archiveButton.className = 'history-batch-archive-button';
        archiveButton.dataset.historyBatchArchive = record.testBatchId;
        archiveButton.textContent = archived ? '已存档' : '存档';
        archiveButton.disabled = archived;
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'history-batch-archive-button danger';
        deleteButton.dataset.historyBatchDelete = record.testBatchId;
        deleteButton.textContent = '删除';
        deleteButton.hidden = !archivedView || !archived;
        summary.append(heading, badge, correctionButton, mergeButton, archiveButton, deleteButton);
        groupBody = document.createElement('div');
        groupBody.className = 'history-batch-group-records';
        groupBody.appendChild(createHistoryBatchReview(record.testBatchId, {
          ...group,
          records: group.latestRecords
        }));
        details.append(summary, groupBody);
        els.historyList.appendChild(details);
        batchGroupContainers.set(record.testBatchId, groupBody);
      }
      return;
    }
    const card = document.createElement('article');
    card.className = 'history-card';
    const main = document.createElement('div');
    main.className = 'history-card-main';
    const firstResult = record.results?.[0];
    const imageUrl = getHistoryMediaUrl(firstResult);

    if (imageUrl) {
      const image = document.createElement('img');
      image.className = 'history-thumbnail';
      image.src = imageUrl;
      image.alt = record.roomType + '生成记录';
      main.appendChild(image);
    } else {
      const empty = document.createElement('div');
      empty.className = 'history-thumbnail-empty';
      empty.textContent = '!';
      main.appendChild(empty);
    }

    const body = document.createElement('div');
    body.className = 'history-card-body';
    const title = document.createElement('div');
    title.className = 'history-card-title';
    const titleText = document.createElement('strong');
    titleText.textContent = record.roomType + ' · ' + (record.styleLabel || '未选风格');
    const status = document.createElement('span');
    status.className = 'history-status' + (record.status === 'success' ? '' : ' failed');
    status.textContent = record.status === 'success' ? '完成' : '失败';
    title.append(titleText, status);

    const time = document.createElement('span');
    time.className = 'history-card-time';
    time.textContent = formatHistoryTime(record.createdAt);
    const fusionModelMeta = document.createElement('span');
    fusionModelMeta.className = 'history-card-meta history-card-model';
    fusionModelMeta.textContent = formatHistoryFusionModel(record);
    const promptBatchMeta = document.createElement('span');
    promptBatchMeta.className = 'history-card-meta history-card-batch';
    promptBatchMeta.textContent = '提示词批次：' + getHistoryPromptBatch(record).label;
    const finalModelMeta = document.createElement('span');
    finalModelMeta.className = 'history-card-meta history-card-model';
    finalModelMeta.textContent = formatHistoryFinalModel(record) + ' · 输出 ' + (record.size || '未记录');
    const products = document.createElement('span');
    products.className = 'history-card-meta';
    products.textContent = (record.products || []).map((product) => product.name).filter(Boolean).join('、') || '无商品图';
    const inputSummary = document.createElement('span');
    inputSummary.className = 'history-card-meta history-input-summary';
    const savedProductCount = record.inputs?.products?.length || 0;
    inputSummary.textContent = record.inputs
      ? '已存输入：原图' + (record.inputs.annotated ? ' · 点位图' : '') + ' · ' + savedProductCount + ' 张商品图'
        + (record.inputs.styleReference ? ' · 风格参考图' : '')
      : '旧记录未保存原图和商品图';
    body.append(title, time, fusionModelMeta, promptBatchMeta, finalModelMeta, products, inputSummary);
    const timingText = formatTimingSummary(record.timings);
    if (timingText) {
      const timing = document.createElement('span');
      timing.className = 'history-card-meta history-card-timing';
      timing.textContent = timingText;
      body.appendChild(timing);
    }

    if (imageUrl) {
      const actions = document.createElement('div');
      actions.className = 'history-card-actions';
      const openLink = document.createElement('a');
      openLink.href = imageUrl;
      openLink.target = '_blank';
      openLink.rel = 'noreferrer';
      openLink.textContent = '打开';
      const downloadLink = document.createElement('a');
      downloadLink.href = imageUrl;
      downloadLink.download = 'generation-' + record.createdAt + '.png';
      downloadLink.textContent = '下载';
      actions.append(openLink, downloadLink);
      body.appendChild(actions);
    }

    main.appendChild(body);
    const reviewDetails = document.createElement('details');
    reviewDetails.className = 'history-details history-review-details';
    reviewDetails.open = recordIndex === 0;
    const reviewSummary = document.createElement('summary');
    reviewSummary.textContent = '忠实度核对：查看原图、点位、商品与结果';
    const review = document.createElement('div');
    review.className = 'history-review';
    const reviewHint = document.createElement('p');
    reviewHint.className = 'history-review-hint';
    reviewHint.textContent = '从左到右核对原图、点位、商品与最终结果；点击任意缩略图可查看大图。';
    review.appendChild(reviewHint);

    const reviewItems = [];
    if (record.inputs) {
      if (record.inputs.source) {
        reviewItems.push(createHistoryReviewMedia(record.inputs.source, '原始房间图', '核对结构、镜头与硬装'));
      }
      if (record.inputs.annotated) {
        reviewItems.push(createHistoryReviewMedia(record.inputs.annotated, '点位标注图', '核对编号表面与位置'));
      }
      if (record.inputs.styleReference) {
        reviewItems.push(createHistoryReviewMedia(
          record.inputs.styleReference,
          '风格参考图',
          '替代 Style DNA'
        ));
      }

      (record.inputs.products || []).forEach((productImage) => {
        const product = (record.products || []).find((item) => item.position === productImage.position) || {};
        const placement = Number.isFinite(Number(product.x)) && Number.isFinite(Number(product.y))
          ? '点位 ' + Number(product.x).toFixed(1) + '%, ' + Number(product.y).toFixed(1) + '%'
            + (product.region ? ' · ' + product.region : '')
          : '';
        const scopeLabel = product.referenceScope === 'coordinated_set_expected'
          ? '完整组合 · 成员与布局锁定'
          : '单品/组合自动识别';
        const requirement = product.customText || '按参考图完整还原单品或组合及其相对布局';
        const note = [placement, scopeLabel, '要求：' + requirement].filter(Boolean).join('；');
        reviewItems.push(createHistoryReviewMedia(
          productImage,
          '商品 ' + productImage.position + ' · ' + (productImage.name || '未命名'),
          note
        ));
      });
    } else {
      const legacyNotice = document.createElement('div');
      legacyNotice.className = 'history-review-legacy';
      legacyNotice.textContent = '这是一条旧记录，当时只保存了结果和文字信息，无法补回原图与商品图。新生成的记录会自动保存完整输入。';
      review.appendChild(legacyNotice);
    }

    (record.results || []).forEach((result, resultIndex) => {
      reviewItems.push(createHistoryReviewMedia(
        result,
        '最终结果 ' + (resultIndex + 1),
        result.label || '',
        resultIndex === 0 ? imageUrl : ''
      ));
    });
    appendHistoryReviewSection(review, '输入与输出缩略图', reviewItems, 'strip');
    reviewDetails.append(reviewSummary, review);

    const promptDetails = document.createElement('details');
    promptDetails.className = 'history-details history-prompt-details';
    const summary = document.createElement('summary');
    summary.textContent = record.status === 'success' ? '查看最终发送提示词' : '查看失败时提示词';
    const prompt = document.createElement('pre');
    const executionSummary = [
      formatHistoryFusionModel(record),
      formatHistoryFinalModel(record),
      '输出尺寸：' + (record.size || '未记录')
    ].join('\n');
    prompt.textContent = record.errorMessage
      ? executionSummary + '\n\n错误：' + record.errorMessage + '\n\n' + (record.finalPrompt || '')
      : executionSummary + '\n\n' + (record.finalPrompt || '未记录提示词');
    promptDetails.append(summary, prompt);
    card.append(main, reviewDetails, promptDetails);
    els.historyList.appendChild(card);
  });
  state.historyExpansionInitialized = true;
}

function getBatchStatusLabel(status) {
  return {
    pending: '等待',
    running: '执行中',
    success: '完成',
    failed: '失败',
    stopped: '已停止'
  }[status] || '等待';
}

function formatBatchDuration(milliseconds) {
  if (!milliseconds) return '0 秒';
  const seconds = Math.round(milliseconds / 1000);
  if (seconds < 60) return seconds + ' 秒';
  return Math.floor(seconds / 60) + ' 分 ' + String(seconds % 60).padStart(2, '0') + ' 秒';
}

function createBatchId() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return 'B' + date.getFullYear()
    + pad(date.getMonth() + 1)
    + pad(date.getDate())
    + '-'
    + pad(date.getHours())
    + pad(date.getMinutes())
    + pad(date.getSeconds());
}

function getBatchCaseInputMode(hotspots = state.hotspots) {
  const hasImage = hotspots.some((hotspot) => hotspot.productUrl);
  const hasText = hotspots.some((hotspot) => hotspot.productText?.trim() || (!hotspot.productUrl && hotspot.prompt?.trim()));
  if (hasImage && hasText) return 'image_text';
  if (hasImage) return 'image';
  return 'text';
}

const PRESERVED_SCREENING_CASES = [
  ['rough_shell', 1, '沙发'],
  ['rough_shell', 2, '灶台/冰箱'],
  ['rough_shell', 3, '书桌/床、落地灯'],
  ['rough_shell', 2, '洗手台/淋浴房'],
  ['rough_shell', 1, '入户柜'],
  ['rough_shell', 1, '炉灶'],
  ['rough_shell', 1, '阳台洗手台'],
  ['rough_shell', 2, '电视机/沙发'],
  ['rough_shell', 2, '洗手台/收纳柜'],
  ['rough_shell', 2, '餐桌/沙发'],
  ['finished_empty', 2, '沙发、茶几'],
  ['finished_empty', 3, '沙发、茶几，餐桌'],
  ['finished_empty', 1, '床'],
  ['finished_empty', 1, '儿童床'],
  ['finished_empty', 1, '马桶'],
  ['finished_empty', 1, '电竞桌'],
  ['finished_empty', 2, '书桌、床'],
  ['finished_empty', 1, '阳台洗衣柜'],
  ['finished_empty', 1, '上床下桌'],
  ['finished_empty', 3, '灶台/冰箱/洗手台']
];

function createBatchPlanCases(preset = 'screening20') {
  if (preset === 'screening20') {
    return PRESERVED_SCREENING_CASES.map(([sceneMode, pointCount, productCategory], index) => ({
      id: 'TC-' + String(index + 1).padStart(3, '0'),
      included: true,
      sceneMode,
      roomType: '',
      pointCount,
      inputMode: 'text',
      productCategory,
      styleKey: 'modern@3',
      fusionModelId: 'gemini-3.1-pro-preview',
      imageModelId: 'gpt-image-2.5-sunburst',
      baseline: null
    }));
  }
  const roomTypes = ROOM_TYPE_OPTIONS.filter((roomType) => roomType !== '其他');
  const productByRoom = {
    客餐厅: '沙发/茶几/餐桌椅',
    客厅: '多人沙发/沙发组合',
    餐厅: '餐桌/餐椅',
    卧室: '成人床/儿童床',
    男孩房: '儿童床/书桌/收纳',
    女孩房: '儿童床/书桌/衣柜',
    老人房: '床/床头柜/收纳柜',
    厨房: '橱柜/餐桌',
    书房: '书桌/书柜/椅子',
    电竞房: '电竞桌/电竞椅/收纳',
    儿童房: '儿童床/书桌',
    卫生间: '洗手台/卫浴/马桶',
    阳台: '洗手台/收纳柜',
    衣帽间: '衣柜/梳妆台/中岛柜',
    玄关: '鞋柜/玄关柜'
  };
  const total = preset === 'full50' ? 50 : preset === 'custom10' ? 10 : 20;
  return Array.from({ length: total }, (_, index) => {
    const half = Math.ceil(total / 2);
    const sceneMode = preset === 'custom10'
      ? (index % 2 ? 'finished_empty' : 'rough_shell')
      : index < half ? 'rough_shell' : 'finished_empty';
    const roomType = roomTypes[index % roomTypes.length];
    const style = state.styleLibrary.length ? state.styleLibrary[index % state.styleLibrary.length] : null;
    const availableModels = state.imageModels.length ? state.imageModels : DEFAULT_IMAGE_MODELS;
    const imageModel = availableModels[index % availableModels.length];
    return {
      id: 'TC-' + String(index + 1).padStart(3, '0'),
      included: true,
      sceneMode,
      roomType,
      pointCount: (index % 3) + 1,
      inputMode: ['text', 'image', 'image_text'][index % 3],
      productCategory: productByRoom[roomType] || '自定义商品',
      styleKey: style ? getStyleKey(style) : '',
      fusionModelId: state.selectedFusionAgentModel || DEFAULT_FUSION_MODEL_ID,
      imageModelId: imageModel?.id || '',
      baseline: null
    };
  });
}

function getBatchPlanSize(preset) {
  return preset === 'full50' ? 50 : preset === 'custom10' ? 10 : 20;
}

function mergeBatchPlanCases(existingCases, preset) {
  const desiredCount = getBatchPlanSize(preset);
  const templateCases = createBatchPlanCases(preset);
  const existingById = new Map(existingCases.map((testCase) => [testCase.id, testCase]));
  return Array.from({ length: desiredCount }, (_, index) => {
    const id = 'TC-' + String(index + 1).padStart(3, '0');
    return existingById.get(id) || templateCases[index];
  });
}

function resizeBatchPlan(preset) {
  if (state.batch.running) {
    els.batchPlanPreset.value = state.batch.cases.length >= 50
      ? 'full50'
      : state.batch.cases.length <= 10
        ? 'custom10'
        : 'screening20';
    els.batchRunHint.textContent = '批量任务执行中，暂时不能调整用例数量。';
    return;
  }
  const previousCount = state.batch.cases.length;
  releaseBatchResultUrls();
  state.batch.cases = mergeBatchPlanCases(state.batch.cases, preset);
  state.batch.activeCaseId = state.batch.cases.some((testCase) => testCase.id === state.batch.activeCaseId)
    ? state.batch.activeCaseId
    : state.batch.cases[0]?.id || '';
  state.batch.baseline = getActiveBatchCase()?.baseline || null;
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  renderBatchWorkspace();
  const nextCount = state.batch.cases.length;
  els.batchRunHint.textContent = nextCount > previousCount
    ? '已保留原有 ' + previousCount + ' 条用例，并新增 ' + (nextCount - previousCount) + ' 条，共 ' + nextCount + ' 条。'
    : nextCount < previousCount
      ? '用例结构已调整为 ' + nextCount + ' 条，前 ' + nextCount + ' 条输入继续保留。'
      : '当前测试结构保持 ' + nextCount + ' 条。';
  scheduleBatchPlanPersistence(0);
}

function releaseBatchAssetUrls() {
  const protectedUrls = new Set([
    state.sourceUrl,
    ...state.hotspots.map((hotspot) => hotspot.productUrl)
  ].filter(Boolean));
  state.batch.assetObjectUrls.forEach((url) => {
    if (url.startsWith('blob:') && !protectedUrls.has(url)) URL.revokeObjectURL(url);
  });
  state.batch.assetObjectUrls = state.batch.assetObjectUrls.filter((url) => protectedUrls.has(url));
}

function getPersistableAssetFallback(url) {
  return url && !url.startsWith('blob:') ? url : '';
}

async function resolveBatchAssetBlob(existingBlob, url) {
  if (existingBlob instanceof Blob && existingBlob.size) return existingBlob;
  if (!url) return null;
  try {
    return await fetchHistoryImageBlob(url);
  } catch (error) {
    console.warn('批量测试素材未能写入本地数据库。', error);
    return null;
  }
}

async function serializeBatchBaseline(baseline) {
  if (!baseline) return null;
  const sourceBlob = await resolveBatchAssetBlob(baseline.sourceBlob, baseline.sourceUrl);
  const hotspots = await Promise.all((baseline.hotspots || []).map(async (hotspot) => ({
    ...hotspot,
    productBlob: hotspot.productLibrarySource
      ? null
      : await resolveBatchAssetBlob(hotspot.productBlob, hotspot.productUrl),
    productUrl: getPersistableAssetFallback(hotspot.productUrl)
  })));
  return {
    ...baseline,
    sourceBlob,
    sourceUrl: getPersistableAssetFallback(baseline.sourceUrl),
    hotspots
  };
}

async function writeBatchPlanToDatabase() {
  if (state.batch.restoring || !state.batch.cases.length) return;
  const cases = await Promise.all(state.batch.cases.map(async (testCase) => ({
    ...testCase,
    baseline: await serializeBatchBaseline(testCase.baseline)
  })));
  const record = {
    id: ACTIVE_BATCH_PLAN_ID,
    updatedAt: Date.now(),
    preset: els.batchPlanPreset?.value || 'screening20',
    activeCaseId: state.batch.activeCaseId,
    selectedStyleKeys: [...state.batch.selectedStyleKeys],
    repeat: els.batchRepeatSelect?.value || '1',
    size: els.batchSizeSelect?.value || els.sizeSelect?.value || '',
    cases
  };
  const database = await openHistoryDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(BATCH_PLAN_STORE_NAME, 'readwrite');
    transaction.objectStore(BATCH_PLAN_STORE_NAME).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('批量测试用例保存失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('批量测试用例保存被中断。'));
  });
}

function persistBatchPlan() {
  batchPersistencePromise = batchPersistencePromise
    .catch(() => {})
    .then(writeBatchPlanToDatabase);
  return batchPersistencePromise;
}

async function readStoredBatchPlan(id) {
  const database = await openHistoryDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(BATCH_PLAN_STORE_NAME, 'readonly');
    const request = transaction.objectStore(BATCH_PLAN_STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('批量测试用例读取失败。'));
  });
}

async function writeStoredBatchPlan(record) {
  const database = await openHistoryDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(BATCH_PLAN_STORE_NAME, 'readwrite');
    transaction.objectStore(BATCH_PLAN_STORE_NAME).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('批量测试用例保存失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('批量测试用例保存被中断。'));
  });
}

function buildFixedBatchManifest(record) {
  return {
    schemaVersion: 1,
    id: record.id,
    fixedAt: record.fixedAt,
    preset: record.preset,
    activeCaseId: record.activeCaseId,
    selectedStyleKeys: record.selectedStyleKeys,
    repeat: record.repeat,
    size: record.size,
    cases: (record.cases || []).map((testCase) => ({
      ...testCase,
      baseline: testCase.baseline ? {
        ...testCase.baseline,
        sourceBlob: undefined,
        sourceUrl: '',
        sourceStored: Boolean(testCase.baseline.sourceBlob?.size),
        hotspots: (testCase.baseline.hotspots || []).map((hotspot) => ({
          ...hotspot,
          productBlob: undefined,
          productUrl: getPersistableAssetFallback(hotspot.productUrl),
          productStored: Boolean(hotspot.productBlob?.size)
        }))
      } : null
    }))
  };
}

async function saveFixedBatchPlanSnapshot() {
  if (state.batch.running || !state.batch.cases.length) return;
  els.saveFixedBatchPlan.disabled = true;
  els.batchRunHint.textContent = '正在保存固定用例快照...';
  try {
    await persistBatchPlan();
    const activeRecord = await readStoredBatchPlan(ACTIVE_BATCH_PLAN_ID);
    if (!activeRecord?.cases?.length) throw new Error('当前批量用例尚未完成本地保存。');
    const fixedRecord = {
      ...activeRecord,
      id: FIXED_BATCH_PLAN_ID,
      fixedAt: Date.now(),
      label: '固定用例 · 50组'
    };
    await writeStoredBatchPlan(fixedRecord);
    const response = await fetch('/api/batch-fixed-snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildFixedBatchManifest(fixedRecord))
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || '磁盘备份保存失败。');
    els.batchRunHint.textContent = '固定用例已保存：浏览器完整快照 + 项目备份 '
      + (result.file || 'backups/fixed-batch-plan-latest.json') + '。';
  } catch (error) {
    els.batchRunHint.textContent = '固定用例保存失败：' + error.message;
  } finally {
    els.saveFixedBatchPlan.disabled = false;
  }
}

async function restoreFixedBatchPlanSnapshot() {
  if (state.batch.running) return;
  els.restoreFixedBatchPlan.disabled = true;
  els.batchRunHint.textContent = '正在恢复固定用例快照...';
  try {
    const record = await readStoredBatchPlan(FIXED_BATCH_PLAN_ID);
    if (!record?.cases?.length) throw new Error('尚未保存固定用例快照。');
    state.batch.restoring = true;
    releaseBatchAssetUrls();
    state.batch.cases = record.cases.map((testCase) => ({
      ...testCase,
      baseline: restoreBatchBaseline(testCase.baseline)
    }));
    state.batch.activeCaseId = state.batch.cases.some((testCase) => testCase.id === record.activeCaseId)
      ? record.activeCaseId
      : state.batch.cases[0]?.id || '';
    state.batch.selectedStyleKeys = new Set(record.selectedStyleKeys || []);
    state.batch.baseline = getActiveBatchCase()?.baseline || null;
    state.batch.tasks = [];
    state.batch.id = '';
    state.batch.reviewTaskId = '';
    if (record.preset) els.batchPlanPreset.value = record.preset;
    if (record.repeat) els.batchRepeatSelect.value = record.repeat;
    if (record.size) els.batchSizeSelect.value = record.size;
    repairWorkspaceBatchAssetReference();
    renderBatchWorkspace();
    state.batch.restoring = false;
    await persistBatchPlan();
    els.batchRunHint.textContent = '已恢复固定用例快照，原图、点位、商品与测试字段均已还原。';
  } catch (error) {
    els.batchRunHint.textContent = '固定用例恢复失败：' + error.message;
  } finally {
    state.batch.restoring = false;
    els.restoreFixedBatchPlan.disabled = false;
  }
}

function scheduleBatchPlanPersistence(delay = 450) {
  if (state.batch.restoring) return;
  window.clearTimeout(state.batch.persistenceTimer);
  state.batch.persistenceTimer = window.setTimeout(() => {
    persistBatchPlan().catch((error) => {
      console.warn('批量测试用例自动保存失败。', error);
      els.batchRunHint.textContent = '批量测试用例自动保存失败：' + error.message;
    });
  }, delay);
}

function restoreBatchAssetUrl(blob, fallbackUrl = '') {
  if (!(blob instanceof Blob) || !blob.size) return fallbackUrl || '';
  const url = URL.createObjectURL(blob);
  state.batch.assetObjectUrls.push(url);
  return url;
}

function restoreBatchBaseline(baseline) {
  if (!baseline) return null;
  return {
    ...baseline,
    sourceUrl: restoreBatchAssetUrl(baseline.sourceBlob, baseline.sourceUrl),
    hotspots: (baseline.hotspots || []).map((hotspot) => ({
      ...hotspot,
      productUrl: restoreBatchAssetUrl(hotspot.productBlob, hotspot.productUrl)
    }))
  };
}

function repairWorkspaceBatchAssetReference() {
  if (!state.sourceName || !state.sourceUrl?.startsWith('blob:')) return;
  const matchingBaseline = state.batch.cases
    .map((testCase) => testCase.baseline)
    .find((baseline) => baseline?.sourceName === state.sourceName && baseline.sourceUrl);
  if (!matchingBaseline || matchingBaseline.sourceUrl === state.sourceUrl) return;
  state.sourceUrl = matchingBaseline.sourceUrl;
  els.sourceImage.src = matchingBaseline.sourceUrl;
  state.hotspots = state.hotspots.map((hotspot, index) => {
    const savedHotspot = matchingBaseline.hotspots?.[index];
    if (!savedHotspot || savedHotspot.productName !== hotspot.productName) return hotspot;
    return { ...hotspot, productUrl: savedHotspot.productUrl || hotspot.productUrl };
  });
  renderHotspots();
  log('已从批量测试本地记录恢复当前原图与点位素材。', 'success');
}

async function restoreBatchPlan() {
  try {
    const record = await readStoredBatchPlan(ACTIVE_BATCH_PLAN_ID);
    if (!record?.cases?.length || state.batch.running) return false;
    state.batch.restoring = true;
    releaseBatchAssetUrls();
    const restoredCases = record.cases.map((testCase) => ({
      ...testCase,
      baseline: restoreBatchBaseline(testCase.baseline)
    }));
    state.batch.cases = mergeBatchPlanCases(restoredCases, record.preset || 'screening20');
    state.batch.activeCaseId = state.batch.cases.some((testCase) => testCase.id === record.activeCaseId)
      ? record.activeCaseId
      : state.batch.cases[0]?.id || '';
    state.batch.selectedStyleKeys = new Set(record.selectedStyleKeys || []);
    state.batch.baseline = getActiveBatchCase()?.baseline || null;
    state.batch.tasks = [];
    state.batch.id = '';
    if (record.preset && els.batchPlanPreset) els.batchPlanPreset.value = record.preset;
    if (record.repeat && els.batchRepeatSelect) els.batchRepeatSelect.value = record.repeat;
    if (record.size && els.batchSizeSelect) els.batchSizeSelect.value = record.size;
    repairWorkspaceBatchAssetReference();
    renderBatchWorkspace();
    els.batchRunHint.textContent = '已恢复上次批量测试结构、原图、点位与商品图。';
    return true;
  } catch (error) {
    console.warn('批量测试用例恢复失败。', error);
    return false;
  } finally {
    state.batch.restoring = false;
  }
}

async function refreshLocalBatchSourceImages(options = {}) {
  const force = options.force === true;
  let refreshedCount = 0;
  let failedCount = 0;
  for (const testCase of state.batch.cases) {
    let baseline = testCase.baseline;
    if (!baseline) {
      const agent = state.fusionAgents[testCase.sceneMode] || getActiveAgentConfig();
      baseline = {
        sourceBlob: null,
        sourceUrl: '',
        sourceName: '',
        sceneMode: testCase.sceneMode,
        roomType: testCase.roomType || '',
        hotspots: [],
        prompt: '',
        negativePrompt: els.negativeInput.value,
        selectedStyleKey: testCase.styleKey || '',
        selectedModelId: testCase.imageModelId || '',
        agent: {
          name: agent.name,
          version: agent.version,
          modelId: agent.modelId,
          systemPrompt: agent.systemPrompt
        }
      };
      testCase.baseline = baseline;
    }
    const currentSourceName = baseline.sourceName || '';
    const needsLocalSource = force || !baseline.sourceBlob?.size || !currentSourceName || /^orig_\d{3}\./i.test(currentSourceName);
    if (!needsLocalSource) continue;
    try {
      const response = await fetch('/api/batch-source?caseId=' + encodeURIComponent(testCase.id), {
        cache: 'no-store'
      });
      if (!response.ok || response.headers.get('x-batch-source-fallback') === '1') continue;
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith('image/')) continue;
      const encodedName = response.headers.get('x-batch-source-name') || '';
      const previousSourceName = baseline.sourceName || '';
      let sourceName = previousSourceName;
      if (encodedName) {
        try {
          sourceName = decodeURIComponent(encodedName);
        } catch {
          sourceName = encodedName;
        }
      }
      baseline.sourceBlob = blob;
      baseline.sourceName = sourceName;
      baseline.sourceUrl = restoreBatchAssetUrl(blob);
      if (force && previousSourceName && previousSourceName !== sourceName) baseline.hotspots = [];
      refreshedCount += 1;
    } catch (error) {
      failedCount += 1;
      console.warn(testCase.id + ' 的备份原图未能更新。', error);
    }
  }
  if (refreshedCount) {
    state.batch.baseline = getActiveBatchCase()?.baseline || null;
    await persistBatchPlan();
    renderBatchWorkspace();
    els.batchRunHint.textContent = '已补齐或更新 ' + refreshedCount + ' 条测试用例原图'
      + (failedCount ? '，' + failedCount + ' 条读取失败。' : '。');
  }
  return { refreshedCount, failedCount };
}

function findStyleKeyFromHistory(record, testCase) {
  const exactStyle = state.styleLibrary.find((style) => (
    (style.name + ' V' + style.version) === record.styleLabel
  ));
  return exactStyle ? getStyleKey(exactStyle) : (testCase.styleKey || '');
}

async function readBatchHistoryRecords() {
  const database = await openHistoryDatabase();
  const records = await new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readonly');
    const request = transaction.objectStore(HISTORY_STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('生成记录读取失败。'));
  });
  const currentCaseIds = new Set(state.batch.cases.map((testCase) => testCase.id));
  return records
    .filter((record) => (
      currentCaseIds.has(record.testCaseId)
      && record.inputs?.source?.blob instanceof Blob
      && record.inputs.source.blob.size
    ))
    .sort((left, right) => Number(right.createdAt || 0) - Number(left.createdAt || 0));
}

function buildBatchBaselineFromHistory(record, testCase) {
  const sceneMode = record.sceneMode || testCase.sceneMode || 'rough_shell';
  const savedAgent = state.fusionAgents[sceneMode] || getActiveAgentConfig();
  const productInputs = new Map(
    (record.inputs?.products || []).map((item) => [Number(item.position), item])
  );
  const sourceBlob = record.inputs.source.blob;
  const hotspots = (record.products || []).map((product, index) => {
    const position = Number(product.position || index + 1);
    const input = productInputs.get(position);
    const productBlob = input?.blob instanceof Blob && input.blob.size ? input.blob : null;
    return {
      id: position,
      x: Number.isFinite(Number(product.x)) ? Number(product.x) : 50,
      y: Number.isFinite(Number(product.y)) ? Number(product.y) : 50,
      prompt: product.prompt || '',
      productText: product.customText || '',
      productName: input?.name || product.name || '',
      productBlob,
      productUrl: restoreBatchAssetUrl(productBlob)
    };
  });
  return {
    sourceBlob,
    sourceUrl: restoreBatchAssetUrl(sourceBlob),
    sourceName: record.inputs.source.name || (testCase.id + ' · 从生成记录恢复'),
    sceneMode,
    roomType: record.roomType === '未指定' ? '' : (record.roomType || testCase.roomType || ''),
    hotspots,
    prompt: '',
    negativePrompt: 'low quality, distorted structure, changed doors or windows, changed camera, displaced furniture, substituted products, people, construction debris, trash, tools, watermark',
    selectedStyleKey: findStyleKeyFromHistory(record, testCase),
    selectedModelId: record.imageModel || testCase.imageModelId || '',
    agent: {
      name: record.agentName || savedAgent.name,
      version: record.agentVersion || savedAgent.version || '',
      modelId: record.agentModel || testCase.fusionModelId || savedAgent.modelId || '',
      systemPrompt: savedAgent.systemPrompt || ''
    },
    recoveredFromHistoryId: record.id,
    recoveredAt: Date.now()
  };
}

async function restoreBatchCasesFromHistory() {
  if (state.batch.running) return;
  els.restoreBatchFromHistory.disabled = true;
  els.batchRunHint.textContent = '正在检查生成记录中的批量测试素材...';
  try {
    const records = await readBatchHistoryRecords();
    const newestByCase = new Map();
    records.forEach((record) => {
      if (!newestByCase.has(record.testCaseId)) newestByCase.set(record.testCaseId, record);
    });
    let restoredCount = 0;
    state.batch.cases.forEach((testCase) => {
      if (testCase.baseline) return;
      const record = newestByCase.get(testCase.id);
      if (!record) return;
      testCase.baseline = buildBatchBaselineFromHistory(record, testCase);
      restoredCount += 1;
    });
    state.batch.baseline = getActiveBatchCase()?.baseline || null;
    renderBatchWorkspace();
    if (restoredCount) {
      await persistBatchPlan();
      els.batchRunHint.textContent = '已从生成记录恢复 ' + restoredCount
        + ' 条用例。未执行过、未写入生成记录的素材无法自动恢复，需要重新填入。';
    } else {
      els.batchRunHint.textContent = '生成记录中没有可对应当前用例 ID 的批量素材；现有 20 条测试结构未改动。';
    }
  } catch (error) {
    console.warn('从生成记录恢复批量素材失败。', error);
    els.batchRunHint.textContent = '恢复失败：' + error.message;
  } finally {
    els.restoreBatchFromHistory.disabled = false;
  }
}

function batchInputModeUsesImages(inputMode) {
  return inputMode === 'image' || inputMode === 'image_text';
}

function batchInputModeUsesText(inputMode) {
  return inputMode === 'text' || inputMode === 'image_text';
}

async function autoMatchBatchProductImages() {
  if (state.batch.running) {
    els.batchRunHint.textContent = '批量任务执行中，暂时不能重新匹配商品图。';
    return;
  }
  els.autoMatchBatchProducts.disabled = true;
  els.batchRunHint.textContent = '正在按商品类型匹配本地商品图库...';
  let matchedImages = 0;
  let matchedCases = 0;
  let unmatchedPoints = 0;
  try {
    for (const testCase of state.batch.cases) {
      const params = new URLSearchParams({
        query: testCase.productCategory || '',
        caseId: testCase.id,
        count: String(testCase.pointCount || 1)
      });
      const response = await fetch('/api/product-library/match?' + params.toString(), { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || '商品图库匹配失败。');
      const automaticMatches = Array.isArray(data.matches) ? data.matches : [];
      const previousMatches = Array.isArray(testCase.autoMatchedProducts) ? testCase.autoMatchedProducts : [];
      testCase.autoMatchedProducts = automaticMatches.map((match, index) => (
        previousMatches[index]?.manual ? previousMatches[index] : match
      ));
      const currentMatched = testCase.autoMatchedProducts.filter((match) => match.matched).length;
      matchedImages += currentMatched;
      unmatchedPoints += Math.max(0, Number(testCase.pointCount || 0) - currentMatched);
      if (currentMatched) matchedCases += 1;
      if (testCase.baseline) {
        testCase.baseline.hotspots = applyBatchInputModeToHotspots(
          testCase,
          testCase.baseline.hotspots || []
        );
      }
    }
    state.batch.baseline = getActiveBatchCase()?.baseline || null;
    state.batch.tasks = [];
    state.batch.id = '';
    state.batch.reviewTaskId = '';
    await persistBatchPlan();
    renderBatchWorkspace();
    els.batchRunHint.textContent = '商品图库匹配完成：' + matchedCases + ' 条用例匹配到 '
      + matchedImages + ' 张商品图'
      + (unmatchedPoints ? '，' + unmatchedPoints + ' 个点位未找到可靠匹配。' : '，所有点位均已匹配。');
  } catch (error) {
    els.batchRunHint.textContent = '商品图库匹配失败：' + error.message;
  } finally {
    els.autoMatchBatchProducts.disabled = false;
  }
}

function initializeBatchPlan(preset = els.batchPlanPreset?.value || 'screening20', options = {}) {
  if (state.batch.running) return;
  releaseBatchResultUrls();
  releaseBatchAssetUrls();
  state.batch.cases = createBatchPlanCases(preset);
  state.batch.activeCaseId = state.batch.cases[0]?.id || '';
  state.batch.baseline = null;
  state.batch.tasks = [];
  state.batch.id = '';
  renderBatchWorkspace();
  if (options.persist !== false) scheduleBatchPlanPersistence(0);
}

function getActiveBatchCase() {
  return state.batch.cases.find((item) => item.id === state.batch.activeCaseId) || null;
}

function getBatchCaseValidation(testCase) {
  if (!testCase.baseline) return { status: 'empty', label: '未填入', issues: [] };
  const issues = [];
  if (testCase.baseline.sceneMode !== testCase.sceneMode) {
    issues.push({
      field: '空间状态',
      actual: getSceneModeDefinition(testCase.baseline.sceneMode).shortLabel,
      expected: getSceneModeDefinition(testCase.sceneMode).shortLabel
    });
  }
  if (testCase.baseline.hotspots.length !== Number(testCase.pointCount)) {
    issues.push({
      field: '点位数',
      actual: String(testCase.baseline.hotspots.length),
      expected: String(testCase.pointCount)
    });
  }
  const actualInputMode = getBatchCaseInputMode(testCase.baseline.hotspots);
  if (actualInputMode !== testCase.inputMode) {
    const inputModeLabels = { text: '文字描述', image: '商品图', image_text: '商品图+文字' };
    issues.push({
      field: '输入方式',
      actual: inputModeLabels[actualInputMode] || actualInputMode,
      expected: inputModeLabels[testCase.inputMode] || testCase.inputMode
    });
  }
  return issues.length
    ? { status: 'mismatch', label: '待修正：' + issues.map((item) => item.field).join('/'), issues }
    : { status: 'ready', label: '可执行', issues: [] };
}

function formatBatchValidationIssues(validation) {
  return validation.issues
    .map((issue) => issue.field + '当前为“' + issue.actual + '”，结构要求“' + issue.expected + '”')
    .join('；');
}

function createBatchSelectOptions(items, selectedValue) {
  return items.map(([value, label]) => '<option value="' + escapeHtml(value) + '"'
    + (String(value) === String(selectedValue) ? ' selected' : '')
    + '>' + escapeHtml(label) + '</option>').join('');
}

function buildBatchProductMatchSummary(testCase) {
  const matches = Array.isArray(testCase.autoMatchedProducts) ? testCase.autoMatchedProducts : [];
  if (!batchInputModeUsesImages(testCase.inputMode)) {
    return '<span class="batch-product-match-state text-only">文字模式 · 不传商品图</span>';
  }
  return Array.from({ length: Number(testCase.pointCount) || 1 }, (_, index) => {
    const point = index + 1;
    const match = matches[index] || {};
    const selectedValue = match.matched ? (match.relativeName || '') : '';
    const options = state.productLibraryFiles.map((file) => (
      '<option value="' + escapeHtml(file.relativeName) + '"'
      + (file.relativeName === selectedValue ? ' selected' : '')
      + '>' + escapeHtml(file.name) + '</option>'
    )).join('');
    const fallbackOption = selectedValue && !state.productLibraryFiles.some((file) => file.relativeName === selectedValue)
      ? '<option value="' + escapeHtml(selectedValue) + '" selected>' + escapeHtml(match.fileName || selectedValue) + '</option>'
      : '';
    return '<label class="batch-product-manual-row">'
      + '<span>点' + point + '</span>'
      + '<select data-case-field="manualProduct" data-product-point="' + point + '"'
      + ' title="手动修改位置 ' + point + ' 的商品图">'
      + '<option value=""' + (selectedValue ? '' : ' selected') + '>仅文字 / 不使用商品图</option>'
      + fallbackOption
      + options
      + '</select>'
      + '<em class="' + (match.matched ? 'matched' : '') + '">'
      + escapeHtml(match.matched ? (match.manual ? '手动' : '自动') : '无图')
      + '</em>'
      + '</label>';
  }).join('');
}

async function loadProductLibraryFiles() {
  try {
    const response = await fetch('/api/product-library/list', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || '商品图库读取失败。');
    state.productLibraryFiles = Array.isArray(data.files) ? data.files : [];
    renderBatchCaseTable();
  } catch (error) {
    console.warn('商品图库列表读取失败。', error);
    state.productLibraryFiles = [];
  }
}

function updateBatchManualProduct(testCase, point, relativeName) {
  const index = Math.max(0, Number(point) - 1);
  const matches = Array.from(
    { length: Number(testCase.pointCount) || 1 },
    (_, matchIndex) => testCase.autoMatchedProducts?.[matchIndex] || {
      point: matchIndex + 1,
      term: '',
      matched: false
    }
  );
  const file = state.productLibraryFiles.find((item) => item.relativeName === relativeName);
  matches[index] = file
    ? {
        point: index + 1,
        term: matches[index]?.term || '',
        matched: true,
        manual: true,
        fileName: file.name,
        relativeName: file.relativeName,
        url: file.url,
        candidateCount: 1
      }
    : {
        point: index + 1,
        term: matches[index]?.term || '',
        matched: false,
        manual: true
      };
  testCase.autoMatchedProducts = matches;
  const hotspot = testCase.baseline?.hotspots?.[index];
  if (hotspot) {
    hotspot.productUrl = file?.url || '';
    hotspot.productName = file?.name || '';
    hotspot.productBlob = null;
    hotspot.productLibrarySource = Boolean(file);
    testCase.baseline.hotspots = applyBatchInputModeToHotspots(
      testCase,
      testCase.baseline.hotspots
    );
  }
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  scheduleBatchPlanPersistence(0);
  renderBatchWorkspace();
  els.batchRunHint.textContent = testCase.id + ' 位置 ' + (index + 1)
    + (file ? ' 已手动指定商品图：' + file.name : ' 已改为仅文字输入。');
}

function buildBatchCaseSourceCell(testCase) {
  const baseline = testCase.baseline;
  const sourceUrl = baseline?.sourceUrl || '';
  const sourceName = baseline?.sourceName || '尚未匹配原图';
  return '<div class="batch-case-source-cell">'
    + '<button class="batch-case-source-preview" type="button" data-action="open-case-source"'
    + ' title="' + escapeHtml(sourceUrl ? '打开 ' + sourceName + ' 并进入工作台打点' : sourceName) + '"'
    + (sourceUrl ? '' : ' disabled') + '>'
    + (sourceUrl
      ? '<img src="' + escapeHtml(sourceUrl) + '" alt="' + escapeHtml(testCase.id + ' 原图') + '">'
      : '<span class="batch-case-source-empty">无图</span>')
    + '</button>'
    + '<span><strong>' + escapeHtml(testCase.id) + '</strong>'
    + '<small>' + escapeHtml(sourceUrl ? sourceName : '等待原图') + '</small></span>'
    + '</div>';
}

function renderBatchCaseTable() {
  if (!els.batchCaseTableBody) return;
  if (!state.batch.cases.length) {
    els.batchCaseTableBody.innerHTML = '<tr><td colspan="13">尚未创建测试结构</td></tr>';
    els.batchCaseSummary.textContent = '0 / 0 已填入';
    els.batchSelectAll.checked = false;
    els.batchSelectAll.indeterminate = false;
    els.batchSelectAll.disabled = true;
    return;
  }
  if (state.styleLibrary.length) {
    state.batch.cases.forEach((testCase, index) => {
      if (!testCase.styleKey) testCase.styleKey = getStyleKey(state.styleLibrary[index % state.styleLibrary.length]);
    });
  }
  if (state.imageModels.length) {
    state.batch.cases.forEach((testCase, index) => {
      if (!testCase.imageModelId || !state.imageModels.some((model) => model.id === testCase.imageModelId)) {
        testCase.imageModelId = state.imageModels[index % state.imageModels.length].id;
      }
    });
  }
  state.batch.cases.forEach((testCase) => {
    const workflow = DIFY_WORKFLOW_DEFINITIONS[testCase.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
    testCase.fusionModelId = workflow.id;
  });
  els.batchCaseTableBody.innerHTML = '';
  state.batch.cases.forEach((testCase) => {
    const validation = getBatchCaseValidation(testCase);
    const row = document.createElement('tr');
    row.classList.toggle('active', testCase.id === state.batch.activeCaseId);
    row.dataset.batchCaseId = testCase.id;
    const styleOptions = state.styleLibrary.map((style) => [getStyleKey(style), style.name + ' V' + style.version]);
    const workflow = DIFY_WORKFLOW_DEFINITIONS[testCase.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
    const fusionModelOptions = [[workflow.id, workflow.label]];
    const modelOptions = state.imageModels.map((model) => [model.id, getModelLabel(model)]);
    row.innerHTML = '<td><input type="checkbox" data-case-field="included"'
      + (testCase.included ? ' checked' : '') + '></td>'
      + '<td>' + buildBatchCaseSourceCell(testCase) + '</td>'
      + '<td><select data-case-field="sceneMode">'
      + createBatchSelectOptions([['rough_shell', '毛坯房'], ['finished_empty', '精装空房']], testCase.sceneMode)
      + '</select></td>'
      + '<td><select data-case-field="roomType">'
      + createBatchSelectOptions([['', '未指定'], ...ROOM_TYPE_OPTIONS.map((roomType) => [roomType, roomType])], testCase.roomType)
      + '</select></td>'
      + '<td><select data-case-field="pointCount">'
      + createBatchSelectOptions([[1, '1'], [2, '2'], [3, '3']], testCase.pointCount)
      + '</select></td>'
      + '<td><select data-case-field="inputMode">'
      + createBatchSelectOptions([['text', '文字描述'], ['image', '商品图'], ['image_text', '商品图+文字']], testCase.inputMode)
      + '</select></td>'
      + '<td><input type="text" data-case-field="productCategory" value="' + escapeHtml(testCase.productCategory) + '"></td>'
      + '<td><div class="batch-product-match-summary">' + buildBatchProductMatchSummary(testCase) + '</div></td>'
      + '<td><select data-case-field="styleKey">'
      + createBatchSelectOptions(styleOptions.length ? styleOptions : [['', '等待风格库']], testCase.styleKey)
      + '</select></td>'
      + '<td><select data-case-field="fusionModelId" disabled>'
      + createBatchSelectOptions(fusionModelOptions, testCase.fusionModelId)
      + '</select></td>'
      + '<td><select data-case-field="imageModelId">'
      + createBatchSelectOptions(modelOptions.length ? modelOptions : [['', '等待模型列表']], testCase.imageModelId)
      + '</select></td>'
      + '<td><span class="batch-case-status ' + validation.status + '">' + escapeHtml(validation.label) + '</span></td>'
      + '<td><button class="batch-case-select'
      + (testCase.id === state.batch.activeCaseId ? ' active' : '')
      + '" type="button" data-action="select-case">'
      + (testCase.id === state.batch.activeCaseId ? '当前用例' : '选择')
      + '</button></td>';
    els.batchCaseTableBody.appendChild(row);
  });
  const readyCount = state.batch.cases.filter((testCase) => getBatchCaseValidation(testCase).status === 'ready').length;
  const includedCount = state.batch.cases.filter((testCase) => testCase.included).length;
  els.batchSelectAll.disabled = false;
  els.batchSelectAll.checked = includedCount === state.batch.cases.length;
  els.batchSelectAll.indeterminate = includedCount > 0 && includedCount < state.batch.cases.length;
  els.batchCaseSummary.textContent = readyCount + ' / ' + includedCount + ' 已填入';
}

function renderBatchBulkStyleControl() {
  if (!els.batchBulkStyleSelect || !els.applyBatchBulkStyle || !els.batchBulkStyleHint) return;

  const includedCases = state.batch.cases.filter((testCase) => testCase.included);
  const includedStyleKeys = Array.from(new Set(
    includedCases.map((testCase) => testCase.styleKey).filter(Boolean)
  ));
  const uniformStyleKey = includedStyleKeys.length === 1 ? includedStyleKeys[0] : '';
  const preferredValue = state.batch.bulkStyleKey || uniformStyleKey;
  const styleOptions = state.styleLibrary.map((style) => ({
    key: getStyleKey(style),
    label: style.name + ' V' + style.version
  }));

  els.batchBulkStyleSelect.innerHTML = '<option value="">选择平台风格</option>'
    + styleOptions.map((option) => '<option value="' + escapeHtml(option.key) + '">'
      + escapeHtml(option.label) + '</option>').join('');

  if (styleOptions.some((option) => option.key === preferredValue)) {
    els.batchBulkStyleSelect.value = preferredValue;
  }

  const uniformStyle = uniformStyleKey
    ? state.styleLibrary.find((style) => getStyleKey(style) === uniformStyleKey)
    : null;
  if (!includedCases.length) {
    els.batchBulkStyleHint.textContent = '请先勾选需要修改的用例';
  } else if (uniformStyle) {
    els.batchBulkStyleHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前统一为 '
      + uniformStyle.name + ' V' + uniformStyle.version;
  } else {
    els.batchBulkStyleHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前包含多个平台风格';
  }

  els.batchBulkStyleSelect.disabled = !styleOptions.length || !includedCases.length || state.batch.running;
  els.applyBatchBulkStyle.disabled = !els.batchBulkStyleSelect.value
    || !includedCases.length
    || state.batch.running;
}

function applyBatchBulkStyle() {
  const styleKey = els.batchBulkStyleSelect?.value || '';
  const style = state.styleLibrary.find((item) => getStyleKey(item) === styleKey);
  const targetCases = state.batch.cases.filter((testCase) => testCase.included);
  if (!style || !targetCases.length || state.batch.running) return;

  targetCases.forEach((testCase) => {
    testCase.styleKey = styleKey;
  });
  state.batch.bulkStyleKey = styleKey;
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  renderBatchWorkspace();
  scheduleBatchPlanPersistence(0);
  els.batchRunHint.textContent = '已将 ' + targetCases.length + ' 条已勾选用例的平台风格统一修改为 '
    + style.name + ' V' + style.version + '。点位、商品图和用例输入未改动。';
}

function renderBatchBulkProductControl() {
  if (!els.batchBulkProductCategory || !els.applyBatchBulkProductCategory || !els.batchBulkProductHint) return;

  const includedCases = state.batch.cases.filter((testCase) => testCase.included);
  const categories = Array.from(new Set(
    includedCases.map((testCase) => String(testCase.productCategory || '').trim()).filter(Boolean)
  ));
  const uniformCategory = categories.length === 1 ? categories[0] : '';
  if (!state.batch.bulkProductCategory && uniformCategory) {
    state.batch.bulkProductCategory = uniformCategory;
  }
  els.batchBulkProductCategory.value = state.batch.bulkProductCategory || '';

  if (!includedCases.length) {
    els.batchBulkProductHint.textContent = '请先勾选需要修改的用例';
  } else if (uniformCategory) {
    els.batchBulkProductHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前商品类型统一为：' + uniformCategory;
  } else {
    els.batchBulkProductHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前商品类型不一致';
  }

  els.batchBulkProductCategory.disabled = state.batch.running || !includedCases.length;
  els.applyBatchBulkProductCategory.disabled = state.batch.running
    || !includedCases.length
    || !String(els.batchBulkProductCategory.value || '').trim();
}

function resetBatchProductInputsAfterCategoryChange(testCase) {
  if (!testCase?.baseline) return;
  const categories = splitBatchProductCategories(testCase.productCategory, testCase.pointCount);
  const useImages = batchInputModeUsesImages(testCase.inputMode);
  const useText = batchInputModeUsesText(testCase.inputMode);
  testCase.baseline.hotspots = (testCase.baseline.hotspots || []).map((hotspot, index) => {
    const nextHotspot = { ...hotspot };
    const category = categories[index] || '';
    if (!useImages || nextHotspot.productLibrarySource) {
      nextHotspot.productUrl = '';
      nextHotspot.productName = '';
      nextHotspot.productBlob = null;
      nextHotspot.productLibrarySource = false;
    }
    nextHotspot.productText = useText ? category : '';
    nextHotspot.prompt = category ? '在此处布置' + category : '在此处加入希望生成或替换的内容';
    return nextHotspot;
  });
}

function applyBatchBulkProductCategory() {
  const productCategory = String(
    els.batchBulkProductCategory?.value || state.batch.bulkProductCategory || ''
  ).trim();
  const targetCases = state.batch.cases.filter((testCase) => testCase.included);
  if (!productCategory || !targetCases.length || state.batch.running) return;

  state.batch.bulkProductCategory = productCategory;
  targetCases.forEach((testCase) => {
    testCase.productCategory = productCategory;
    testCase.autoMatchedProducts = [];
    resetBatchProductInputsAfterCategoryChange(testCase);
  });
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  renderBatchWorkspace();
  scheduleBatchPlanPersistence(0);
  els.batchRunHint.textContent = '已将 ' + targetCases.length + ' 条已勾选用例的商品类型统一修改为“'
    + productCategory + '”。原图和点位未改动，商品匹配已清空，请重新匹配商品图。';
}

function renderBatchBulkInputModeControl() {
  if (!els.batchBulkInputMode || !els.applyBatchBulkInputMode || !els.batchBulkInputModeHint) return;

  const includedCases = state.batch.cases.filter((testCase) => testCase.included);
  const inputModes = Array.from(new Set(includedCases.map((testCase) => testCase.inputMode).filter(Boolean)));
  const uniformInputMode = inputModes.length === 1 ? inputModes[0] : '';
  const inputModeLabels = { text: '文字描述', image: '商品图', image_text: '商品图+文字' };
  if (uniformInputMode) state.batch.bulkInputMode = uniformInputMode;
  els.batchBulkInputMode.value = state.batch.bulkInputMode || '';

  if (!includedCases.length) {
    els.batchBulkInputModeHint.textContent = '请先勾选需要修改的用例';
  } else if (uniformInputMode) {
    els.batchBulkInputModeHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前统一为：'
      + inputModeLabels[uniformInputMode];
  } else {
    els.batchBulkInputModeHint.textContent = '已勾选 ' + includedCases.length + ' 条，当前输入方式不一致';
  }

  els.batchBulkInputMode.disabled = state.batch.running || !includedCases.length;
  els.applyBatchBulkInputMode.disabled = state.batch.running
    || !includedCases.length
    || !els.batchBulkInputMode.value;
}

function applyBatchBulkInputMode() {
  const inputMode = els.batchBulkInputMode?.value || state.batch.bulkInputMode || '';
  const targetCases = state.batch.cases.filter((testCase) => testCase.included);
  if (!inputMode || !targetCases.length || state.batch.running) return;

  state.batch.bulkInputMode = inputMode;
  targetCases.forEach((testCase) => {
    testCase.inputMode = inputMode;
    if (!batchInputModeUsesImages(inputMode)) {
      testCase.autoMatchedProducts = [];
    }
    if (testCase.baseline) {
      testCase.baseline.hotspots = applyBatchInputModeToHotspots(
        testCase,
        testCase.baseline.hotspots || []
      );
    }
  });
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  renderBatchWorkspace();
  scheduleBatchPlanPersistence(0);
  els.batchRunHint.textContent = '已将 ' + targetCases.length + ' 条已勾选用例的输入方式统一修改为“'
    + ({ text: '文字描述', image: '商品图', image_text: '商品图+文字' }[inputMode] || inputMode)
    + '”。原图和点位未改动。';
}

function renderBatchStyleOptions() {
  if (!els.batchStyleOptions) return;
  if (!state.styleLibrary.length) {
    els.batchStyleOptions.innerHTML = '<div class="batch-option-placeholder">正在读取上架风格...</div>';
    return;
  }
  if (!state.batch.selectedStyleKeys.size && state.selectedStyleCode) {
    state.batch.selectedStyleKeys.add(state.selectedStyleCode + '@' + state.selectedStyleVersion);
  }
  els.batchStyleOptions.innerHTML = '';
  state.styleLibrary.forEach((style) => {
    const key = getStyleKey(style);
    const label = document.createElement('label');
    label.className = 'batch-option';
    label.innerHTML = '<input type="checkbox" value="' + escapeHtml(key) + '"'
      + (state.batch.selectedStyleKeys.has(key) ? ' checked' : '')
      + '><span class="batch-option-copy"><strong>' + escapeHtml(style.name)
      + '</strong><span>V' + escapeHtml(style.version) + '</span></span>';
    els.batchStyleOptions.appendChild(label);
  });
  const allSelected = state.styleLibrary.every((style) => state.batch.selectedStyleKeys.has(getStyleKey(style)));
  els.selectAllBatchStyles.textContent = allSelected ? '取消全选' : '全选风格';
}

function renderBatchModelOptions() {
  if (!els.batchModelOptions) return;
  if (!state.imageModels.length) {
    els.batchModelOptions.innerHTML = '<div class="batch-option-placeholder">正在读取生图模型...</div>';
    return;
  }
  const usedFusionModelIds = [...new Set(state.batch.cases
    .filter((testCase) => testCase.included && testCase.fusionModelId)
    .map((testCase) => testCase.fusionModelId))];
  const usedModelIds = [...new Set(state.batch.cases
    .filter((testCase) => testCase.included && testCase.imageModelId)
    .map((testCase) => testCase.imageModelId))];
  els.batchModelOptions.innerHTML = '<div class="batch-model-record-summary">'
    + '<strong>已写入 ' + usedFusionModelIds.length + ' 条 Dify 融合链路 · ' + usedModelIds.length + ' 个出图模型</strong>'
    + '<span>融合链路按毛坯/精装空间状态自动选择；出图模型仍可逐条修改，生成队列和生成记录会保存实际链路。</span>'
    + '</div>';
}

function renderBatchBaseline() {
  const activeCase = getActiveBatchCase();
  const baseline = activeCase?.baseline || null;
  const validation = activeCase ? getBatchCaseValidation(activeCase) : null;
  state.batch.baseline = baseline;
  els.batchQuickCaseName.textContent = activeCase
    ? activeCase.id + ' · ' + (activeCase.roomType || '空间类型未指定')
    : '尚未选择用例';
  els.batchQuickCaseStatus.textContent = !activeCase
    ? '请先在表格中选择一条用例'
    : !baseline
      ? '尚未填入，可直接使用当前工作台内容'
      : validation.status === 'ready'
        ? '已填入并可执行，再次填入会覆盖当前内容'
        : '已填入但仍需修正：' + formatBatchValidationIssues(validation);
  els.captureBatchBaselineQuick.disabled = !activeCase || state.batch.running;
  els.batchBaselineEmpty.hidden = Boolean(baseline);
  els.batchBaselineSummary.hidden = !baseline;
  els.batchStatusBadge.classList.toggle('ready', validation?.status === 'ready' && !state.batch.running);
  els.batchStatusBadge.classList.toggle('mismatch', validation?.status === 'mismatch' && !state.batch.running);
  els.batchStatusBadge.classList.toggle('running', state.batch.running);
  if (!baseline) {
    els.batchStatusBadge.textContent = activeCase ? '当前 ' + activeCase.id + ' 未填入' : '尚未选择用例';
    return;
  }
  els.batchBaselineImage.src = baseline.sourceUrl;
  els.batchBaselineName.textContent = activeCase.id + ' · ' + baseline.sourceName;
  els.batchBaselineMeta.textContent = getSceneModeDefinition(baseline.sceneMode).shortLabel
    + ' · ' + (activeCase.roomType || '空间类型未指定')
    + ' · ' + baseline.hotspots.length + ' 个点位'
    + ' · ' + baseline.hotspots.filter((item) => item.productUrl).length + ' 张商品图';
  const workflow = DIFY_WORKFLOW_DEFINITIONS[baseline.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
  els.batchBaselineAgent.textContent = baseline.agent.name
    + (baseline.agent.version ? ' V' + baseline.agent.version : '')
    + ' · 执行链路：' + workflow.label;
  els.batchStatusBadge.textContent = state.batch.running
    ? '批次执行中'
    : validation.status === 'ready'
      ? activeCase.id + ' 可执行'
      : activeCase.id + ' 已保存 · 待修正';
}

function updateActiveBatchValidationHint() {
  if (state.batch.running || state.batch.tasks.length) return;
  const activeCase = getActiveBatchCase();
  if (!activeCase) {
    els.batchRunHint.textContent = '请先在测试用例结构中选择一条用例。';
    return;
  }
  const validation = getBatchCaseValidation(activeCase);
  if (validation.status === 'empty') {
    els.batchRunHint.textContent = activeCase.id + ' 尚未填入工作台输入。';
  } else if (validation.status === 'ready') {
    els.batchRunHint.textContent = activeCase.id + ' 的输入与测试结构一致，可以进入执行队列。';
  } else {
    els.batchRunHint.textContent = activeCase.id + ' 已保存，但需要修正：'
      + formatBatchValidationIssues(validation) + '。';
  }
}

function splitBatchProductCategories(value, pointCount) {
  const terms = String(value || '')
    .split(/[\/、，,；;|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (!terms.length) return Array.from({ length: pointCount }, () => '');
  return Array.from({ length: pointCount }, (_, index) => terms[index] || (terms.length === 1 ? terms[0] : ''));
}

function buildBatchPointPresets(testCase) {
  const pointCount = Math.min(MAX_HOTSPOTS, Math.max(1, Number(testCase?.pointCount) || 1));
  const categories = splitBatchProductCategories(testCase?.productCategory, pointCount);
  const matches = Array.isArray(testCase?.autoMatchedProducts) ? testCase.autoMatchedProducts : [];
  const useImages = batchInputModeUsesImages(testCase?.inputMode);
  const useText = batchInputModeUsesText(testCase?.inputMode);
  return Array.from({ length: pointCount }, (_, index) => {
    const match = matches[index] || {};
    const productType = String(categories[index] || match.term || '').trim();
    const hasProduct = Boolean(useImages && match.matched && match.url);
    return {
      prompt: productType ? '在此处布置' + productType : '在此处加入希望生成或替换的内容',
      productText: useText ? productType : '',
      productUrl: hasProduct ? match.url : '',
      productName: hasProduct ? (match.fileName || productType || '匹配商品图') : '',
      productLibrarySource: hasProduct
    };
  });
}

function applyBatchInputModeToHotspots(testCase, hotspots) {
  const presets = buildBatchPointPresets(testCase);
  const useImages = batchInputModeUsesImages(testCase?.inputMode);
  const useText = batchInputModeUsesText(testCase?.inputMode);
  return (hotspots || []).map((hotspot, index) => {
    const preset = presets[index] || {};
    const nextHotspot = { ...hotspot };
    if (!useImages) {
      nextHotspot.productUrl = '';
      nextHotspot.productName = '';
      nextHotspot.productBlob = null;
      nextHotspot.productLibrarySource = false;
    } else if (!nextHotspot.productUrl && preset.productUrl) {
      nextHotspot.productUrl = preset.productUrl;
      nextHotspot.productName = preset.productName;
      nextHotspot.productBlob = null;
      nextHotspot.productLibrarySource = preset.productLibrarySource;
    }
    if (!useText) {
      nextHotspot.productText = '';
    } else if (!nextHotspot.productText?.trim() && preset.productText) {
      nextHotspot.productText = preset.productText;
    }
    if (
      (!nextHotspot.prompt || nextHotspot.prompt === '在此处加入希望生成或替换的内容')
      && preset.prompt
    ) {
      nextHotspot.prompt = preset.prompt;
    }
    return nextHotspot;
  });
}

function openBatchCaseForPointing(testCase) {
  const baseline = testCase?.baseline;
  if (!baseline?.sourceUrl) {
    els.batchRunHint.textContent = (testCase?.id || '当前用例') + ' 尚未匹配到可读取的原图。';
    return;
  }
  state.batch.activeCaseId = testCase.id;
  state.batch.baseline = baseline;
  state.agentMode = 'platform';
  state.sourceUrl = baseline.sourceUrl;
  state.sourceName = baseline.sourceName || testCase.id + ' 原图';
  state.batch.pointingCaseId = testCase.id;
  state.batch.pointPresets = buildBatchPointPresets(testCase);
  state.hotspots = applyBatchInputModeToHotspots(testCase, baseline.hotspots || []);
  state.nextHotspotId = state.hotspots.reduce(
    (nextId, hotspot) => Math.max(nextId, Number(hotspot.id) + 1 || 1),
    1
  );
  state.selectedHotspotId = state.hotspots[0]?.id || null;
  state.uploadTargetHotspotId = null;
  state.selectedRoomType = testCase.roomType || baseline.roomType || '';
  els.sourceImage.src = baseline.sourceUrl;
  els.promptInput.value = baseline.prompt || '';
  els.negativeInput.value = baseline.negativePrompt || els.negativeInput.value;
  if (testCase.imageModelId) els.imageModelInput.value = testCase.imageModelId;
  const style = state.styleLibrary.find((item) => getStyleKey(item) === testCase.styleKey);
  if (style) setSelectedStyle(style);
  selectSceneMode(testCase.sceneMode || baseline.sceneMode || 'rough_shell', false);
  document.querySelectorAll('.room-type-button').forEach((button) => {
    const selected = button.dataset.roomType === state.selectedRoomType;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  renderAgentMode();
  renderHotspots();
  updatePromptPreview();
  window.location.hash = '#workspace';
  const presetProductCount = state.batch.pointPresets.filter((item) => item.productUrl).length;
  log(
    '已载入 ' + testCase.id + ' 原图：' + state.sourceName
    + '。已准备 ' + state.batch.pointPresets.length + ' 个商品类型'
    + (presetProductCount ? '和 ' + presetProductCount + ' 张商品图' : '')
    + '，请按顺序点击点位。',
    'success'
  );
}

function renderBatchProgress() {
  const tasks = state.batch.tasks;
  const completed = tasks.filter((task) => task.status === 'success' || task.status === 'failed').length;
  const success = tasks.filter((task) => task.status === 'success').length;
  const failed = tasks.filter((task) => task.status === 'failed').length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  els.batchTaskCount.textContent = tasks.length + ' 项';
  els.batchProgressBar.style.width = progress + '%';
  els.batchProgressText.textContent = tasks.length
    ? completed + ' / ' + tasks.length + ' 已完成'
    : '等待创建任务';
  const elapsed = state.batch.startedAt
    ? Date.now() - state.batch.startedAt
    : tasks.reduce((total, task) => total + (task.durationMs || 0), 0);
  els.batchElapsedText.textContent = '总耗时 ' + formatBatchDuration(elapsed);
  els.batchSuccessCount.textContent = '完成 ' + success;
  els.batchFailureCount.textContent = '失败 ' + failed;
  const ratedTasks = tasks.filter((task) => task.rating);
  const usableTasks = ratedTasks.filter((task) => task.rating === 'pass' || task.rating === 'usable');
  els.batchReviewPassRate.textContent = ratedTasks.length
    ? '可用率 ' + (usableTasks.length / ratedTasks.length * 100).toFixed(1) + '%'
    : '可用率 --';
  els.runBatchQueue.disabled = !tasks.length || state.batch.running || !tasks.some((task) => task.status === 'pending');
  els.pauseBatchQueue.disabled = !state.batch.running;
  els.stopBatchQueue.disabled = !state.batch.running;
  els.retryBatchFailures.disabled = state.batch.running || !failed;
  els.pauseBatchQueue.textContent = state.batch.paused ? '继续' : '暂停';
  els.batchIdLabel.textContent = state.batch.id || '未创建批次';
}

function getFilteredBatchReviewTasks() {
  const query = state.batch.reviewSearch.trim().toLowerCase();
  return state.batch.tasks.filter((task) => {
    const matchesStatus = !state.batch.reviewFilter || task.status === state.batch.reviewFilter;
    const searchable = [
      task.id,
      task.caseId,
      task.roomType,
      task.styleName,
      task.productCategory,
      task.modelLabel,
      task.fusionModelLabel
    ].filter(Boolean).join(' ').toLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });
}

function getBatchReviewSourceUrl(task) {
  const baseline = task?.baseline;
  if (baseline?.sourceUrl) return baseline.sourceUrl;
  return task?.caseId ? '/api/batch-source?caseId=' + encodeURIComponent(task.caseId) : '';
}

function setBatchReviewImage(image, empty, url, emptyText) {
  image.hidden = !url;
  empty.hidden = Boolean(url);
  empty.textContent = emptyText;
  if (url && image.src !== new URL(url, window.location.href).href) image.src = url;
}

function renderBatchReviewReferences(task) {
  els.batchReviewReferences.innerHTML = '';
  const hotspots = task?.baseline?.hotspots || [];
  if (!hotspots.length) {
    els.batchReviewReferences.textContent = '暂无点位输入';
    return;
  }
  hotspots.forEach((hotspot, index) => {
    const item = document.createElement('article');
    item.className = 'batch-review-reference';
    if (hotspot.productUrl) {
      const image = document.createElement('img');
      image.src = hotspot.productUrl;
      image.alt = hotspot.productName || '位置 ' + (index + 1) + ' 商品图';
      item.appendChild(image);
    }
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = '位置 ' + (index + 1) + (hotspot.productName ? ' · ' + hotspot.productName : '');
    const requirement = document.createElement('span');
    requirement.textContent = hotspot.productText || hotspot.prompt || '自动规划';
    copy.append(title, requirement);
    item.appendChild(copy);
    els.batchReviewReferences.appendChild(item);
  });
}

function selectBatchReviewTask(taskId) {
  if (!state.batch.tasks.some((task) => task.id === taskId)) return;
  state.batch.reviewTaskId = taskId;
  renderBatchResults();
}

function moveBatchReviewSelection(offset) {
  const tasks = getFilteredBatchReviewTasks();
  if (!tasks.length) return;
  const currentIndex = Math.max(0, tasks.findIndex((task) => task.id === state.batch.reviewTaskId));
  const nextIndex = (currentIndex + offset + tasks.length) % tasks.length;
  state.batch.reviewTaskId = tasks[nextIndex].id;
  renderBatchResults();
}

function renderBatchResults() {
  const allTasks = state.batch.tasks;
  els.batchReviewSearch.value = state.batch.reviewSearch;
  els.batchReviewFilter.value = state.batch.reviewFilter;
  els.batchReviewCaseList.innerHTML = '';

  if (!allTasks.length) {
    state.batch.reviewTaskId = '';
    els.batchReviewCaseList.innerHTML = '<div class="batch-results-empty">创建任务后，这里显示测试案例。</div>';
    els.batchReviewTitle.textContent = '尚未选择案例';
    els.batchReviewPosition.textContent = '0 / 0';
    els.batchReviewMeta.textContent = '尚未选择案例';
    els.batchReviewRating.value = '';
    els.batchReviewRating.disabled = true;
    els.batchReviewReferences.textContent = '暂无输入';
    els.batchReviewPrompt.textContent = '尚未生成';
    els.batchReviewSnapshot.textContent = '{}';
    els.batchReviewResultStatus.textContent = '等待生成';
    setBatchReviewImage(els.batchReviewSourceImage, els.batchReviewSourceEmpty, '', '等待案例输入');
    setBatchReviewImage(els.batchReviewResultImage, els.batchReviewResultEmpty, '', '等待生成');
    els.batchReviewPrev.disabled = true;
    els.batchReviewNext.disabled = true;
    return;
  }

  const tasks = getFilteredBatchReviewTasks();
  if (!tasks.length) {
    state.batch.reviewTaskId = '';
    els.batchReviewCaseList.innerHTML = '<div class="batch-results-empty">没有符合筛选条件的案例</div>';
    els.batchReviewTitle.textContent = '没有匹配案例';
    els.batchReviewPosition.textContent = '0 / ' + allTasks.length;
    els.batchReviewPrev.disabled = true;
    els.batchReviewNext.disabled = true;
    return;
  }

  let selectedTask = tasks.find((task) => task.id === state.batch.reviewTaskId);
  if (!selectedTask) {
    selectedTask = tasks.find((task) => task.status === 'running')
      || tasks.find((task) => task.status === 'success')
      || tasks[0];
    state.batch.reviewTaskId = selectedTask.id;
  }

  tasks.forEach((task) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'batch-review-case ' + task.status + (task.id === selectedTask.id ? ' active' : '');
    button.dataset.reviewTaskId = task.id;
    const thumbnailUrl = task.result?.localUrl || task.result?.url || getBatchReviewSourceUrl(task);
    if (thumbnailUrl) {
      const image = document.createElement('img');
      image.src = thumbnailUrl;
      image.alt = task.caseId;
      button.appendChild(image);
    }
    const copy = document.createElement('span');
    copy.className = 'batch-review-case-copy';
    copy.innerHTML = '<strong>' + escapeHtml(task.caseId) + ' · ' + escapeHtml(task.roomType || '未指定')
      + '</strong><span>' + escapeHtml(task.productCategory || '自定义')
      + ' · ' + escapeHtml(task.styleName) + ' V' + escapeHtml(task.styleVersion)
      + '</span><small>' + escapeHtml(task.status === 'running' ? task.stage : getBatchStatusLabel(task.status))
      + (task.rating ? ' · ' + escapeHtml({ pass: '可用', usable: '基本可用', weak: '基本不可用', fail: '不可用' }[task.rating] || task.rating) : '')
      + '</small>';
    button.appendChild(copy);
    els.batchReviewCaseList.appendChild(button);
  });

  const selectedIndex = tasks.findIndex((task) => task.id === selectedTask.id);
  const sourceUrl = getBatchReviewSourceUrl(selectedTask);
  const resultUrl = selectedTask.result?.localUrl || selectedTask.result?.url || '';
  els.batchReviewTitle.textContent = selectedTask.caseId + ' · ' + (selectedTask.roomType || '空间类型未指定')
    + ' · ' + selectedTask.styleName + ' V' + selectedTask.styleVersion;
  els.batchReviewPosition.textContent = (selectedIndex + 1) + ' / ' + tasks.length;
  els.batchReviewPrev.disabled = tasks.length < 2;
  els.batchReviewNext.disabled = tasks.length < 2;
  setBatchReviewImage(els.batchReviewSourceImage, els.batchReviewSourceEmpty, sourceUrl, '原图未保存');
  setBatchReviewImage(
    els.batchReviewResultImage,
    els.batchReviewResultEmpty,
    resultUrl,
    selectedTask.status === 'failed' ? (selectedTask.errorMessage || '生成失败') : getBatchStatusLabel(selectedTask.status)
  );
  els.batchReviewResultStatus.textContent = selectedTask.status === 'running'
    ? selectedTask.stage
    : getBatchStatusLabel(selectedTask.status);
  els.batchReviewMeta.innerHTML = [
    ['空间状态', getSceneModeDefinition(selectedTask.sceneMode || selectedTask.baseline?.sceneMode).shortLabel],
    ['空间类型', selectedTask.roomType || '未指定'],
    ['风格', selectedTask.styleName + ' V' + selectedTask.styleVersion],
    ['融合链路', selectedTask.fusionModelLabel || selectedTask.fusionModelId],
    ['最终模型', selectedTask.modelLabel],
    ['本次耗时', formatBatchDuration(selectedTask.durationMs || 0)]
  ].map(([label, value]) => '<div><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong></div>').join('');
  els.batchReviewRating.disabled = false;
  els.batchReviewRating.value = selectedTask.rating || '';
  renderBatchReviewReferences(selectedTask);
  els.batchReviewPrompt.textContent = selectedTask.finalPrompt || selectedTask.fusedPrompt || '尚未生成';
  els.batchReviewSnapshot.textContent = JSON.stringify({
    taskId: selectedTask.id,
    caseId: selectedTask.caseId,
    sceneMode: selectedTask.sceneMode || selectedTask.baseline?.sceneMode,
    roomType: selectedTask.roomType || '',
    style: {
      key: selectedTask.styleKey,
      name: selectedTask.styleName,
      version: selectedTask.styleVersion
    },
    fusionWorkflow: selectedTask.fusionModelLabel || selectedTask.fusionModelId,
    imageModel: selectedTask.modelId,
    runIndex: selectedTask.runIndex,
    status: selectedTask.status,
    durationMs: selectedTask.durationMs || 0,
    points: (selectedTask.baseline?.hotspots || []).map((hotspot, index) => ({
      position: index + 1,
      x: hotspot.x,
      y: hotspot.y,
      productName: hotspot.productName || '',
      requirement: hotspot.productText || hotspot.prompt || ''
    }))
  }, null, 2);
}

function renderBatchQueue() {
  const tasks = state.batch.tasks;
  els.batchQueueList.innerHTML = '';
  if (!tasks.length) {
    els.batchQueueList.innerHTML = '<div class="batch-results-empty">暂无任务</div>';
    return;
  }
  tasks.forEach((task) => {
    const row = document.createElement('div');
    row.className = 'batch-queue-row';
    row.innerHTML = '<span class="batch-queue-id">' + escapeHtml(task.id) + '</span>'
      + '<span>' + escapeHtml(task.caseId) + ' · ' + escapeHtml(task.roomType || '空间类型未指定')
      + ' · ' + escapeHtml(task.styleName) + ' V' + escapeHtml(task.styleVersion) + '</span>'
      + '<span class="batch-queue-model">' + escapeHtml(task.fusionModelLabel || task.fusionModelId)
      + ' → ' + escapeHtml(task.modelLabel) + '</span>'
      + '<span>' + escapeHtml(task.status === 'running' ? task.stage : getBatchStatusLabel(task.status)) + '</span>'
      + '<span class="batch-queue-duration">' + formatBatchDuration(
        task.status === 'running' && task.startedAt ? Date.now() - task.startedAt : task.durationMs || 0
      ) + '</span>';
    els.batchQueueList.appendChild(row);
  });
}

function renderBatchWorkspace() {
  renderBatchCaseTable();
  renderBatchBulkStyleControl();
  renderBatchBulkProductControl();
  renderBatchBulkInputModeControl();
  renderBatchBaseline();
  renderBatchStyleOptions();
  renderBatchModelOptions();
  renderBatchProgress();
  renderBatchResults();
  renderBatchQueue();
}

async function captureCurrentBatchBaseline() {
  const activeCase = getActiveBatchCase();
  if (!activeCase) {
    els.batchRunHint.textContent = '请先在测试用例结构中选择一条用例。';
    return;
  }
  if (state.agentMode !== 'platform') {
    els.batchRunHint.textContent = '批量测试当前只支持平台风格。请先在生图工作台切换到“平台风格”。';
    window.location.hash = '#workspace';
    return;
  }
  if (!state.hotspots.length) {
    els.batchRunHint.textContent = '请先在工作台添加至少一个点位，再建立测试基准。';
    window.location.hash = '#workspace';
    return;
  }
  const activeAgent = getActiveAgentConfig();
  const workflow = DIFY_WORKFLOW_DEFINITIONS[state.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
  activeCase.fusionModelId = workflow.id;
  const baselineHotspots = applyBatchInputModeToHotspots(activeCase, state.hotspots);
  activeCase.baseline = {
    sourceUrl: state.sourceUrl,
    sourceName: state.sourceName,
    sceneMode: state.sceneMode,
    roomType: state.selectedRoomType,
    hotspots: baselineHotspots,
    prompt: els.promptInput.value,
    negativePrompt: els.negativeInput.value,
    selectedStyleKey: state.selectedStyleCode + '@' + state.selectedStyleVersion,
    selectedModelId: els.imageModelInput.value.trim(),
    agent: {
      name: activeAgent.name,
      version: activeAgent.version,
      modelId: activeAgent.modelId,
      systemPrompt: activeAgent.systemPrompt
    }
  };
  els.batchSizeSelect.value = els.sizeSelect.value;
  els.batchRunHint.textContent = activeCase.id + ' 正在保存原图、点位和商品图...';
  try {
    const storedBaseline = await serializeBatchBaseline(activeCase.baseline);
    activeCase.baseline = restoreBatchBaseline(storedBaseline);
    state.batch.baseline = activeCase.baseline;
    await persistBatchPlan();
    renderBatchWorkspace();
  } catch (error) {
    els.batchRunHint.textContent = activeCase.id + ' 已填入，但本地素材保存失败：' + error.message;
    return;
  }
  const validation = getBatchCaseValidation(activeCase);
  els.batchRunHint.textContent = validation.status === 'ready'
    ? activeCase.id + ' 已填入并保存原图、点位和商品图。继续选择下一条用例并配置工作台。'
    : activeCase.id + ' 已保存，但需要修正：' + formatBatchValidationIssues(validation)
      + '。请修改用例结构或工作台输入后重新填入。';
}

function toggleAllBatchStyles() {
  const allSelected = state.styleLibrary.length
    && state.styleLibrary.every((style) => state.batch.selectedStyleKeys.has(getStyleKey(style)));
  state.batch.selectedStyleKeys = new Set(allSelected ? [] : state.styleLibrary.map(getStyleKey));
  renderBatchStyleOptions();
}

function releaseBatchResultUrls() {
  state.batch.tasks.forEach((task) => {
    if (task.result?.localUrl?.startsWith('blob:')) URL.revokeObjectURL(task.result.localUrl);
  });
  state.batch.resultObjectUrls.forEach((url) => {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  });
  state.batch.resultObjectUrls = [];
}

function buildBatchTestQueue() {
  const includedCases = state.batch.cases.filter((testCase) => testCase.included);
  const readyCases = includedCases.filter((testCase) => getBatchCaseValidation(testCase).status === 'ready');
  if (!includedCases.length) {
    els.batchRunHint.textContent = '请至少勾选一条测试用例。';
    return;
  }
  if (readyCases.length !== includedCases.length) {
    els.batchRunHint.textContent = '仍有 ' + (includedCases.length - readyCases.length) + ' 条已勾选用例未填入或与结构不匹配。';
    return;
  }
  const invalidModelCases = readyCases.filter((testCase) => (
    !testCase.imageModelId || !state.imageModels.some((model) => model.id === testCase.imageModelId)
  ));
  if (invalidModelCases.length) {
    els.batchRunHint.textContent = '有 ' + invalidModelCases.length + ' 条用例尚未选择有效的出图模型。';
    return;
  }
  releaseBatchResultUrls();
  state.batch.id = createBatchId();
  const inputModes = [...new Set(readyCases.map((testCase) => testCase.inputMode))];
  const styleKeys = [...new Set(readyCases.map((testCase) => testCase.styleKey))];
  const uniformStyle = styleKeys.length === 1
    ? state.styleLibrary.find((style) => getStyleKey(style) === styleKeys[0])
    : null;
  const inputModeLabels = { image: '商品图', text: '文字描述', image_text: '商品图+文字' };
  state.batch.runLabel = inputModes.length === 1 && uniformStyle
    ? (inputModeLabels[inputModes[0]] || inputModes[0]) + ' × ' + uniformStyle.name + ' V' + uniformStyle.version
    : '';
  state.batch.startedAt = 0;
  state.batch.paused = false;
  state.batch.stopRequested = false;
  const repeat = Number(els.batchRepeatSelect.value);
  let taskNumber = 0;
  state.batch.tasks = readyCases.flatMap((testCase) => {
    const style = state.styleLibrary.find((item) => getStyleKey(item) === testCase.styleKey);
    const workflow = DIFY_WORKFLOW_DEFINITIONS[testCase.sceneMode] || DIFY_WORKFLOW_DEFINITIONS.rough_shell;
    const model = state.imageModels.find((item) => item.id === testCase.imageModelId);
    if (!style || !model) return [];
    return Array.from({ length: repeat }, (_, index) => {
      taskNumber += 1;
      return {
        id: state.batch.id + '-' + String(taskNumber).padStart(3, '0'),
        caseId: testCase.id,
        sceneMode: testCase.sceneMode,
        roomType: testCase.roomType || '',
        productCategory: testCase.productCategory,
        inputMode: testCase.inputMode,
        batchLabel: state.batch.runLabel,
        baseline: testCase.baseline,
        styleKey: getStyleKey(style),
        styleName: style.name,
        styleVersion: style.version,
        fusionModelId: workflow.id,
        fusionModelLabel: workflow.label,
        modelId: model.id,
        modelLabel: getModelLabel(model),
        runIndex: index + 1,
        status: 'pending',
        stage: '等待',
        startedAt: 0,
        rating: '',
        result: null,
        fusedPrompt: '',
        finalPrompt: '',
        errorMessage: '',
        durationMs: 0
      };
    });
  });
  state.batch.reviewTaskId = state.batch.tasks[0]?.id || '';
  els.batchRunHint.textContent = '已创建 ' + state.batch.tasks.length + ' 个任务。每项将使用对应测试用例的完整输入、指定风格、融合模型和最终模型。';
  renderBatchWorkspace();
}

async function applyBatchTaskContext(task) {
  const baseline = task.baseline;
  if (!baseline) throw new Error('批量测试基准不存在。');
  const hasStoredSource = baseline.sourceBlob instanceof Blob && baseline.sourceBlob.size > 0;
  let executionSourceUrl = hasStoredSource
    ? restoreBatchAssetUrl(baseline.sourceBlob)
    : (baseline.sourceUrl && !baseline.sourceUrl.startsWith('blob:') ? baseline.sourceUrl : '');
  if (!executionSourceUrl) {
    const recoveryResponse = await fetch('/api/batch-source?caseId=' + encodeURIComponent(task.caseId), {
      cache: 'no-store'
    });
    if (recoveryResponse.ok) {
      const recoveredBlob = await recoveryResponse.blob();
      if (recoveredBlob.size && recoveredBlob.type.startsWith('image/')) {
        baseline.sourceBlob = recoveredBlob;
        const encodedName = recoveryResponse.headers.get('x-batch-source-name') || '';
        if (encodedName) {
          try {
            baseline.sourceName = decodeURIComponent(encodedName);
          } catch {
            baseline.sourceName = encodedName;
          }
        }
        executionSourceUrl = restoreBatchAssetUrl(recoveredBlob);
        baseline.sourceUrl = executionSourceUrl;
        await persistBatchPlan();
      }
    }
  }
  if (!executionSourceUrl) throw new Error('当前用例没有可读取的空房图，请重新填入该用例。');
  state.agentMode = 'platform';
  state.sceneMode = task.sceneMode || baseline.sceneMode;
  state.selectedRoomType = task.roomType ?? baseline.roomType ?? '';
  state.hotspots = baseline.hotspots.map((hotspot) => ({
    ...hotspot,
    productUrl: restoreBatchAssetUrl(hotspot.productBlob, hotspot.productUrl)
  }));
  state.sourceUrl = executionSourceUrl;
  state.sourceName = baseline.sourceName;
  const activeFusionAgent = state.fusionAgents[state.sceneMode];
  if (activeFusionAgent) {
    activeFusionAgent.name = baseline.agent.name;
    activeFusionAgent.version = baseline.agent.version;
    activeFusionAgent.modelId = task.fusionModelId;
    activeFusionAgent.systemPrompt = baseline.agent.systemPrompt;
  }
  state.selectedFusionAgentModel = task.fusionModelId;
  syncActiveFusionAgentState();
  const style = state.styleLibrary.find((item) => getStyleKey(item) === task.styleKey);
  if (!style) throw new Error('风格已不在当前上架列表：' + task.styleName);
  setSelectedStyle(style);
  els.promptInput.value = baseline.prompt;
  els.negativeInput.value = baseline.negativePrompt;
  els.imageModelInput.value = task.modelId;
  els.sizeSelect.value = els.batchSizeSelect.value;
  els.countSelect.value = '1';
  if (els.sourceImage.src !== new URL(executionSourceUrl, window.location.href).href) {
    els.sourceImage.src = executionSourceUrl;
  }
  await ensureSourceImageReady();
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
}

function captureWorkspaceBeforeBatch() {
  return {
    agentMode: state.agentMode,
    sceneMode: state.sceneMode,
    selectedRoomType: state.selectedRoomType,
    hotspots: state.hotspots.map((hotspot) => ({ ...hotspot })),
    nextHotspotId: state.nextHotspotId,
    selectedHotspotId: state.selectedHotspotId,
    sourceUrl: state.sourceUrl,
    sourceName: state.sourceName,
    prompt: els.promptInput.value,
    negativePrompt: els.negativeInput.value,
    imageModelId: els.imageModelInput.value,
    size: els.sizeSelect.value,
    count: els.countSelect.value,
    selectedStyleKey: state.selectedStyleCode + '@' + state.selectedStyleVersion
  };
}

function restoreWorkspaceAfterBatch(snapshot) {
  if (!snapshot) return;
  state.agentMode = snapshot.agentMode;
  state.sceneMode = snapshot.sceneMode;
  state.selectedRoomType = snapshot.selectedRoomType;
  state.hotspots = snapshot.hotspots.map((hotspot) => ({ ...hotspot }));
  state.nextHotspotId = snapshot.nextHotspotId;
  state.selectedHotspotId = snapshot.selectedHotspotId;
  state.sourceUrl = snapshot.sourceUrl;
  state.sourceName = snapshot.sourceName;
  els.sourceImage.src = snapshot.sourceUrl;
  els.promptInput.value = snapshot.prompt;
  els.negativeInput.value = snapshot.negativePrompt;
  els.imageModelInput.value = snapshot.imageModelId;
  els.sizeSelect.value = snapshot.size;
  els.countSelect.value = snapshot.count;
  const style = state.styleLibrary.find((item) => getStyleKey(item) === snapshot.selectedStyleKey);
  if (style) setSelectedStyle(style);
  selectSceneMode(snapshot.sceneMode, false);
  renderAgentMode();
  renderHotspots();
  updatePromptPreview();
}

async function executeBatchTask(task) {
  const startedAt = Date.now();
  let capturedInputs = null;
  task.startedAt = startedAt;
  task.status = 'running';
  task.stage = '准备输入';
  task.errorMessage = '';
  renderBatchWorkspace();
  try {
    await applyBatchTaskContext(task);
    capturedInputs = await captureGenerationInputs();
    const annotatedSceneUrl = (await buildSceneCanvas(true)).toDataURL('image/jpeg', 0.88);
    task.stage = '方案理解';
    renderBatchWorkspace();
    const fusionOutput = await runFusionAgent(annotatedSceneUrl, {
      allowFallback: false,
      timeoutMs: BATCH_FUSION_REQUEST_TIMEOUT_MS
    });
    state.fusedPrompt = fusionOutput.raw;
    task.fusedPrompt = fusionOutput.raw;
    task.stage = '最终出图';
    renderBatchWorkspace();
    const finalResult = await runFinalImageModel(fusionOutput);
    task.finalPrompt = state.finalPrompt || fusionOutput.finalPrompt || '';
    task.stage = '缓存结果';
    renderBatchWorkspace();
    const cachedResults = await cacheGeneratedResults(
      finalResult.images.map((url) => ({
        url,
        label: finalResult.mode + ' · ' + task.modelLabel
      }))
    );
    task.result = cachedResults[0] || null;
    if (task.result?.localUrl) state.batch.resultObjectUrls.push(task.result.localUrl);
    task.status = 'success';
    task.stage = '完成';
    task.durationMs = Date.now() - startedAt;
    const timings = {
      totalMs: task.durationMs,
      annotateMs: 0,
      fusionMs: 0,
      renderMs: 0
    };
    renderBatchWorkspace();
    saveBatchHistoryInBackground({
      status: 'success',
      results: cachedResults,
      timings,
      batchContext: {
        batchId: state.batch.id,
        taskId: task.id,
        caseId: task.caseId,
        runIndex: task.runIndex,
        rating: task.rating,
        batchLabel: task.batchLabel,
        inputMode: task.inputMode
      },
      capturedInputs,
      deferReload: true
    });
  } catch (error) {
    task.status = 'failed';
    task.stage = '失败';
    task.errorMessage = error.message;
    task.durationMs = Date.now() - startedAt;
    renderBatchWorkspace();
    saveBatchHistoryInBackground({
      status: 'failed',
      errorMessage: error.message,
      timings: { totalMs: task.durationMs, failedStage: 'batch' },
      batchContext: {
        batchId: state.batch.id,
        taskId: task.id,
        caseId: task.caseId,
        runIndex: task.runIndex,
        rating: task.rating,
        batchLabel: task.batchLabel,
        inputMode: task.inputMode
      },
      capturedInputs,
      deferReload: true
    });
  }
  renderBatchWorkspace();
}

async function runBatchTestQueue() {
  if (state.batch.running) return;
  if (!state.batch.tasks.some((task) => task.status === 'pending')) return;
  if (!getConfig().apiKey) {
    els.batchRunHint.textContent = '请先在生图工作台填写 API Key，再开始批量测试。';
    window.location.hash = '#workspace';
    return;
  }
  state.batch.running = true;
  state.batch.paused = false;
  state.batch.stopRequested = false;
  state.batch.startedAt = Date.now();
  state.batch.workspaceSnapshot = captureWorkspaceBeforeBatch();
  const elapsedTimer = window.setInterval(renderBatchProgress, 1000);
  renderBatchWorkspace();
  try {
    els.batchRunHint.textContent = '正在同步模型列表并准备批量任务...';
    try {
      await syncExternalModelsForGeneration();
    } catch (error) {
      els.batchRunHint.textContent = '模型列表同步失败，将使用当前已选模型继续：' + error.message;
    }
    for (const task of state.batch.tasks) {
      if (state.batch.stopRequested) break;
      while (state.batch.paused && !state.batch.stopRequested) {
        await wait(250);
      }
      if (state.batch.stopRequested) break;
      if (task.status !== 'pending') continue;
      els.batchRunHint.textContent = '正在执行 ' + task.id + ' · ' + task.styleName
        + ' · ' + task.fusionModelLabel + ' → ' + task.modelLabel;
      await executeBatchTask(task);
    }
    if (state.batch.stopRequested) {
      state.batch.tasks.forEach((task) => {
        if (task.status === 'pending') task.status = 'stopped';
      });
      els.batchRunHint.textContent = '批次已停止；已完成的结果和记录仍然保留。';
    } else {
      const failed = state.batch.tasks.filter((task) => task.status === 'failed').length;
      els.batchRunHint.textContent = failed
        ? '批次执行完成，其中 ' + failed + ' 项失败，可点击“重试失败项”。'
        : '批次执行完成，结果已写入生成记录。';
    }
  } finally {
    window.clearInterval(elapsedTimer);
    state.batch.running = false;
    state.batch.paused = false;
    state.batch.startedAt = 0;
    restoreWorkspaceAfterBatch(state.batch.workspaceSnapshot);
    state.batch.workspaceSnapshot = null;
    await loadGenerationHistory();
    renderBatchWorkspace();
  }
}

function toggleBatchPause() {
  if (!state.batch.running) return;
  state.batch.paused = !state.batch.paused;
  els.batchRunHint.textContent = state.batch.paused
    ? '将在当前任务完成后暂停队列。'
    : '队列已继续执行。';
  renderBatchProgress();
}

function stopBatchQueue() {
  if (!state.batch.running) return;
  state.batch.stopRequested = true;
  state.batch.paused = false;
  els.batchRunHint.textContent = '将在当前任务完成后停止队列。';
  renderBatchProgress();
}

function retryBatchFailures() {
  state.batch.tasks.forEach((task) => {
    if (task.status === 'failed' || task.status === 'stopped') {
      task.status = 'pending';
      task.stage = '等待';
      task.startedAt = 0;
      task.errorMessage = '';
      task.durationMs = 0;
    }
  });
  els.batchRunHint.textContent = '失败和停止的任务已重新加入队列。';
  renderBatchWorkspace();
  void runBatchTestQueue();
}

async function testConnection() {
  setBusy(true); log('正在测试 /models 连接...');
  try {
    const data = await apiFetch('/models');
    const models = extractModelList(data);
    if (!models.length) throw new Error('接口已响应，但没有返回模型列表。请确认 API Base URL 和 Key 权限。');
    const external = applyExternalModels(models);
    log('连接成功，发现 ' + models.length + ' 个模型；已同步 ' + external.textModels.length + ' 个融合模型和 ' + external.imageModels.length + ' 个生图模型。', 'success');
  }
  catch (error) { log(error.message, 'error'); } finally { setBusy(false); }
}

function resetDemo() {
  releaseGeneratedResultUrls();
  state.hotspots = [{ id: 1, x: 27, y: 31, prompt: '在这个位置布置符合整体风格的主沙发', productUrl: '', productName: '', productText: '' }, { id: 2, x: 72, y: 33, prompt: '在这个位置布置与主沙发协调的收纳或展示家具', productUrl: '', productName: '', productText: '' }];
  state.nextHotspotId = 3; state.selectedHotspotId = 1; state.uploadTargetHotspotId = null; state.selectedRoomType = ''; state.results = []; state.fusedPrompt = ''; state.finalPrompt = ''; state.finalPromptMode = ''; state.promptTab = 'composed'; state.batch.pointingCaseId = ''; state.batch.pointPresets = [];
  if (state.styleReferenceUrl.startsWith('blob:')) URL.revokeObjectURL(state.styleReferenceUrl);
  state.styleReferenceUrl = '';
  state.styleReferenceName = '';
  els.styleReferenceInput.value = '';
  if (state.styleLibrary.length) setSelectedStyle(state.styleLibrary[0]);
  state.sourceUrl = 'assets/rough-room.svg'; state.sourceName = '演示空房图'; els.sourceImage.src = state.sourceUrl; els.promptInput.value = ''; els.negativeInput.value = 'low quality, distorted structure, changed doors or windows, changed camera, displaced furniture, substituted products, people, construction debris, trash, tools, watermark';
  document.querySelectorAll('.room-type-button').forEach((button) => {
    button.classList.remove('selected');
    button.setAttribute('aria-pressed', 'false');
  });
  selectSceneMode('rough_shell', false);
  if (state.agentModels.length) renderAgentModels();
  if (state.styleLibrary.length) renderStyleLibrary();
  renderStyleReference();
  resetPipeline(); renderHotspots(); renderResults(); log('演示已重置。');
}

function handleImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { log('请选择图片文件。', 'error'); return; }
  const url = URL.createObjectURL(file); if (state.sourceUrl.startsWith('blob:')) URL.revokeObjectURL(state.sourceUrl);
  state.batch.pointingCaseId = '';
  state.batch.pointPresets = [];
  state.sourceUrl = url; state.sourceName = file.name; els.sourceImage.src = url; log('已载入本地图片：' + file.name, 'success');
}

function clearStyleReference() {
  if (state.styleReferenceUrl.startsWith('blob:')) URL.revokeObjectURL(state.styleReferenceUrl);
  state.styleReferenceUrl = '';
  state.styleReferenceName = '';
  els.styleReferenceInput.value = '';
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
  renderAgentMode();
  updatePromptPreview();
  log('已移除智能默认风格参考图，默认 Agent 将自主判断风格。', 'success');
}

function handleStyleReferenceImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    log('风格参考图必须是图片文件。', 'error');
    return;
  }
  if (state.styleReferenceUrl.startsWith('blob:')) URL.revokeObjectURL(state.styleReferenceUrl);
  state.styleReferenceUrl = URL.createObjectURL(file);
  state.styleReferenceName = file.name;
  state.fusedPrompt = '';
  state.finalPrompt = '';
  state.finalPromptMode = '';
  renderAgentMode();
  updatePromptPreview();
  log('已上传智能默认风格参考图：' + file.name + '。该图将替代 Style DNA。', 'success');
}

function handleProductImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { log('请选择商品图片文件。', 'error'); return; }
  const hotspot = state.hotspots.find((entry) => entry.id === state.uploadTargetHotspotId);
  if (!hotspot) { log('请先点击场景图中的一个编号。', 'error'); return; }
  if (hotspot.productUrl?.startsWith('blob:')) URL.revokeObjectURL(hotspot.productUrl);
  hotspot.productUrl = URL.createObjectURL(file);
  hotspot.productName = file.name;
  state.selectedHotspotId = hotspot.id;
  state.uploadTargetHotspotId = null;
  renderHotspots();
  log('位置 ' + (state.hotspots.indexOf(hotspot) + 1) + ' 已上传商品图：' + file.name, 'success');
}

els.sourceFrame.addEventListener('click', addHotspot);
els.sourceImage.addEventListener('load', updateSourceImagePresentation);
els.promptTabs?.addEventListener('click', (event) => {
  const tab = event.target.closest('.prompt-tab');
  if (tab) selectPromptTab(tab.dataset.promptTab);
});
els.copyPrompt?.addEventListener('click', copyPromptSnapshot);
els.togglePromptInspector?.addEventListener('click', () => {
  const collapsed = els.promptInspector.classList.toggle('collapsed');
  els.togglePromptInspector.textContent = collapsed ? '展开' : '收起';
  els.togglePromptInspector.setAttribute('aria-expanded', String(!collapsed));
});
els.wrapPromptToggle?.addEventListener('click', () => {
  const nowrap = els.promptExposed.classList.toggle('nowrap');
  els.wrapPromptToggle.setAttribute('aria-pressed', String(!nowrap));
});
els.uploadButton.addEventListener('click', () => els.imageInput.click());
els.uploadDropzone.addEventListener('click', () => els.imageInput.click());
els.sceneUploadButton.addEventListener('click', () => els.imageInput.click());
els.uploadDropzone.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') els.imageInput.click(); });
els.imageInput.addEventListener('change', (event) => handleImage(event.target.files[0]));
els.productImageInput.addEventListener('change', (event) => handleProductImage(event.target.files[0]));
els.styleReferenceDropzone.addEventListener('click', () => els.styleReferenceInput.click());
els.replaceStyleReference.addEventListener('click', () => els.styleReferenceInput.click());
els.clearStyleReference.addEventListener('click', clearStyleReference);
els.styleReferenceInput.addEventListener('change', (event) => {
  handleStyleReferenceImage(event.target.files[0]);
  event.target.value = '';
});
els.clearHotspots.addEventListener('click', () => { state.hotspots = []; state.selectedHotspotId = null; renderHotspots(); });
els.taskSelect.addEventListener('change', (event) => selectSceneMode(event.target.value));
els.roomTypeGrid.addEventListener('click', (event) => { const button = event.target.closest('.room-type-button'); if (button) selectRoomType(button); });
els.agentModeSelector.addEventListener('click', (event) => {
  const button = event.target.closest('.agent-mode-button');
  if (button) selectAgentMode(button.dataset.agentMode);
});
els.agentModelSelect.addEventListener('change', (event) => selectAgentModel(event.target.value));
els.fusionAgentModelSelect.addEventListener('change', (event) => selectFusionAgentModel(event.target.value));
els.agentPromptInput.addEventListener('input', () => editAgentPrompt('agent'));
els.fusionAgentPromptInput.addEventListener('input', () => editAgentPrompt('fusion'));
els.resetAgentPrompt.addEventListener('click', () => resetAgentPrompt('agent'));
els.resetFusionAgentPrompt.addEventListener('click', () => resetAgentPrompt('fusion'));
els.saveAgentSettings.addEventListener('click', saveAgentSettings);
els.refreshAgentModels.addEventListener('click', () => loadAgentConfig(true));
els.imageModelSelect.addEventListener('change', (event) => selectImageModel(event.target.value));
els.refreshImageModels.addEventListener('click', () => loadImageModels(true));
els.styleGrid.addEventListener('click', (event) => { const button = event.target.closest('.style-card'); if (button) selectStyle(button); });
els.promptInput.addEventListener('input', updatePromptPreview); els.negativeInput.addEventListener('input', updatePromptPreview); els.apiKeyInput.addEventListener('input', updateConnectionStatus); els.imageModelInput.addEventListener('input', syncModelChoice);
els.saveConfig.addEventListener('click', saveConfig); els.testConnection.addEventListener('click', testConnection); els.polishPrompt.addEventListener('click', polishPrompt); els.generateButton.addEventListener('click', generateWithApi); els.demoButton.addEventListener('click', generateDemo); els.resetDemo.addEventListener('click', resetDemo); els.clearResults.addEventListener('click', () => { releaseGeneratedResultUrls(); state.results = []; renderResults(); log('结果区已清空。'); }); els.fitCanvas.addEventListener('click', () => els.sourceFrame.animate([{ transform: 'scale(.98)' }, { transform: 'scale(1)' }], { duration: 220 }));
els.refreshHistory.addEventListener('click', () => {
  state.historyDiskArchivesHydrated = false;
  void loadGenerationHistory();
});
els.historyRoomFilter.addEventListener('change', (event) => updateHistoryFilterState('roomType', event.target.value));
els.historyStyleFilter.addEventListener('change', (event) => updateHistoryFilterState('styleLabel', event.target.value));
els.historyPromptBatchFilter.addEventListener('change', (event) => updateHistoryFilterState('promptBatchId', event.target.value));
els.clearHistoryFilters.addEventListener('click', () => {
  state.historyFilters = { roomType: '', styleLabel: '', promptBatchId: '' };
  els.historyRoomFilter.value = '';
  els.historyStyleFilter.value = '';
  els.historyPromptBatchFilter.value = '';
  renderGenerationHistory();
});
els.historyList.addEventListener('click', (event) => {
  const mergeButton = event.target.closest('[data-history-batch-merge-source]');
  if (mergeButton) {
    event.preventDefault();
    event.stopPropagation();
    const sourceBatchId = mergeButton.dataset.historyBatchMergeSource;
    const targetBatchId = mergeButton.dataset.historyBatchMergeTarget;
    mergeButton.disabled = true;
    mergeButton.textContent = '合并中';
    mergeHistoryBatches(targetBatchId, sourceBatchId).then((result) => {
      log(
        '已将批次 ' + result.sourceBatchId + ' 的 ' + result.movedCount
          + ' 条记录合并到 ' + result.targetBatchId
          + '，合计 ' + result.uniqueCaseCount + ' 个用例。',
        'success'
      );
    }).catch((error) => {
      log('批次合并失败：' + error.message, 'error');
      mergeButton.disabled = false;
      mergeButton.textContent = '重试合并';
    });
    return;
  }
  const correctionButton = event.target.closest('[data-history-batch-corrections]');
  if (correctionButton) {
    event.preventDefault();
    event.stopPropagation();
    const targetBatchId = correctionButton.dataset.historyBatchCorrections;
    const correctionMap = getHistoryBatchCorrectionMap(targetBatchId);
    correctionButton.disabled = true;
    correctionButton.textContent = '应用中';
    replaceHistoryBatchCases(targetBatchId, correctionMap).catch((error) => {
      log('批次更正应用失败：' + error.message, 'error');
      correctionButton.disabled = false;
      correctionButton.textContent = '重试应用更正';
    });
    return;
  }
  const archiveButton = event.target.closest('[data-history-batch-archive]');
  if (archiveButton) {
    event.preventDefault();
    event.stopPropagation();
    archiveButton.disabled = true;
    archiveButton.textContent = '存档中';
    void archiveHistoryBatch(archiveButton.dataset.historyBatchArchive);
    return;
  }
  const deleteButton = event.target.closest('[data-history-batch-delete]');
  if (deleteButton) {
    event.preventDefault();
    event.stopPropagation();
    deleteButton.disabled = true;
    deleteButton.textContent = '删除中';
    void deleteHistoryBatch(deleteButton.dataset.historyBatchDelete).finally(() => {
      if (deleteButton.isConnected) {
        deleteButton.disabled = false;
        deleteButton.textContent = '删除';
      }
    });
    return;
  }
  const recordButton = event.target.closest('[data-history-record-id]');
  if (recordButton) {
    const groupDetails = recordButton.closest('.history-batch-group');
    if (groupDetails?.open && recordButton.dataset.historyBatchId) {
      state.historyExpandedBatchIds.add(recordButton.dataset.historyBatchId);
    }
    state.historyBatchSelections[recordButton.dataset.historyBatchId] = recordButton.dataset.historyRecordId;
    renderHistoryPreservingPageScroll();
    return;
  }
  const moveButton = event.target.closest('[data-history-batch-move]');
  if (moveButton) {
    moveHistoryBatchSelection(moveButton.dataset.historyBatchId, Number(moveButton.dataset.historyBatchMove));
  }
});
els.historyList.addEventListener('toggle', (event) => {
  const details = event.target.closest?.('.history-batch-group');
  const batchId = details?.dataset.historyBatchId;
  if (!details || !batchId) return;
  if (details.open) state.historyExpandedBatchIds.add(batchId);
  else state.historyExpandedBatchIds.delete(batchId);
}, true);
els.historyList.addEventListener('change', (event) => {
  const select = event.target.closest('[data-history-rating-record-id]');
  if (!select) return;
  const record = state.history.find((item) => item.id === select.dataset.historyRatingRecordId);
  if (!record) return;
  record.testRating = select.value;
  openHistoryDatabase().then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction(HISTORY_STORE_NAME, 'readwrite');
    transaction.objectStore(HISTORY_STORE_NAME).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('批量评价保存失败。'));
    transaction.onabort = () => reject(transaction.error || new Error('批量评价保存被中断。'));
  })).catch((error) => console.warn('批量评价未能保存。', error));
  renderGenerationHistory();
});
els.batchPlanPreset.addEventListener('change', (event) => resizeBatchPlan(event.target.value));
els.createBatchPlan.addEventListener('click', () => initializeBatchPlan(els.batchPlanPreset.value));
els.restoreBatchFromHistory.addEventListener('click', () => void restoreBatchCasesFromHistory());
els.autoMatchBatchProducts.addEventListener('click', () => void autoMatchBatchProductImages());
els.saveFixedBatchPlan.addEventListener('click', () => void saveFixedBatchPlanSnapshot());
els.restoreFixedBatchPlan.addEventListener('click', () => void restoreFixedBatchPlanSnapshot());
els.batchSelectAll.addEventListener('change', (event) => {
  const included = event.target.checked;
  state.batch.cases.forEach((testCase) => {
    testCase.included = included;
  });
  state.batch.tasks = [];
  state.batch.id = '';
  state.batch.reviewTaskId = '';
  renderBatchWorkspace();
  scheduleBatchPlanPersistence(0);
  els.batchRunHint.textContent = included
    ? '已全选 ' + state.batch.cases.length + ' 条测试用例。'
    : '已取消全部测试用例。';
});
els.batchBulkStyleSelect.addEventListener('change', (event) => {
  state.batch.bulkStyleKey = event.target.value;
  els.applyBatchBulkStyle.disabled = !event.target.value
    || !state.batch.cases.some((testCase) => testCase.included)
    || state.batch.running;
});
els.applyBatchBulkStyle.addEventListener('click', applyBatchBulkStyle);
els.batchBulkProductCategory.addEventListener('input', (event) => {
  state.batch.bulkProductCategory = event.target.value;
  els.applyBatchBulkProductCategory.disabled = state.batch.running
    || !state.batch.cases.some((testCase) => testCase.included)
    || !event.target.value.trim();
});
els.applyBatchBulkProductCategory.addEventListener('click', applyBatchBulkProductCategory);
els.batchBulkInputMode.addEventListener('change', (event) => {
  state.batch.bulkInputMode = event.target.value;
  els.applyBatchBulkInputMode.disabled = state.batch.running
    || !state.batch.cases.some((testCase) => testCase.included)
    || !event.target.value;
});
els.applyBatchBulkInputMode.addEventListener('click', applyBatchBulkInputMode);
els.batchCaseTableBody.addEventListener('click', (event) => {
  const row = event.target.closest('[data-batch-case-id]');
  if (!row) return;
  if (event.target.closest('[data-action="open-case-source"]')) {
    const testCase = state.batch.cases.find((item) => item.id === row.dataset.batchCaseId);
    if (testCase) openBatchCaseForPointing(testCase);
    return;
  }
  if (event.target.closest('[data-action="select-case"]')) {
    state.batch.activeCaseId = row.dataset.batchCaseId;
    renderBatchWorkspace();
    updateActiveBatchValidationHint();
  }
});
els.batchCaseTableBody.addEventListener('change', (event) => {
  const row = event.target.closest('[data-batch-case-id]');
  const field = event.target.dataset.caseField;
  if (!row || !field) return;
  const testCase = state.batch.cases.find((item) => item.id === row.dataset.batchCaseId);
  if (!testCase) return;
  if (field === 'manualProduct') {
    updateBatchManualProduct(testCase, event.target.dataset.productPoint, event.target.value);
    return;
  }
  if (field === 'included') testCase.included = event.target.checked;
  else if (field === 'pointCount') {
    testCase.pointCount = Number(event.target.value);
    testCase.autoMatchedProducts = (testCase.autoMatchedProducts || []).slice(0, testCase.pointCount);
    if (testCase.baseline) {
      testCase.baseline.hotspots = (testCase.baseline.hotspots || []).slice(0, testCase.pointCount);
    }
  }
  else if (field === 'roomType') {
    testCase.roomType = event.target.value;
    if (testCase.baseline) testCase.baseline.roomType = testCase.roomType;
  }
  else if (field === 'inputMode') {
    testCase.inputMode = event.target.value;
    if (testCase.baseline) {
      testCase.baseline.hotspots = applyBatchInputModeToHotspots(
        testCase,
        testCase.baseline.hotspots || []
      );
    }
  } else testCase[field] = event.target.value;
  renderBatchWorkspace();
  updateActiveBatchValidationHint();
  scheduleBatchPlanPersistence();
});
els.batchCaseTableBody.addEventListener('input', (event) => {
  const row = event.target.closest('[data-batch-case-id]');
  if (!row || event.target.dataset.caseField !== 'productCategory') return;
  const testCase = state.batch.cases.find((item) => item.id === row.dataset.batchCaseId);
  if (testCase) {
    testCase.productCategory = event.target.value;
    testCase.autoMatchedProducts = [];
    if (testCase.baseline) {
      testCase.baseline.hotspots = applyBatchInputModeToHotspots(
        testCase,
        testCase.baseline.hotspots || []
      );
    }
    scheduleBatchPlanPersistence();
  }
});
els.captureBatchBaseline.addEventListener('click', captureCurrentBatchBaseline);
els.captureBatchBaselineQuick.addEventListener('click', captureCurrentBatchBaseline);
els.selectAllBatchStyles.addEventListener('click', toggleAllBatchStyles);
els.batchStyleOptions.addEventListener('change', (event) => {
  const input = event.target.closest('input[type="checkbox"]');
  if (!input) return;
  if (input.checked) state.batch.selectedStyleKeys.add(input.value);
  else state.batch.selectedStyleKeys.delete(input.value);
  renderBatchStyleOptions();
  scheduleBatchPlanPersistence();
});
els.batchRepeatSelect.addEventListener('change', () => scheduleBatchPlanPersistence());
els.batchSizeSelect.addEventListener('change', () => scheduleBatchPlanPersistence());
els.buildBatchQueue.addEventListener('click', buildBatchTestQueue);
els.runBatchQueue.addEventListener('click', () => void runBatchTestQueue());
els.pauseBatchQueue.addEventListener('click', toggleBatchPause);
els.stopBatchQueue.addEventListener('click', stopBatchQueue);
els.retryBatchFailures.addEventListener('click', retryBatchFailures);
els.batchReviewSearch.addEventListener('input', (event) => {
  state.batch.reviewSearch = event.target.value;
  renderBatchResults();
});
els.batchReviewFilter.addEventListener('change', (event) => {
  state.batch.reviewFilter = event.target.value;
  renderBatchResults();
});
els.batchReviewCaseList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-review-task-id]');
  if (button) selectBatchReviewTask(button.dataset.reviewTaskId);
});
els.batchReviewPrev.addEventListener('click', () => moveBatchReviewSelection(-1));
els.batchReviewNext.addEventListener('click', () => moveBatchReviewSelection(1));
els.batchReviewRating.addEventListener('change', (event) => {
  const task = state.batch.tasks.find((item) => item.id === state.batch.reviewTaskId);
  if (!task) return;
  task.rating = event.target.value;
  renderBatchProgress();
  renderBatchResults();
});
window.addEventListener('hashchange', syncPageFromHash);
window.addEventListener('beforeunload', () => {
  window.clearTimeout(state.batch.persistenceTimer);
  releaseGeneratedResultUrls();
  releaseBatchResultUrls();
});

loadConfig(); loadAgentSettings(); els.taskSelect.value = state.sceneMode; els.sceneModeHint.textContent = getSceneModeDefinition().hint; renderAgentMode(); els.negativeInput.value = 'low quality, distorted structure, changed doors or windows, changed camera, displaced furniture, substituted products, people, construction debris, trash, tools, watermark'; renderImageModels(DEFAULT_IMAGE_MODELS, 'local'); initializeBatchPlan('screening20', { persist: false }); resetPipeline(); renderHotspots(); renderResults(); renderGenerationHistory(); renderBatchWorkspace(); updateSourceImagePresentation(); updatePromptPreview(); updateConnectionStatus(); syncPageFromHash(); loadAgentConfig(); loadStyleLibrary(); loadProductLibraryFiles(); loadGenerationHistory(); restoreBatchPlan().then(async () => {
  const catalogMarker = BATCH_SOURCE_CATALOG_VERSION + ':' + state.batch.cases.length;
  const forceCatalogRefresh = localStorage.getItem(BATCH_SOURCE_CATALOG_STORAGE_KEY) !== catalogMarker;
  const result = await refreshLocalBatchSourceImages({ force: forceCatalogRefresh });
  if (forceCatalogRefresh && !result.failedCount && result.refreshedCount === state.batch.cases.length) {
    localStorage.setItem(BATCH_SOURCE_CATALOG_STORAGE_KEY, catalogMarker);
  }
});
