// 토지 매물 목록 페이지 
// 사용: <body data-sheet="토지" data-region="대전"> — data-region 은 처음 보여줄 지역(없으면 전체)
// 데이터: window.LISTING_API (통합 매물장 웹앱) 의 ?sheet=토지
// 카드에는 아래에 지정한 항목만 표시합니다(시트에서 내려온 다른 값은 화면에 쓰지 않음).
(function () {
  var body = document.body;
  var SHEET = body.dataset.sheet || "토지";
  var DEFAULT_REGION = body.dataset.region || "";
  var PHONE = (window.SITE && window.SITE.phone) || "010-5788-0894";
  var API = String(window.LISTING_API || "").trim();
  var ITEMS_PER_PAGE = 8, PAGE_GROUP_SIZE = 5, SLIDE_INTERVAL_MS = 3000;
  var CACHE_KEY = "land_v3_" + SHEET;
  var HIDDEN_STATUS = ["거래완료", "완료", "계약완료", "숨김", "비공개"];
  // 시트 열 제목이 [공개]지목별 내역 이어도 웹앱은 공백을 제거해 "지목별내역"으로 내려줍니다.
  var KEYS = ["상태", "매물번호", "거래형태", "종류", "소재지", "면적", "가격", "용도지역", "지목별내역", "지목별 내역", "도로접면", "매물명/특징", "상세설명", "사진", "지역", "지도용주소"];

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

  // ---- 지역 분류 (필터용) ----
  // 소재지(없으면 지도용주소)에서 지역명을 찾아 분류합니다. 예) "논산시 벌곡면" → 논산, "대전 서구" → 대전
  // 목록에 없는 충청권(천안·아산·충주 등)은 "충청", 충청권 밖은 "전국" 으로 분류합니다.
  // 시트에 [공개]지역 열을 만들고 위 12개 중 하나를 적으면 그 값이 우선합니다.
  var REGIONS = ["대전", "논산", "금산", "옥천", "영동", "공주", "부여", "계룡", "세종", "청주", "충청", "전국"];
  var REGION_PATTERNS = REGIONS.slice(0, 10).map(function (r) {
    return [r, new RegExp("(^|[\\s,(])" + r + "(특별자치시|광역시|특별시|시|군)?(?=[\\s,)]|$)")];
  });
  var CHUNGCHEONG_RE = /충청|충남|충북|천안|아산|보령|서산|당진|태안|홍성|예산|청양|서천|충주|제천|보은|괴산|증평|진천|음성|단양/;
  function detectRegion(explicit, location, mapAddr) {
    explicit = String(explicit || "").trim();
    if (REGIONS.indexOf(explicit) >= 0) return explicit;
    var texts = [String(location || ""), String(mapAddr || "")];
    for (var t = 0; t < texts.length; t++) {
      var best = null, bestIdx = 1e9;
      REGION_PATTERNS.forEach(function (p) {
        var m = p[1].exec(texts[t]);
        if (m && m.index < bestIdx) { best = p[0]; bestIdx = m.index; }
      });
      if (best) return best;
    }
    var all = texts.join(" ").trim();
    if (!all) return "";
    return CHUNGCHEONG_RE.test(all) ? "충청" : "전국";
  }

  function toListing(it) {
    var v = function (k) { return String(it[k] == null ? "" : it[k]).trim(); };
    return {
      listingNo: v("매물번호"), tradeType: v("거래형태"), kind: v("종류"), location: v("소재지"),
      region: detectRegion(v("지역"), v("소재지"), v("지도용주소")),
      area: v("면적"), price: v("가격") || "문의", zone: v("용도지역"), detail: v("지목별내역") || v("지목별 내역"),
      road: v("도로접면"), title: v("매물명/특징") || v("소재지") || "토지 매물", desc: v("상세설명"),
      photoUrls: parsePhotoUrls(v("사진"))
    };
  }
  function itemsToListings(items) {
    return items.filter(function (it) {
      return HIDDEN_STATUS.indexOf(String(it["상태"] || "").trim()) < 0;
    }).map(toListing).reverse(); // 최신 매물이 앞으로
  }

  function getFiltered() {
    var rEl = $("filter-region");
    var r = rEl ? rEl.value : "";
    return listings.filter(function (i) { return !r || i.region === r; });
  }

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
      ["소재지:", item.location, true], ["면적:", item.area, true], ["용도지역:", item.zone, true],
      ["지목별 내역:", item.detail, true], ["도로접면:", item.road]
    ];
    return rows.filter(function (r) { return String(r[1] || "").trim(); }).map(function (r) {
      return "<li" + (r[2] ? ' class="full-width"' : "") + '><span class="spec-key">' + escapeHtml(r[0]) + '</span> <span class="spec-val">' + escapeHtml(r[1]) + "</span></li>";
    }).join("");
  }

  function footerHtml(item) {
    var no = item.listingNo ? "매물번호: " + escapeHtml(item.listingNo) + " · " : "";
    return '<div class="card-footer-meta">' + no + '<a class="land-call" href="tel:' + escapeHtml(PHONE) + '">📞 문의 ' + escapeHtml(PHONE) + "</a></div>";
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
        ? "현재 등록된 매물이 없습니다.<br>전화로 문의해 주시면 안내해 드리겠습니다."
        : "선택한 조건에 해당하는 매물이 없습니다.<br>다른 거래형태를 선택하시거나 전화로 문의해 주세요.") + "</div>";
      renderPagination(0); return;
    }
    var s = (currentPage - 1) * ITEMS_PER_PAGE;
    grid.innerHTML = filtered.slice(s, s + ITEMS_PER_PAGE).map(function (item, n) {
      var multi = (item.photoUrls || []).length >= 2;
      var more = item.desc
        ? '<details class="land-more"><summary>상세설명 보기</summary><p>' + escapeHtml(item.desc) + "</p></details>" : "";
      return '<article class="listing-card"><div class="card-thumb" data-multi-photo="' + multi + '">' + thumbHtml(item, n) + "</div>" +
        '<div class="card-body"><div class="badge-row"><span class="trade-badge">' + escapeHtml(item.tradeType) + '</span><span class="kind-text">' + escapeHtml(item.kind) + "</span></div>" +
        '<div class="price-text">' + escapeHtml(item.price) + '</div><div class="title-text">' + escapeHtml(item.title) + "</div>" +
        '<ul class="spec-list">' + specHtml(item) + "</ul>" + more + footerHtml(item) + "</div></article>";
    }).join("");
    renderPagination(filtered.length);
    initPhotoSliders();
  }

  function fetchByJsonp(baseUrl) {
    return new Promise(function (resolve, reject) {
      var cb = "primeLandCb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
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
    if (!API) {
      countEl.textContent = "준비중";
      grid.innerHTML = '<div class="status-msg">매물 연동이 아직 설정되지 않았습니다.<br>전화로 문의해 주시면 안내해 드리겠습니다.</div>';
      return Promise.resolve();
    }
    var url = API + (API.indexOf("?") >= 0 ? "&" : "?") + "sheet=" + encodeURIComponent(SHEET);
    var cached = null, shown = false;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (_) {}
    if (cached && Array.isArray(cached.items) && cached.items.length >= 1) {
      listings = itemsToListings(cached.items); currentPage = 1; render(); shown = true;
    }
    return fetchData(url).then(function (data) {
      if (!data || data.ok === false || !Array.isArray(data.items))
        throw new Error(data && data.error ? data.error : "시트 데이터 형식 오류");
      var slim = data.items.map(function (it) {
        var o = {}; KEYS.forEach(function (k) { if (it[k] != null) o[k] = it[k]; }); return o;
      });
      var changed = !shown || JSON.stringify(cached.items) !== JSON.stringify(slim);
      if (changed) { var keep = currentPage; listings = itemsToListings(slim); currentPage = shown ? keep : 1; render(); }
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items: slim })); } catch (_) {}
    }).catch(function (err) {
      if (shown) return;
      countEl.textContent = "불러오기 실패";
      grid.innerHTML = '<div class="status-msg">매물 데이터를 불러오지 못했습니다.<br>잠시 후 다시 시도해 주세요.<br><small style="color:#64748b;">상세: ' + escapeHtml(err && err.message ? err.message : err) + "</small></div>";
      $("pagination").innerHTML = ""; $("pagination-info").textContent = "";
    });
  }

  var st = document.createElement("style");
  st.textContent = ".land-more{margin:10px 0 0;font-size:.92em}.land-more summary{cursor:pointer;font-weight:600}" +
    ".land-more p{margin:8px 0 0;line-height:1.6;white-space:pre-line}.land-call{font-weight:700;text-decoration:none}";
  document.head.appendChild(st);

  var regionEl = $("filter-region");
  if (regionEl) {
    if (DEFAULT_REGION) regionEl.value = DEFAULT_REGION;
    regionEl.addEventListener("change", function () { currentPage = 1; render(); });
  }
  loadListings();
})();
