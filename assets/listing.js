// 공통 매물 목록 페이지 (원투룸 / 아파트 / 건물 / 토지 …)
// 사용법: <body data-sheet="원투룸"> 로 통합 매물장의 탭 이름을 지정합니다.
//   data-blank="hide" 이면 값이 빈 항목은 카드에서 숨깁니다(기본은 '확인필요' 표시).
// 데이터: data/site.js 의 window.LISTING_API (통합 매물장 웹앱 주소)에서 불러옵니다.
(function () {
  var body = document.body;
  var SHEET = body.dataset.sheet || "원투룸";
  var HIDE_BLANK = body.dataset.blank === "hide";
  var API = String(window.LISTING_API || "").trim();

  // ── 통합 전 방식(원투룸 전용 예전 Apps Script). LISTING_API 가 비어 있을 때만 사용 — 통합 확인 후 삭제 가능 ──
  var LEGACY_URL = SHEET === "원투룸"
    ? "https://script.google.com/macros/s/AKfycby8DAVms2e47kFuACdX1f-NE-qMPaACrnHlREZ36Ar172hF6U2vqphB_xbm99AKIc9_OA/exec" : "";
  var LEGACY_CACHE_KEY = "oneroom_rows_v1";
  // ─────────────────────────────────────────────────────────────────────────────

  var ITEMS_PER_PAGE = 8, PAGE_GROUP_SIZE = 5, SLIDE_INTERVAL_MS = 3000;
  var CACHE_KEY = "listing_v2_" + SHEET;
  var STD_KEYS = ["매물번호", "소재지", "지도용주소", "종류", "거래형태", "가격", "면적", "층/총층", "입주가능일",
    "방향", "방수/욕실수", "사용승인일", "주차", "관리비", "매물명/특징", "사진"];

  var listings = [], currentPage = 1, slideTimers = [];

  function $(id) { return document.getElementById(id); }
  function clearSlideTimers() { slideTimers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); slideTimers = []; }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function normalizeDriveImageUrl(url) {
    var t = String(url || "").trim();
    if (!t) return "";
    var f = t.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (f && f[1]) return "https://lh3.googleusercontent.com/d/" + f[1];
    var p = t.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (p && p[1] && t.indexOf("drive.google.com") >= 0) return "https://lh3.googleusercontent.com/d/" + p[1];
    return t;
  }
  // 사진 주소가 막히는 브라우저(삼성 인터넷 등) 대비: 주소 여러 개를 순서대로 시도합니다.
  // 1순위는 상가 페이지와 같은 형태(lh3 .../d/파일ID), 이후 크기 지정 → 드라이브 썸네일 → 드라이브 보기 주소
  function fallbackUrls(u) {
    var m = String(u).match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
    if (!m) return "";
    return ["https://lh3.googleusercontent.com/d/" + m[1] + "=w1000",
      "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1000",
      "https://drive.google.com/uc?export=view&id=" + m[1]].join("|");
  }
  // 사진이 안 열리면 다음 주소로 교체, 모두 실패하면 '사진 준비중'으로 대체 (inline onerror 와 점검 타이머가 함께 사용)
  window.primeImgNext = window.primeImgNext || function (img) {
    if (!img || !img.parentNode) return;
    var f = img.getAttribute("data-fb") || "";
    if (f) {
      var a = f.split("|");
      img.setAttribute("data-fb", a.slice(1).join("|"));
      img.src = a[0];
      return;
    }
    var box = img.parentNode;
    img.onerror = null;
    img.parentNode.removeChild(img);
    if (!box.querySelector("img") && !box.querySelector(".photo-placeholder")) {
      var ph = document.createElement("div");
      ph.className = "photo-placeholder";
      ph.innerHTML = '<div class="label">사진 준비중</div>';
      box.insertBefore(ph, box.firstChild);
    }
  };
  // 첫 사진이 5초 안에 뜨지 않으면(오류 없이 멈춘 경우 포함) 다음 주소를 시도합니다.
  function watchFirstPhotos() {
    [5000, 10000, 15000].forEach(function (ms) {
      slideTimers.push(setTimeout(function () {
        document.querySelectorAll(".card-thumb img.active").forEach(function (im) {
          if (im.getAttribute("src") && !(im.complete && im.naturalWidth > 0)) window.primeImgNext(im);
        });
      }, ms));
    });
  }
  function parsePhotoUrls(raw) {
    if (!raw) return [];
    return String(raw).split(/[\n,\s]+/).map(function (u) { return u.trim(); })
      .filter(function (u) { return /^https?:\/\//i.test(u); }).map(normalizeDriveImageUrl);
  }

  // ── 통합 매물장 항목 → 카드용 데이터 ──
  function itemToListing(it) {
    var v = function (k) { return String(it[k] == null ? "" : it[k]).trim(); };
    var d = HIDE_BLANK ? "" : "확인필요";
    var extras = [];
    Object.keys(it).forEach(function (k) {
      if (STD_KEYS.indexOf(k) < 0 && v(k)) extras.push([k, v(k)]);
    });
    return {
      location: v("소재지") || d, area: v("면적") || d, price: v("가격") || "문의", kind: v("종류") || d,
      tradeType: v("거래형태") || d, totalFloors: v("층/총층") || d, moveInDate: v("입주가능일") || d,
      roomsBaths: v("방수/욕실수") || d, approvalDate: v("사용승인일") || d, parking: v("주차") || d,
      maintenanceFee: v("관리비") || d, direction: v("방향") || d, listingNo: v("매물번호"),
      title: v("매물명/특징") || v("소재지") || "매물 정보", photoUrls: parsePhotoUrls(v("사진")), extras: extras
    };
  }
  function itemsToListings(items) { return items.map(itemToListing).reverse(); } // 최신 매물이 앞으로

  // ── 예전(통합 전) 원투룸 행 → 카드용 데이터 ──
  function legacyMapRow(rawCols) {
    var cols = rawCols.map(function (c) { return String(c == null ? "" : c).trim(); });
    var li = -1;
    for (var i = 0; i < cols.length; i++) { if (/^\d{8,10}$/.test(cols[i]) || /^[A-Za-z]{2,5}\d{3,8}$/.test(cols[i])) { li = i; break; } }
    var off = li >= 0 ? li - 12 : 0;
    var g = function (i) { return (cols[i + off] || "").trim(); };
    return {
      location: g(0) || "확인필요", area: g(1) || "확인필요", price: g(2) || "문의", kind: g(3) || "확인필요",
      tradeType: g(4) || "확인필요", totalFloors: g(5) || "확인필요", moveInDate: g(6) || "확인필요",
      roomsBaths: g(7) || "확인필요", approvalDate: g(8) || "확인필요", parking: g(9) || "확인필요",
      maintenanceFee: g(10) || "확인필요", direction: g(11) || "확인필요", listingNo: g(12),
      title: g(13) || g(0) || "매물 정보", photoUrls: parsePhotoUrls(cols.slice(14 + off).join(" ")), extras: []
    };
  }
  function legacyRowsToListings(rows) {
    if (rows.length <= 1) return [];
    return rows.slice(1).filter(function (r) {
      return Array.isArray(r) && r.filter(function (c) { return String(c == null ? "" : c).trim() !== ""; }).length >= 2;
    }).map(legacyMapRow).reverse();
  }

  // ── 필터 ──
  function getFiltered() {
    var tEl = $("filter-trade"), kEl = $("filter-kind");
    var t = tEl ? tEl.value : "", k = kEl ? kEl.value : "";
    return listings.filter(function (i) { return (!t || i.tradeType.indexOf(t) >= 0) && (!k || i.kind.indexOf(k) >= 0); });
  }

  // ── 사진 슬라이드 ──
  function initPhotoSliders() {
    clearSlideTimers();
    watchFirstPhotos();
    document.querySelectorAll('.card-thumb[data-multi-photo="true"]').forEach(function (box, idx) {
      var imgs = box.querySelectorAll("img"), dots = box.querySelectorAll(".slide-dot");
      if (imgs.length < 2) return;
      var cur = 0;
      var ensure = function (i) { var im = imgs[i]; if (im && im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); } };
      var st = setTimeout(function () {
        ensure(1);
        var timer = setInterval(function () {
          imgs[cur].classList.remove("active"); if (dots[cur]) dots[cur].classList.remove("active");
          cur = (cur + 1) % imgs.length; ensure(cur);
          imgs[cur].classList.add("active"); if (dots[cur]) dots[cur].classList.add("active");
          ensure((cur + 1) % imgs.length);
        }, SLIDE_INTERVAL_MS);
        slideTimers.push(timer);
      }, idx * 250);
      slideTimers.push(st);
    });
  }

  function renderPagination(total) {
    var el = $("pagination"), info = $("pagination-info");
    var totalPages = Math.ceil(total / ITEMS_PER_PAGE);
    if (totalPages <= 1) { el.innerHTML = ""; info.textContent = total > 0 ? "전체 " + total + "개 매물 표시 중" : ""; return; }
    var group = Math.ceil(currentPage / PAGE_GROUP_SIZE), start = (group - 1) * PAGE_GROUP_SIZE + 1, end = Math.min(totalPages, start + PAGE_GROUP_SIZE - 1);
    var h = "";
    h += '<button type="button" class="page-btn" ' + (currentPage === 1 ? "disabled" : "") + ' data-page="1" title="첫 페이지">&laquo;</button>';
    h += '<button type="button" class="page-btn" ' + (currentPage === 1 ? "disabled" : "") + ' data-page="' + (currentPage - 1) + '">&lt; 이전</button>';
    for (var p = start; p <= end; p++) h += '<button type="button" class="page-btn ' + (p === currentPage ? "active" : "") + '" data-page="' + p + '">' + p + "</button>";
    h += '<button type="button" class="page-btn" ' + (currentPage === totalPages ? "disabled" : "") + ' data-page="' + (currentPage + 1) + '">다음 &gt;</button>';
    h += '<button type="button" class="page-btn" ' + (currentPage === totalPages ? "disabled" : "") + ' data-page="' + totalPages + '" title="마지막 ' + totalPages + '페이지">&raquo;</button>';
    el.innerHTML = h;
    info.textContent = "페이지당 " + ITEMS_PER_PAGE + "개씩 표시 · 총 " + total + "개 매물 (" + totalPages + "페이지)";
    el.querySelectorAll(".page-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = Number(btn.getAttribute("data-page"));
        if (target >= 1 && target <= totalPages && target !== currentPage) {
          currentPage = target; render();
          $("section-2").scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });
  }

  function thumbHtml(item, cardIdx) {
    var urls = item.photoUrls || [];
    if (urls.length === 0)
      return '<div class="photo-placeholder"><div class="label">사진 준비중</div><div class="code">' + escapeHtml(item.listingNo) + "</div></div>";
    var imgs = urls.map(function (u, i) {
      var attr = i === 0 ? "src" : "data-src";
      // 첫 사진은 바로 불러오고(상가 페이지와 같은 방식), 나머지는 슬라이드 때 불러옵니다.
      var fb = fallbackUrls(u);
      return "<img " + attr + '="' + escapeHtml(u) + '" alt="' + escapeHtml(item.title) + " 사진 " + (i + 1) + '" class="' + (i === 0 ? "active" : "") + '" referrerpolicy="no-referrer"' + (fb ? ' data-fb="' + escapeHtml(fb) + '"' : '') + ' onerror="primeImgNext(this)" />';
    }).join("");
    var dots = urls.length >= 2
      ? '<div class="slide-dots">' + urls.map(function (_, i) { return '<span class="slide-dot ' + (i === 0 ? "active" : "") + '"></span>'; }).join("") + "</div>" : "";
    return imgs + dots;
  }

  function specHtml(item) {
    var rows = [
      ["소재지:", item.location, true], ["면적:", item.area], ["총 층수:", item.totalFloors], ["입주가능일:", item.moveInDate],
      ["방/욕실 수:", item.roomsBaths], ["사용승인일:", item.approvalDate], ["주차대수:", item.parking],
      ["관리비:", item.maintenanceFee], ["방향:", item.direction]
    ];
    (item.extras || []).forEach(function (e) { rows.push([e[0] + ":", e[1]]); });
    return rows.filter(function (r) { return !(HIDE_BLANK && !String(r[1] || "").trim()); }).map(function (r) {
      return "<li" + (r[2] ? ' class="full-width"' : "") + '><span class="spec-key">' + escapeHtml(r[0]) + '</span> <span class="spec-val">' + escapeHtml(r[1]) + "</span></li>";
    }).join("");
  }

  function render() {
    var grid = $("listing-grid"), countEl = $("result-count");
    var filtered = getFiltered();
    var totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    if (currentPage > totalPages) currentPage = 1;
    countEl.textContent = "총 " + filtered.length + "개 매물 (" + currentPage + "/" + totalPages + " 페이지)";
    if (filtered.length === 0) {
      clearSlideTimers();
      grid.innerHTML = '<div class="status-msg">' + (listings.length === 0
        ? "현재 등록된 매물이 없습니다.<br>전화로 문의해 주시면 안내해 드리겠습니다." : "선택한 조건에 해당하는 매물이 없습니다.") + "</div>";
      renderPagination(0); return;
    }
    var s = (currentPage - 1) * ITEMS_PER_PAGE;
    grid.innerHTML = filtered.slice(s, s + ITEMS_PER_PAGE).map(function (item, n) {
      var multi = (item.photoUrls || []).length >= 2;
      return '<article class="listing-card"><div class="card-thumb" data-multi-photo="' + multi + '">' + thumbHtml(item, n) + "</div>" +
        '<div class="card-body"><div class="badge-row"><span class="trade-badge">' + escapeHtml(item.tradeType) + '</span><span class="kind-text">' + escapeHtml(item.kind) + "</span></div>" +
        '<div class="price-text">' + escapeHtml(item.price) + '</div><div class="title-text">' + escapeHtml(item.title) + "</div>" +
        '<ul class="spec-list">' + specHtml(item) + "</ul>" +
        '<div class="card-footer-meta">' + (item.listingNo ? "매물번호: " + escapeHtml(item.listingNo) : "") + "</div></div></article>";
    }).join("");
    renderPagination(filtered.length);
    initPhotoSliders();
  }

  // ── 데이터 불러오기 (fetch 실패 시 JSONP 로 재시도) ──
  function fetchByJsonp(baseUrl) {
    return new Promise(function (resolve, reject) {
      var cb = "primeListingsCb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
      var script = document.createElement("script");
      var cleanup = function () { try { delete window[cb]; } catch (_) { window[cb] = undefined; } if (script.parentNode) script.parentNode.removeChild(script); };
      var tid = setTimeout(function () { cleanup(); reject(new Error("응답 시간 초과")); }, 12000);
      window[cb] = function (data) { clearTimeout(tid); cleanup(); resolve(data); };
      script.onerror = function () { clearTimeout(tid); cleanup(); reject(new Error("JSONP 로드 실패")); };
      script.src = baseUrl + (baseUrl.indexOf("?") >= 0 ? "&" : "?") + "callback=" + cb + "&t=" + Date.now();
      document.body.appendChild(script);
    });
  }
  function fetchData(url) {
    var u = url + (url.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    return fetch(u, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).catch(function () { return fetchByJsonp(url); });
  }

  function loadListings() {
    var grid = $("listing-grid"), countEl = $("result-count");
    var useApi = !!API;
    if (!useApi && !LEGACY_URL) {
      countEl.textContent = "준비중";
      grid.innerHTML = '<div class="status-msg">매물 연동이 아직 설정되지 않았습니다.</div>';
      return Promise.resolve();
    }
    var key = useApi ? CACHE_KEY : LEGACY_CACHE_KEY;
    var field = useApi ? "items" : "rows";
    var convert = useApi ? itemsToListings : legacyRowsToListings;
    var minLen = useApi ? 1 : 2;
    var url = useApi ? API + (API.indexOf("?") >= 0 ? "&" : "?") + "sheet=" + encodeURIComponent(SHEET) : LEGACY_URL;

    // 1) 지난 방문 때 저장해 둔 매물이 있으면 먼저 표시
    var cached = null, shown = false;
    try { cached = JSON.parse(localStorage.getItem(key) || "null"); } catch (_) {}
    if (cached && Array.isArray(cached[field]) && cached[field].length >= minLen) {
      listings = convert(cached[field]); currentPage = 1; render(); shown = true;
    }
    // 2) 최신 데이터를 받아 달라졌을 때만 갱신
    return fetchData(url).then(function (data) {
      if (!data || data.ok === false || !Array.isArray(data[field]))
        throw new Error(data && data.error ? data.error : "시트 데이터 형식 오류");
      var changed = !shown || JSON.stringify(cached[field]) !== JSON.stringify(data[field]);
      if (changed) { var keep = currentPage; listings = convert(data[field]); currentPage = shown ? keep : 1; render(); }
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), [field]: data[field] })); } catch (_) {}
    }).catch(function (err) {
      if (shown) return; // 저장본이 보이는 중이면 조용히 유지
      countEl.textContent = "불러오기 실패";
      grid.innerHTML = '<div class="status-msg">매물 데이터를 불러오지 못했습니다.<br>잠시 후 다시 시도해 주세요.<br><small style="color:#64748b;">상세: ' + escapeHtml(err && err.message ? err.message : err) + "</small></div>";
      $("pagination").innerHTML = ""; $("pagination-info").textContent = "";
    });
  }

  ["filter-trade", "filter-kind"].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener("change", function () { currentPage = 1; render(); });
  });
  loadListings();
})();
