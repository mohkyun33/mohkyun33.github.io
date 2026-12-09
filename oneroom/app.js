// Google Apps Script 웹 앱 URL (기존 구글사이트에서 쓰던 값 그대로)
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby8DAVms2e47kFuACdX1f-NE-qMPaACrnHlREZ36Ar172hF6U2vqphB_xbm99AKIc9_OA/exec";
const ITEMS_PER_PAGE = 8;
const PAGE_GROUP_SIZE = 5;
const SLIDE_INTERVAL_MS = 3000;
const CACHE_KEY = "oneroom_rows_v1";

let listings = [];
let currentPage = 1;
let slideTimers = [];

function clearSlideTimers() {
  slideTimers.forEach((id) => { clearTimeout(id); clearInterval(id); });
  slideTimers = [];
}

function normalizeDriveImageUrl(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1000`;
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch && idParamMatch[1] && trimmed.includes("drive.google.com"))
    return `https://drive.google.com/thumbnail?id=${idParamMatch[1]}&sz=w1000`;
  return trimmed;
}

function parsePhotoUrls(rawText) {
  if (!rawText) return [];
  return String(rawText).split(/[\n,\s]+/).map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u)).map(normalizeDriveImageUrl);
}

// 사진 슬라이드: 첫 사진만 먼저 불러오고, 다음 사진은 넘어가기 직전에 미리 불러옵니다.
function initPhotoSliders() {
  clearSlideTimers();
  document.querySelectorAll('.card-thumb[data-multi-photo="true"]').forEach((box, idx) => {
    const imgs = box.querySelectorAll("img");
    const dots = box.querySelectorAll(".slide-dot");
    if (imgs.length < 2) return;
    let cur = 0;
    const ensure = (i) => {
      const im = imgs[i];
      if (im && im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); }
    };
    const startTimeout = setTimeout(() => {
      ensure(1);
      const timer = setInterval(() => {
        imgs[cur].classList.remove("active");
        if (dots[cur]) dots[cur].classList.remove("active");
        cur = (cur + 1) % imgs.length;
        ensure(cur);
        imgs[cur].classList.add("active");
        if (dots[cur]) dots[cur].classList.add("active");
        ensure((cur + 1) % imgs.length);
      }, SLIDE_INTERVAL_MS);
      slideTimers.push(timer);
    }, idx * 250);
    slideTimers.push(startTimeout);
  });
}

function escapeHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function isValidListingRow(row) {
  if (!Array.isArray(row) || row.length === 0) return false;
  return row.filter((c) => String(c ?? "").trim() !== "").length >= 2;
}

// 매물번호(숫자형 또는 DAO26001 같은 코드형) 위치 기준으로 열 오프셋 보정
function mapRow(rawCols) {
  const cols = rawCols.map((c) => String(c ?? "").trim());
  const listingIdx = cols.findIndex((c) => /^\d{8,10}$/.test(c) || /^[A-Za-z]{2,5}\d{3,8}$/.test(c));
  const offset = listingIdx >= 0 ? listingIdx - 12 : 0;
  const getCol = (i) => (cols[i + offset] || "").trim();
  const photoUrls = parsePhotoUrls(cols.slice(14 + offset).join(" "));
  return {
    location: getCol(0) || "확인필요", area: getCol(1) || "확인필요", price: getCol(2) || "문의",
    kind: getCol(3) || "확인필요", tradeType: getCol(4) || "확인필요", totalFloors: getCol(5) || "확인필요",
    moveInDate: getCol(6) || "확인필요", roomsBaths: getCol(7) || "확인필요", approvalDate: getCol(8) || "확인필요",
    parking: getCol(9) || "확인필요", maintenanceFee: getCol(10) || "확인필요", direction: getCol(11) || "확인필요",
    listingNo: getCol(12), title: getCol(13) || getCol(0) || "매물 정보", photoUrls
  };
}

function getFilteredListings() {
  const t = document.getElementById("filter-trade").value;
  const k = document.getElementById("filter-kind").value;
  return listings.filter((i) => (!t || i.tradeType.includes(t)) && (!k || i.kind.includes(k)));
}

function renderPagination(totalItems) {
  const el = document.getElementById("pagination");
  const info = document.getElementById("pagination-info");
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
  if (totalPages <= 1) {
    el.innerHTML = "";
    info.textContent = totalItems > 0 ? `전체 ${totalItems}개 매물 표시 중` : "";
    return;
  }
  const group = Math.ceil(currentPage / PAGE_GROUP_SIZE);
  const start = (group - 1) * PAGE_GROUP_SIZE + 1;
  const end = Math.min(totalPages, start + PAGE_GROUP_SIZE - 1);
  let h = "";
  h += `<button type="button" class="page-btn" ${currentPage === 1 ? "disabled" : ""} data-page="1" title="첫 페이지">&laquo;</button>`;
  h += `<button type="button" class="page-btn" ${currentPage === 1 ? "disabled" : ""} data-page="${currentPage - 1}">&lt; 이전</button>`;
  for (let p = start; p <= end; p++)
    h += `<button type="button" class="page-btn ${p === currentPage ? "active" : ""}" data-page="${p}">${p}</button>`;
  h += `<button type="button" class="page-btn" ${currentPage === totalPages ? "disabled" : ""} data-page="${currentPage + 1}">다음 &gt;</button>`;
  h += `<button type="button" class="page-btn" ${currentPage === totalPages ? "disabled" : ""} data-page="${totalPages}" title="마지막 ${totalPages}페이지">&raquo;</button>`;
  el.innerHTML = h;
  info.textContent = `페이지당 ${ITEMS_PER_PAGE}개씩 표시 · 총 ${totalItems}개 매물 (${totalPages}페이지)`;
  el.querySelectorAll(".page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.getAttribute("data-page"));
      if (target >= 1 && target <= totalPages && target !== currentPage) {
        currentPage = target;
        render();
        document.getElementById("section-2").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}

// 첫 사진만 바로 불러오고(data-src 없음), 나머지는 data-src로 두었다가 슬라이드 직전에 불러옵니다.
function renderThumbHtml(item, cardIdx) {
  const urls = item.photoUrls || [];
  if (urls.length === 0)
    return `<div class="photo-placeholder"><div class="label">사진 준비중</div><div class="code">${escapeHtml(item.listingNo)}</div></div>`;
  const imgs = urls.map((u, i) => {
    const attr = i === 0 ? "src" : "data-src";
    const load = i === 0 && cardIdx < 2 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
    return `<img ${attr}="${escapeHtml(u)}" alt="${escapeHtml(item.title)} 사진 ${i + 1}" class="${i === 0 ? "active" : ""}" ${load} decoding="async" onerror="this.remove();" />`;
  }).join("");
  const dots = urls.length >= 2
    ? `<div class="slide-dots">${urls.map((_, i) => `<span class="slide-dot ${i === 0 ? "active" : ""}"></span>`).join("")}</div>` : "";
  return imgs + dots;
}

function render() {
  const grid = document.getElementById("listing-grid");
  const countEl = document.getElementById("result-count");
  const filtered = getFilteredListings();
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  if (currentPage > totalPages) currentPage = 1;
  countEl.textContent = `총 ${filtered.length}개 매물 (${currentPage}/${totalPages} 페이지)`;
  if (filtered.length === 0) {
    clearSlideTimers();
    grid.innerHTML = `<div class="status-msg">선택한 조건에 해당하는 매물이 없습니다.</div>`;
    renderPagination(0);
    return;
  }
  const s = (currentPage - 1) * ITEMS_PER_PAGE;
  grid.innerHTML = filtered.slice(s, s + ITEMS_PER_PAGE).map((item, n) => {
    const multi = (item.photoUrls || []).length >= 2;
    return `
    <article class="listing-card">
      <div class="card-thumb" data-multi-photo="${multi}">${renderThumbHtml(item, n)}</div>
      <div class="card-body">
        <div class="badge-row"><span class="trade-badge">${escapeHtml(item.tradeType)}</span><span class="kind-text">${escapeHtml(item.kind)}</span></div>
        <div class="price-text">${escapeHtml(item.price)}</div>
        <div class="title-text">${escapeHtml(item.title)}</div>
        <ul class="spec-list">
          <li class="full-width"><span class="spec-key">소재지:</span> <span class="spec-val">${escapeHtml(item.location)}</span></li>
          <li><span class="spec-key">면적:</span> <span class="spec-val">${escapeHtml(item.area)}</span></li>
          <li><span class="spec-key">총 층수:</span> <span class="spec-val">${escapeHtml(item.totalFloors)}</span></li>
          <li><span class="spec-key">입주가능일:</span> <span class="spec-val">${escapeHtml(item.moveInDate)}</span></li>
          <li><span class="spec-key">방/욕실 수:</span> <span class="spec-val">${escapeHtml(item.roomsBaths)}</span></li>
          <li><span class="spec-key">사용승인일:</span> <span class="spec-val">${escapeHtml(item.approvalDate)}</span></li>
          <li><span class="spec-key">주차대수:</span> <span class="spec-val">${escapeHtml(item.parking)}</span></li>
          <li><span class="spec-key">관리비:</span> <span class="spec-val">${escapeHtml(item.maintenanceFee)}</span></li>
          <li><span class="spec-key">방향:</span> <span class="spec-val">${escapeHtml(item.direction)}</span></li>
        </ul>
        <div class="card-footer-meta">${item.listingNo ? `매물번호: ${escapeHtml(item.listingNo)}` : ""}</div>
      </div>
    </article>`;
  }).join("");
  renderPagination(filtered.length);
  initPhotoSliders();
}

function fetchByJsonp(baseUrl) {
  return new Promise((resolve, reject) => {
    const cb = `primeListingsCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const script = document.createElement("script");
    const sep = baseUrl.includes("?") ? "&" : "?";
    const cleanup = () => {
      try { delete window[cb]; } catch (_) { window[cb] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    const timeoutId = setTimeout(() => { cleanup(); reject(new Error("Apps Script 응답 시간 초과")); }, 12000);
    window[cb] = (data) => { clearTimeout(timeoutId); cleanup(); resolve(data); };
    script.onerror = () => { clearTimeout(timeoutId); cleanup(); reject(new Error("Apps Script JSONP 로드 실패")); };
    script.src = `${baseUrl}${sep}callback=${cb}&t=${Date.now()}`;
    document.body.appendChild(script);
  });
}

async function fetchSheetData(url) {
  try {
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (_) {
    return await fetchByJsonp(url);
  }
}

function applyRows(rows) {
  // 1행(헤더) 제외, 유효 행만, 최신 매물이 앞 페이지로 오도록 역순
  listings = rows.length <= 1 ? [] : rows.slice(1).filter(isValidListingRow).map(mapRow).reverse();
}

async function loadListings() {
  const grid = document.getElementById("listing-grid");
  const countEl = document.getElementById("result-count");
  // 1) 지난 방문 때 저장해 둔 매물이 있으면 즉시 표시 (재방문은 거의 바로 보임)
  let cached = null, shown = false;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (_) {}
  if (cached && Array.isArray(cached.rows) && cached.rows.length > 1) {
    applyRows(cached.rows); currentPage = 1; render(); shown = true;
  }
  // 2) 최신 데이터를 받아서 달라졌을 때만 화면 갱신
  try {
    const data = await fetchSheetData(APPS_SCRIPT_URL);
    if (!data || data.ok === false || !Array.isArray(data.rows))
      throw new Error(data && data.error ? data.error : "시트 데이터 형식 오류");
    const changed = !shown || JSON.stringify(cached.rows) !== JSON.stringify(data.rows);
    if (changed) { const keep = currentPage; applyRows(data.rows); currentPage = shown ? keep : 1; render(); }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), rows: data.rows })); } catch (_) {}
  } catch (err) {
    if (shown) return; // 저장본이 이미 보이는 중이면 조용히 유지
    countEl.textContent = "불러오기 실패";
    grid.innerHTML = `<div class="status-msg">매물 데이터를 불러오지 못했습니다.<br>Apps Script 웹 앱 배포 권한('액세스 권한: 모든 사용자')과 URL을 확인해 주세요.<br><small style="color:#64748b;">상세: ${escapeHtml(err.message)}</small></div>`;
    document.getElementById("pagination").innerHTML = "";
    document.getElementById("pagination-info").textContent = "";
  }
}

document.getElementById("filter-trade").addEventListener("change", () => { currentPage = 1; render(); });
document.getElementById("filter-kind").addEventListener("change", () => { currentPage = 1; render(); });
loadListings();
