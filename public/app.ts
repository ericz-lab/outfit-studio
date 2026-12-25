// Outfit Studio client: relative URLs only, zero external deps.

type GarmentArea = "full" | "top" | "bottom" | "outerwear";
type LookStatus = "running" | "done" | "error" | "canceled";
type ViewMode = "compare" | "result" | "split" | "original";

type LookView = {
  id: string;
  status: LookStatus;
  area: GarmentArea;
  keepBackground: boolean;
  prompt: string;
  personFile: string;
  garmentFile: string | null;
  resultFile: string | null;
  personUrl: string;
  garmentUrl: string | null;
  resultUrl: string | null;
  model: string | null;
  runtime: string | null;
  note: string | null;
  error: string | null;
  durationMs: number | null;
  createdAt: string;
  finishedAt: string | null;
};

type StatusReply = {
  ok: boolean;
  connected: boolean;
  total: number;
  done: number;
  running: number;
  active: number;
  latestModel: string | null;
};

const MAX_CLIENT_BYTES = 25 * 1024 * 1024;
const TARGET_UPLOAD_BYTES = 4.4 * 1024 * 1024;
const MAX_DIMENSION = 2048;

const MESSAGES = {
  en: {
    title: "Outfit Studio",
    brandPrefix: "Outfit ",
    brandAccent: "Studio",
    tagline: "Virtual outfit try-on powered by your Space picture model",
    badgeStyles: "Reference + Prompt",
    badgePrivacy: "Saved in your Space",
    language: "Language",
    theme_system: "Theme: system",
    theme_light: "Theme: light",
    theme_dark: "Theme: dark",
    themeNext: "click to change",
    statusReady: "{today} today · {total} looks",
    statusRunning: "{running} generating…",
    statusOffline: "Not connected to Space",
    personTitle: "Person Photo",
    personHint: "Use a clear full-body or upper-body photo. Generating sends your photos to the picture model your Space uses.",
    garmentTitle: "Clothing Reference",
    garmentHint: "Upload a garment or outfit reference photo.",
    garmentSub: "Flat-lay garment or full outfit inspiration",
    required: "Required",
    optional: "Optional",
    uploadBtn: "Upload Image",
    uploadLimit: "JPG, PNG, WEBP · up to 25 MB",
    replace: "Replace",
    clear: "Clear",
    promptTitle: "Outfit Description",
    promptHint: "Describe style, color, fabric, or refinements (optional when a reference is uploaded).",
    promptPlaceholder: "e.g. Sage green floral midi dress with relaxed tailored fit and soft natural light…",
    enterHint: "Press Enter to try on · Shift+Enter for a new line",
    areaLabel: "Garment Scope",
    area_full: "Full",
    area_top: "Top",
    area_bottom: "Bottom",
    area_outerwear: "Outer",
    keepBgLabel: "Preserve pose & background",
    keepBgHint: "Keep face, posture, lighting, and background from the original photo.",
    generateBtn: "Try On Outfit",
    generatingBtn: "Generating…",
    viewCompare: "Compare",
    viewResult: "Result",
    viewSplit: "Side-by-Side",
    viewOriginal: "Original",
    reuseAsPerson: "Style Further",
    regenerate: "Regenerate",
    download: "Download",
    deleteLook: "Delete",
    stageEmptyTitle: "Upload a person photo and describe the outfit change.",
    stageEmptySub: "Add a clothing reference photo, type a styling description, or combine both.",
    step1: "Person photo",
    step2: "Garment or prompt",
    step3: "Before / After",
    garmentRefTag: "Garment",
    draftReady: "Ready — click Try On Outfit to generate your new look.",
    runningTitle: "Tailoring your new outfit…",
    cancelRun: "Cancel",
    beforeTag: "Original",
    afterTag: "New Look",
    lookbookTitle: "Lookbook",
    lookbookEmpty: "No saved looks yet. Your try-on history will appear here.",
    newLook: "New Look",
    refFallbackLabel: "Reference outfit",
    badgeRunning: "Running",
    badgeFailed: "Failed",
    badgeCanceled: "Canceled",
    errorTitle: "Try-on failed",
    canceledTitle: "Generation canceled",
    retry: "Retry",
    reusedNotice: "Loaded generated look as person photo.",
    err_person_required: "Please upload a person photo first.",
    err_garment_or_prompt_required: "Upload a clothing reference photo or describe the outfit change.",
    err_file_too_large: "Image exceeds the 25 MB limit.",
    err_file_type: "Please choose a JPG, PNG, or WebP image.",
    err_no_image_model: "No picture model is configured for Outfit Studio yet. Open Space Settings → Models (or Gateway → Pictures) to assign one.",
    err_not_connected: "App is not connected to ai-space (SPACE_API_URL / SPACE_APP_TOKEN missing).",
    err_interrupted: "Generation was interrupted when the app restarted.",
    err_canceled: "This generation was canceled.",
    err_generic: "Could not complete request: {error}",
    deleteConfirm: "Delete this look from your lookbook?",
    sliderAria: "Before and after comparison slider",
    preset1Label: "Floral Dress",
    preset1Text: "Sage green floral sleeveless midi dress, breathable cotton-linen fabric, natural soft daylight.",
    preset2Label: "Quiet Luxury",
    preset2Text: "Oatmeal cashmere crewneck knit layered with a tailored camel wool blazer and cream pleated trousers.",
    preset3Label: "Tailored Suit",
    preset3Text: "Charcoal double-breasted tailored blazer over a crisp white silk shirt, sharp modern silhouette.",
    preset4Label: "Vintage Denim",
    preset4Text: "Relaxed washed indigo denim jacket over a clean white ribbed tee and high-waisted straight jeans.",
    preset5Label: "Urban Techwear",
    preset5Text: "Matte black structured utility windbreaker jacket with minimalist technical pockets and dark tapered cargo pants.",
    preset6Label: "Neo-Chinese",
    preset6Text: "Ivory silk-jacquard modern Chinese stand-collar blouse with delicate frog buttons and a flowing ink-grey midi skirt.",
  },
  zh: {
    title: "AI 换装",
    brandPrefix: "AI ",
    brandAccent: "换装",
    tagline: "上传人物与服装参考图，借助本 Space 画图模型一键试衣",
    badgeStyles: "参考图 + 文字描述",
    badgePrivacy: "保存在你的 Space",
    language: "语言",
    theme_system: "主题：跟随系统",
    theme_light: "主题：浅色",
    theme_dark: "主题：深色",
    themeNext: "点击切换",
    statusReady: "今日 {today} 次 · 共 {total} 套",
    statusRunning: "正在生成 {running} 套…",
    statusOffline: "未连接 Space",
    personTitle: "人物照片",
    personHint: "使用清晰的全身或上半身照片。生成时，照片会发给 Space 配置的图像模型。",
    garmentTitle: "服装参考图",
    garmentHint: "上传服装或穿搭参考图。",
    garmentSub: "支持单品平拍图或完整穿搭参考",
    required: "必选",
    optional: "可选",
    uploadBtn: "上传图片",
    uploadLimit: "支持 JPG、PNG、WEBP，最大 25 MB",
    replace: "更换",
    clear: "清除",
    promptTitle: "服装变化描述",
    promptHint: "描述想换的风格、颜色、材质或细节（上传服装参考图时可留空）。",
    promptPlaceholder: "例如：换成浅豆绿色碎花无袖连衣裙，棉麻质感，合身剪裁，自然柔和光影…",
    enterHint: "按 Enter 开始换装 · Shift+Enter 换行",
    areaLabel: "换装范围",
    area_full: "全身",
    area_top: "上装",
    area_bottom: "下装",
    area_outerwear: "外套",
    keepBgLabel: "保留原姿势与背景",
    keepBgHint: "严格保持原图人物五官、发型、姿势、光影和背景不变。",
    generateBtn: "开始换装",
    generatingBtn: "生成中…",
    viewCompare: "对比滑块",
    viewResult: "成图",
    viewSplit: "并排对比",
    viewOriginal: "原图",
    reuseAsPerson: "以此图继续换装",
    regenerate: "重新生成",
    download: "下载成图",
    deleteLook: "删除",
    stageEmptyTitle: "上传一张人物照片并描述服装变化。",
    stageEmptySub: "可上传服装参考图、输入穿搭描述，或两者结合精准试衣。",
    step1: "人物照片",
    step2: "服装图 / 描述",
    step3: "前后滑动对比",
    garmentRefTag: "服装参考",
    draftReady: "已就绪 — 点击左侧「开始换装」生成新穿搭。",
    runningTitle: "正在为您定制新穿搭…",
    cancelRun: "取消生成",
    beforeTag: "换装前",
    afterTag: "换装后",
    lookbookTitle: "历史穿搭",
    lookbookEmpty: "暂无历史记录，生成的穿搭作品会保存在这里。",
    newLook: "新建换装",
    refFallbackLabel: "参考图换装",
    badgeRunning: "生成中",
    badgeFailed: "失败",
    badgeCanceled: "已取消",
    errorTitle: "换装未成功",
    canceledTitle: "已取消生成",
    retry: "重新生成",
    reusedNotice: "已将成图载入为人物照片，可继续叠穿或微调。",
    err_person_required: "请先上传一张人物照片。",
    err_garment_or_prompt_required: "请上传服装参考图，或输入服装变化描述。",
    err_file_too_large: "图片大小超过 25 MB 上限。",
    err_file_type: "仅支持 JPG、PNG、WEBP 格式图片。",
    err_no_image_model: "本 Space 尚未为 AI 换装配置可用的画图模型。请在 Space 设置 → 模型（或网关 → 图片）中指定画图模型。",
    err_not_connected: "未连接到 ai-space（缺少 SPACE_API_URL 或 SPACE_APP_TOKEN）。",
    err_interrupted: "应用重启时中断了本次生成。",
    err_canceled: "已取消本次生成。",
    err_generic: "操作失败：{error}",
    deleteConfirm: "确定从历史穿搭中删除这套作品吗？",
    sliderAria: "换装前后对比滑块",
    preset1Label: "法式碎花裙",
    preset1Text: "浅豆绿色法式碎花无袖连衣裙，轻盈棉麻质感，自然收腰剪裁，柔和棚拍光影。",
    preset2Label: "极简老钱风",
    preset2Text: "燕麦色羊绒圆领针织衫外搭剪裁利落的驼色羊毛西装外套，配米白色高腰西装裤。",
    preset3Label: "利落商务西装",
    preset3Text: "炭灰色双排扣修身西装外套，内搭简约白色真丝衬衫，干练现代职场穿搭。",
    preset4Label: "复古牛仔休闲",
    preset4Text: "水洗复古靛蓝色牛仔夹克，内搭干净的白色罗纹短袖与高腰直筒牛仔裤。",
    preset5Label: "都市机能风",
    preset5Text: "哑光黑色立体剪裁机能防风外套，极简暗袋细节，搭配深灰锥形工装长裤。",
    preset6Label: "新中式盘扣",
    preset6Text: "象牙白提花真丝新中式立领盘扣上衣，搭配垂坠感水墨灰中长百褶裙。",
  },
} as const;

type Lang = keyof typeof MESSAGES;
type Key = keyof (typeof MESSAGES)["en"];
type Theme = "system" | "light" | "dark";

const THEME_ICONS: Record<Theme, string> = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
};

const PRESET_KEYS = [
  { label: "preset1Label", text: "preset1Text" },
  { label: "preset2Label", text: "preset2Text" },
  { label: "preset3Label", text: "preset3Text" },
  { label: "preset4Label", text: "preset4Text" },
  { label: "preset5Label", text: "preset5Text" },
  { label: "preset6Label", text: "preset6Text" },
] as const;

type ImageSlot = {
  file: File | null;
  serverFile: string | null;
  previewUrl: string;
  revokeOnClear: boolean;
  meta: string;
};

const root = document.documentElement;
const savePref = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* ignore private mode */ }
};

let lang: Lang = root.lang.startsWith("zh") ? "zh" : "en";
let theme: Theme = (root.dataset.theme as Theme | undefined) ?? "system";
if (new URLSearchParams(location.search).get("lang")) savePref("outfit-studio.lang", lang);

const t = (key: Key, vars: Record<string, string | number> = {}) =>
  MESSAGES[lang][key].replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

// State
let statusInfo: StatusReply = { ok: true, connected: true, total: 0, done: 0, running: 0, active: 0, latestModel: null };
let looks: LookView[] = [];
let selectedLookId: string | null = null;
let viewMode: ViewMode = "compare";
let comparePercent = 50;
let area: GarmentArea = "full";
let submitting = false;
let personSlot: ImageSlot | null = null;
let garmentSlot: ImageSlot | null = null;
let pollHandle: number | null = null;
let timerHandle: number | null = null;
let formErrorKey: Key | null = null;
let formErrorRaw = "";

// DOM references
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const brandTitle = $<HTMLHeadingElement>("brandTitle");
const statusDot = $<HTMLSpanElement>("statusDot");
const statusText = $<HTMLSpanElement>("statusText");
const langsEl = $<HTMLDivElement>("langs");
const themeBtn = $<HTMLButtonElement>("theme");

const personDrop = $<HTMLDivElement>("personDrop");
const personInput = $<HTMLInputElement>("personInput");
const personEmpty = $<HTMLDivElement>("personEmpty");
const personPreview = $<HTMLDivElement>("personPreview");
const personImg = $<HTMLImageElement>("personImg");
const personMeta = $<HTMLSpanElement>("personMeta");
const personReplace = $<HTMLButtonElement>("personReplace");
const personClear = $<HTMLButtonElement>("personClear");

const garmentDrop = $<HTMLDivElement>("garmentDrop");
const garmentInput = $<HTMLInputElement>("garmentInput");
const garmentEmpty = $<HTMLDivElement>("garmentEmpty");
const garmentPreview = $<HTMLDivElement>("garmentPreview");
const garmentImg = $<HTMLImageElement>("garmentImg");
const garmentMeta = $<HTMLSpanElement>("garmentMeta");
const garmentReplace = $<HTMLButtonElement>("garmentReplace");
const garmentClear = $<HTMLButtonElement>("garmentClear");

const promptInput = $<HTMLTextAreaElement>("promptInput");
const presetsEl = $<HTMLDivElement>("presets");
const areaSeg = $<HTMLDivElement>("areaSeg");
const keepBgInput = $<HTMLInputElement>("keepBg");
const formErrorEl = $<HTMLDivElement>("formError");
const generateBtn = $<HTMLButtonElement>("generateBtn");
const generateLabel = $<HTMLSpanElement>("generateLabel");

const viewTabs = $<HTMLDivElement>("viewTabs");
const lookMeta = $<HTMLSpanElement>("lookMeta");
const reuseBtn = $<HTMLButtonElement>("reuseBtn");
const regenBtn = $<HTMLButtonElement>("regenBtn");
const downloadBtn = $<HTMLAnchorElement>("downloadBtn");
const deleteBtn = $<HTMLButtonElement>("deleteBtn");

const stageEmpty = $<HTMLDivElement>("stageEmpty");
const stageDraft = $<HTMLDivElement>("stageDraft");
const draftPersonImg = $<HTMLImageElement>("draftPersonImg");
const draftGarmentPip = $<HTMLDivElement>("draftGarmentPip");
const draftGarmentImg = $<HTMLImageElement>("draftGarmentImg");

const stageRunning = $<HTMLDivElement>("stageRunning");
const runningPersonImg = $<HTMLImageElement>("runningPersonImg");
const runningTitle = $<HTMLElement>("runningTitle");
const runningTimer = $<HTMLSpanElement>("runningTimer");
const cancelBtn = $<HTMLButtonElement>("cancelBtn");

const stageError = $<HTMLDivElement>("stageError");
const errorPersonImg = $<HTMLImageElement>("errorPersonImg");
const errorTitle = $<HTMLElement>("errorTitle");
const errorMessage = $<HTMLParagraphElement>("errorMessage");
const retryBtn = $<HTMLButtonElement>("retryBtn");

const stageDone = $<HTMLDivElement>("stageDone");
const compareWrap = $<HTMLDivElement>("compareWrap");
const compareBefore = $<HTMLImageElement>("compareBefore");
const compareAfter = $<HTMLImageElement>("compareAfter");
const compareClip = $<HTMLDivElement>("compareClip");
const compareDivider = $<HTMLDivElement>("compareDivider");
const singleWrap = $<HTMLDivElement>("singleWrap");
const singleImg = $<HTMLImageElement>("singleImg");
const splitWrap = $<HTMLDivElement>("splitWrap");
const splitBefore = $<HTMLImageElement>("splitBefore");
const splitAfter = $<HTMLImageElement>("splitAfter");

const lookbookCount = $<HTMLSpanElement>("lookbookCount");
const lookbookStrip = $<HTMLDivElement>("lookbookStrip");
const newLookBtn = $<HTMLButtonElement>("newLookBtn");

const lightbox = $<HTMLDivElement>("lightbox");
const lightboxImg = $<HTMLImageElement>("lightboxImg");
const lightboxClose = $<HTMLButtonElement>("lightboxClose");

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(lang === "zh" ? "zh-CN" : "en", { hour: "2-digit", minute: "2-digit" });
}

function countTodayLocal(): number {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  return looks.filter((l) => {
    const dt = new Date(l.createdAt);
    return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d && l.status !== "canceled";
  }).length;
}

function setFormError(key: Key | null, raw = "") {
  formErrorKey = key;
  formErrorRaw = raw;
  renderFormError();
}

function renderFormError() {
  if (!formErrorKey) {
    formErrorEl.hidden = true;
    formErrorEl.textContent = "";
    return;
  }
  formErrorEl.hidden = false;
  formErrorEl.textContent = t(formErrorKey, { error: formErrorRaw });
}

function translateServerError(raw: string | null): string {
  if (!raw) return t("err_generic", { error: "unknown" });
  if (raw === "interrupted") return t("err_interrupted");
  if (raw === "canceled") return t("err_canceled");
  if (raw.startsWith("no_image_model:")) return t("err_no_image_model");
  if (raw.includes("SPACE_API_URL")) return t("err_not_connected");
  return raw;
}

/** Downscale/recompress large photos (>4.4 MB) in-browser so 25 MB uploads cleanly fit the 5 MB API cap. */
async function prepareImageForUpload(file: File): Promise<Blob> {
  if (file.size <= TARGET_UPLOAD_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    for (const quality of [0.9, 0.82, 0.72]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", quality),
      );
      if (blob && blob.size <= TARGET_UPLOAD_BYTES) return blob;
    }
    const fallback = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.6),
    );
    return fallback ?? file;
  } finally {
    bitmap.close();
  }
}

function clearSlot(which: "person" | "garment") {
  const slot = which === "person" ? personSlot : garmentSlot;
  if (slot?.revokeOnClear) URL.revokeObjectURL(slot.previewUrl);
  if (which === "person") {
    personSlot = null;
    personInput.value = "";
  } else {
    garmentSlot = null;
    garmentInput.value = "";
  }
}

function setSlotFromFile(which: "person" | "garment", file: File) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
    setFormError("err_file_type");
    return;
  }
  if (file.size > MAX_CLIENT_BYTES) {
    setFormError("err_file_too_large");
    return;
  }
  setFormError(null);
  clearSlot(which);
  const previewUrl = URL.createObjectURL(file);
  const slot: ImageSlot = {
    file,
    serverFile: null,
    previewUrl,
    revokeOnClear: true,
    meta: `${file.name} · ${formatBytes(file.size)}`,
  };
  if (which === "person") {
    personSlot = slot;
    // Switch out of a finished look to draft preview when the person uploads a fresh portrait.
    if (selectedLookId) selectedLookId = null;
  } else {
    garmentSlot = slot;
  }
  renderSlots();
  renderStage();
  updateGenerateState();
}

function setSlotFromServer(which: "person" | "garment", serverFile: string, url: string) {
  clearSlot(which);
  const slot: ImageSlot = {
    file: null,
    serverFile,
    previewUrl: url,
    revokeOnClear: false,
    meta: serverFile,
  };
  if (which === "person") personSlot = slot;
  else garmentSlot = slot;
  renderSlots();
}

function renderSlots() {
  const renderOne = (
    slot: ImageSlot | null,
    drop: HTMLElement,
    empty: HTMLElement,
    preview: HTMLElement,
    img: HTMLImageElement,
    meta: HTMLElement,
  ) => {
    if (!slot) {
      drop.classList.remove("has-image");
      empty.hidden = false;
      preview.hidden = true;
      img.removeAttribute("src");
      meta.textContent = "";
    } else {
      drop.classList.add("has-image");
      empty.hidden = true;
      preview.hidden = false;
      img.src = slot.previewUrl;
      meta.textContent = slot.meta;
    }
  };
  renderOne(personSlot, personDrop, personEmpty, personPreview, personImg, personMeta);
  renderOne(garmentSlot, garmentDrop, garmentEmpty, garmentPreview, garmentImg, garmentMeta);
}

function renderPresets() {
  presetsEl.innerHTML = "";
  for (const preset of PRESET_KEYS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-chip";
    btn.textContent = t(preset.label);
    btn.addEventListener("click", () => {
      promptInput.value = t(preset.text);
      promptInput.focus();
      setFormError(null);
      updateGenerateState();
    });
    presetsEl.appendChild(btn);
  }
}

function setComparePosition(pct: number) {
  comparePercent = Math.max(0, Math.min(100, pct));
  compareClip.style.clipPath = `inset(0 ${100 - comparePercent}% 0 0)`;
  compareDivider.style.left = `${comparePercent}%`;
  compareDivider.setAttribute("aria-valuenow", String(Math.round(comparePercent)));
}

function selectedLook(): LookView | null {
  if (!selectedLookId) return null;
  return looks.find((l) => l.id === selectedLookId) ?? null;
}

function renderStatus() {
  const runningCount = looks.filter((l) => l.status === "running").length;
  statusDot.classList.toggle("offline", !statusInfo.connected);
  statusDot.classList.toggle("busy", runningCount > 0);
  if (!statusInfo.connected) {
    statusText.textContent = t("statusOffline");
  } else if (runningCount > 0) {
    statusText.textContent = t("statusRunning", { running: runningCount });
  } else {
    statusText.textContent = t("statusReady", {
      today: countTodayLocal(),
      total: looks.filter((l) => l.status === "done").length,
    });
  }
}

function updateGenerateState() {
  const ready = Boolean(personSlot) && (Boolean(garmentSlot) || promptInput.value.trim().length > 0);
  generateBtn.disabled = submitting || !ready;
  generateLabel.textContent = submitting ? t("generatingBtn") : t("generateBtn");
}

function updateRunningTimer() {
  const look = selectedLook();
  if (!look || look.status !== "running") return;
  const elapsed = Math.max(0, Date.now() - new Date(look.createdAt).getTime());
  runningTimer.textContent = formatDuration(elapsed);
}

function renderStage() {
  const look = selectedLook();
  const isDone = look?.status === "done" && Boolean(look.resultUrl);

  for (const btn of viewTabs.querySelectorAll<HTMLButtonElement>("[data-view]")) {
    btn.disabled = !isDone;
    btn.setAttribute("aria-selected", String(btn.dataset.view === viewMode));
  }

  // Toolbar action visibility
  if (look && isDone && look.resultUrl) {
    const parts: string[] = [];
    if (look.model) parts.push(look.model);
    if (look.durationMs) parts.push(formatDuration(look.durationMs));
    lookMeta.hidden = parts.length === 0;
    lookMeta.textContent = parts.join(" · ");
    reuseBtn.hidden = false;
    regenBtn.hidden = false;
    downloadBtn.hidden = false;
    downloadBtn.href = look.resultUrl;
    downloadBtn.download = `outfit-${look.id}.${look.resultFile?.split(".").pop() ?? "png"}`;
    deleteBtn.hidden = false;
  } else if (look) {
    lookMeta.hidden = true;
    reuseBtn.hidden = true;
    regenBtn.hidden = look.status === "running";
    downloadBtn.hidden = true;
    deleteBtn.hidden = false;
  } else {
    lookMeta.hidden = true;
    reuseBtn.hidden = true;
    regenBtn.hidden = true;
    downloadBtn.hidden = true;
    deleteBtn.hidden = true;
  }

  // Hide all stage panels first
  stageEmpty.hidden = true;
  stageDraft.hidden = true;
  stageRunning.hidden = true;
  stageError.hidden = true;
  stageDone.hidden = true;

  if (!look) {
    if (personSlot) {
      stageDraft.hidden = false;
      draftPersonImg.src = personSlot.previewUrl;
      if (garmentSlot) {
        draftGarmentPip.hidden = false;
        draftGarmentImg.src = garmentSlot.previewUrl;
      } else {
        draftGarmentPip.hidden = true;
      }
    } else {
      stageEmpty.hidden = false;
    }
    return;
  }

  if (look.status === "running") {
    stageRunning.hidden = false;
    runningPersonImg.src = look.personUrl;
    runningTitle.textContent = t("runningTitle");
    updateRunningTimer();
    return;
  }

  if (look.status === "error" || look.status === "canceled") {
    stageError.hidden = false;
    errorPersonImg.src = look.personUrl;
    errorTitle.textContent = look.status === "canceled" ? t("canceledTitle") : t("errorTitle");
    errorMessage.textContent = translateServerError(look.error);
    return;
  }

  if (isDone && look.resultUrl) {
    stageDone.hidden = false;
    compareWrap.hidden = viewMode !== "compare";
    singleWrap.hidden = viewMode !== "result" && viewMode !== "original";
    splitWrap.hidden = viewMode !== "split";

    compareBefore.src = look.personUrl;
    compareAfter.src = look.resultUrl;
    setComparePosition(comparePercent);

    singleImg.src = viewMode === "original" ? look.personUrl : look.resultUrl;
    splitBefore.src = look.personUrl;
    splitAfter.src = look.resultUrl;
  }
}

function renderLookbook() {
  lookbookCount.textContent = String(looks.length);
  lookbookStrip.innerHTML = "";
  if (looks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lookbook-empty";
    empty.textContent = t("lookbookEmpty");
    lookbookStrip.appendChild(empty);
    return;
  }
  for (const look of looks) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "look-card";
    card.setAttribute("aria-current", String(look.id === selectedLookId));

    const thumb = document.createElement("div");
    thumb.className = "look-thumb";
    const img = document.createElement("img");
    img.src = look.resultUrl ?? look.personUrl;
    img.alt = look.prompt || t("refFallbackLabel");
    img.loading = "lazy";
    thumb.appendChild(img);

    if (look.status !== "done") {
      const badge = document.createElement("span");
      badge.className = `look-badge ${look.status === "running" ? "running" : "error"}`;
      badge.textContent =
        look.status === "running"
          ? t("badgeRunning")
          : look.status === "canceled"
            ? t("badgeCanceled")
            : t("badgeFailed");
      thumb.appendChild(badge);
    }

    const info = document.createElement("div");
    info.className = "look-info";
    const title = document.createElement("span");
    title.className = "look-title";
    title.textContent = look.prompt || t("refFallbackLabel");
    const time = document.createElement("span");
    time.className = "look-time";
    time.textContent = formatRelativeTime(look.createdAt);
    info.append(title, time);

    card.append(thumb, info);
    card.addEventListener("click", () => selectLook(look, true));
    lookbookStrip.appendChild(card);
  }
}

function selectLook(look: LookView, syncControls = false) {
  selectedLookId = look.id;
  if (syncControls) {
    setSlotFromServer("person", look.personFile, look.personUrl);
    if (look.garmentFile && look.garmentUrl) {
      setSlotFromServer("garment", look.garmentFile, look.garmentUrl);
    } else {
      clearSlot("garment");
      renderSlots();
    }
    promptInput.value = look.prompt;
    area = look.area;
    keepBgInput.checked = look.keepBackground;
    renderAreaButtons();
    updateGenerateState();
  }
  renderStage();
  renderLookbook();
}

function renderAreaButtons() {
  for (const btn of areaSeg.querySelectorAll<HTMLButtonElement>("[data-area]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.area === area));
  }
}

function paint() {
  root.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("title");
  brandTitle.innerHTML = `${t("brandPrefix")}<span class="accent-word">${t("brandAccent")}</span>`;
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n as Key);
  }
  promptInput.placeholder = t("promptPlaceholder");
  compareDivider.setAttribute("aria-label", t("sliderAria"));
  langsEl.setAttribute("aria-label", t("language"));
  for (const b of langsEl.querySelectorAll<HTMLElement>("[data-lang]")) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  }
  themeBtn.title = `${t(`theme_${theme}`)} (${t("themeNext")})`;
  themeBtn.setAttribute("aria-label", themeBtn.title);
  themeBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${THEME_ICONS[theme]}</svg>`;

  renderPresets();
  renderAreaButtons();
  renderStatus();
  renderFormError();
  renderStage();
  renderLookbook();
  updateGenerateState();
}

function ensurePolling() {
  const hasRunning = looks.some((l) => l.status === "running");
  if (hasRunning && pollHandle === null) {
    pollHandle = window.setInterval(() => void pollRunningLooks(), 1600);
  } else if (!hasRunning && pollHandle !== null) {
    clearInterval(pollHandle);
    pollHandle = null;
  }

  if (hasRunning && timerHandle === null) {
    timerHandle = window.setInterval(updateRunningTimer, 500);
  } else if (!hasRunning && timerHandle !== null) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

async function pollRunningLooks() {
  const running = looks.filter((l) => l.status === "running");
  if (!running.length) {
    ensurePolling();
    return;
  }
  let changed = false;
  for (const item of running) {
    try {
      const res = await fetch(`api/looks/${encodeURIComponent(item.id)}`);
      if (!res.ok) continue;
      const data = (await res.json()) as { ok: boolean; look?: LookView };
      if (data.ok && data.look) {
        const idx = looks.findIndex((l) => l.id === item.id);
        if (idx >= 0 && looks[idx]!.status !== data.look.status) {
          looks[idx] = data.look;
          changed = true;
        }
      }
    } catch {
      // transient network blip; retry next tick
    }
  }
  if (changed) {
    renderStatus();
    renderStage();
    renderLookbook();
    ensurePolling();
  }
}

async function loadInitial() {
  try {
    const [statusRes, looksRes] = await Promise.all([fetch("api/status"), fetch("api/looks")]);
    if (statusRes.ok) {
      statusInfo = (await statusRes.json()) as StatusReply;
    }
    if (looksRes.ok) {
      const data = (await looksRes.json()) as { ok: boolean; looks?: LookView[] };
      if (data.ok && Array.isArray(data.looks)) {
        looks = data.looks;
      }
    }
    const hashMatch = /look=([a-f0-9]+)/i.exec(location.hash);
    if (hashMatch) {
      const target = looks.find((l) => l.id === hashMatch[1]);
      if (target) selectLook(target, true);
    } else if (looks.length > 0 && looks[0]!.status === "running") {
      selectLook(looks[0]!, true);
    }
  } catch {
    // stay usable even if initial fetch fails
  }
  renderStatus();
  renderStage();
  renderLookbook();
  ensurePolling();
}

async function submitTryOn() {
  if (submitting) return;
  if (!personSlot) {
    setFormError("err_person_required");
    return;
  }
  const promptText = promptInput.value.trim();
  if (!garmentSlot && !promptText) {
    setFormError("err_garment_or_prompt_required");
    return;
  }

  setFormError(null);
  submitting = true;
  updateGenerateState();

  try {
    const form = new FormData();
    if (personSlot.file) {
      const prepared = await prepareImageForUpload(personSlot.file);
      form.append("person", prepared, personSlot.file.name);
    } else if (personSlot.serverFile) {
      form.append("personFile", personSlot.serverFile);
    }

    if (garmentSlot?.file) {
      const prepared = await prepareImageForUpload(garmentSlot.file);
      form.append("garment", prepared, garmentSlot.file.name);
    } else if (garmentSlot?.serverFile) {
      form.append("garmentFile", garmentSlot.serverFile);
    }

    form.append("prompt", promptText);
    form.append("area", area);
    form.append("keepBackground", keepBgInput.checked ? "true" : "false");

    const res = await fetch("api/looks", { method: "POST", body: form });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      code?: string;
      error?: string;
      look?: LookView;
    } | null;

    if (!res.ok || !data?.ok || !data.look) {
      const code = data?.code ?? "";
      if (code === "person_required") setFormError("err_person_required");
      else if (code === "garment_or_prompt_required") setFormError("err_garment_or_prompt_required");
      else if (code === "image_unsupported") setFormError("err_file_type");
      else setFormError("err_generic", data?.error ?? `HTTP ${res.status}`);
      return;
    }

    looks = [data.look, ...looks];
    // Bind slots to saved server files so subsequent regenerations need no re-upload.
    setSlotFromServer("person", data.look.personFile, data.look.personUrl);
    if (data.look.garmentFile && data.look.garmentUrl) {
      setSlotFromServer("garment", data.look.garmentFile, data.look.garmentUrl);
    }
    selectedLookId = data.look.id;
    comparePercent = 50;
    renderStatus();
    renderStage();
    renderLookbook();
    ensurePolling();
  } catch (e) {
    setFormError("err_generic", (e as Error).message);
  } finally {
    submitting = false;
    updateGenerateState();
  }
}

// Wire dropzones
function bindDropzone(
  which: "person" | "garment",
  drop: HTMLElement,
  input: HTMLInputElement,
  replaceBtn: HTMLButtonElement,
  clearBtn: HTMLButtonElement,
) {
  const openPicker = () => input.click();

  drop.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;
    if (!drop.classList.contains("has-image")) openPicker();
  });
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  });
  replaceBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openPicker();
  });
  clearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    clearSlot(which);
    renderSlots();
    if (which === "person" && !selectedLookId) renderStage();
    updateGenerateState();
  });

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (file) setSlotFromFile(which, file);
  });

  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("dragover");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("dragover"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) setSlotFromFile(which, file);
  });
}

bindDropzone("person", personDrop, personInput, personReplace, personClear);
bindDropzone("garment", garmentDrop, garmentInput, garmentReplace, garmentClear);

// Support pasting an image from clipboard into the next empty slot
window.addEventListener("paste", (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) {
        setSlotFromFile(personSlot ? "garment" : "person", file);
        break;
      }
    }
  }
});

// Prompt keyboard handling: Enter submits (unless IME composing or Shift+Enter)
promptInput.addEventListener("input", () => {
  setFormError(null);
  updateGenerateState();
});
promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    if (!generateBtn.disabled) void submitTryOn();
  }
});

areaSeg.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-area]");
  if (!btn) return;
  area = btn.dataset.area as GarmentArea;
  renderAreaButtons();
});

generateBtn.addEventListener("click", () => void submitTryOn());

// View tabs
viewTabs.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-view]");
  if (!btn || btn.disabled) return;
  viewMode = btn.dataset.view as ViewMode;
  renderStage();
});

// Interactive before/after comparison slider (pointer + keyboard)
let draggingSlider = false;
const updateSliderFromClientX = (clientX: number) => {
  const rect = compareWrap.getBoundingClientRect();
  if (rect.width <= 0) return;
  const pct = ((clientX - rect.left) / rect.width) * 100;
  setComparePosition(pct);
};
compareWrap.addEventListener("pointerdown", (e) => {
  draggingSlider = true;
  compareWrap.setPointerCapture(e.pointerId);
  updateSliderFromClientX(e.clientX);
});
compareWrap.addEventListener("pointermove", (e) => {
  if (!draggingSlider) return;
  updateSliderFromClientX(e.clientX);
});
compareWrap.addEventListener("pointerup", () => { draggingSlider = false; });
compareWrap.addEventListener("pointercancel", () => { draggingSlider = false; });
compareDivider.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    setComparePosition(comparePercent - 5);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    setComparePosition(comparePercent + 5);
  }
});

// Stage toolbar actions
reuseBtn.addEventListener("click", () => {
  const look = selectedLook();
  if (!look || !look.resultFile || !look.resultUrl) return;
  setSlotFromServer("person", look.resultFile, look.resultUrl);
  clearSlot("garment");
  renderSlots();
  promptInput.value = "";
  selectedLookId = null;
  renderStage();
  renderLookbook();
  updateGenerateState();
  promptInput.focus();
});

regenBtn.addEventListener("click", () => {
  const look = selectedLook();
  if (!look) return;
  selectLook(look, true);
  void submitTryOn();
});

retryBtn.addEventListener("click", () => {
  const look = selectedLook();
  if (!look) return;
  selectLook(look, true);
  void submitTryOn();
});

cancelBtn.addEventListener("click", async () => {
  const look = selectedLook();
  if (!look) return;
  try {
    const res = await fetch(`api/looks/${encodeURIComponent(look.id)}/cancel`, { method: "POST" });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; look?: LookView } | null;
    if (data?.ok && data.look) {
      const idx = looks.findIndex((l) => l.id === look.id);
      if (idx >= 0) looks[idx] = data.look;
      renderStatus();
      renderStage();
      renderLookbook();
      ensurePolling();
    }
  } catch {
    // ignore
  }
});

deleteBtn.addEventListener("click", async () => {
  const look = selectedLook();
  if (!look) return;
  if (!confirm(t("deleteConfirm"))) return;
  try {
    const res = await fetch(`api/looks/${encodeURIComponent(look.id)}`, { method: "DELETE" });
    if (res.ok) {
      looks = looks.filter((l) => l.id !== look.id);
      selectedLookId = looks[0]?.id ?? null;
      renderStatus();
      renderStage();
      renderLookbook();
      ensurePolling();
    }
  } catch {
    // ignore
  }
});

newLookBtn.addEventListener("click", () => {
  selectedLookId = null;
  clearSlot("person");
  clearSlot("garment");
  renderSlots();
  promptInput.value = "";
  area = "full";
  keepBgInput.checked = true;
  setFormError(null);
  renderAreaButtons();
  renderStage();
  renderLookbook();
  updateGenerateState();
});

// Lightbox zoom
const openLightbox = (src: string) => {
  if (!src) return;
  lightboxImg.src = src;
  lightbox.hidden = false;
};
singleImg.addEventListener("click", () => openLightbox(singleImg.src));
splitBefore.addEventListener("click", () => openLightbox(splitBefore.src));
splitAfter.addEventListener("click", () => openLightbox(splitAfter.src));
lightboxClose.addEventListener("click", () => { lightbox.hidden = true; });
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) lightbox.hidden = true;
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !lightbox.hidden) lightbox.hidden = true;
});

// Language & theme switches
langsEl.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-lang]");
  if (!b) return;
  lang = b.dataset.lang as Lang;
  savePref("outfit-studio.lang", lang);
  paint();
});

themeBtn.addEventListener("click", () => {
  theme = ({ system: "light", light: "dark", dark: "system" } as const)[theme];
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  savePref("outfit-studio.theme", theme);
  paint();
});
// In the system bar the panel's language and theme hold, and change while the page is open; not saved.
addEventListener("space-bar", (e) => {
  const panel = (e as CustomEvent<{ lang: Lang; theme: Theme }>).detail;
  theme = panel.theme;
  lang = panel.lang;
  paint();
});

paint();
void loadInitial();
