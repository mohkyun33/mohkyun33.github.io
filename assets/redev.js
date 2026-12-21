// 재개발 매물 목록 페이지 (land.js 와 같은 방식)
// 사용: <body data-sheet="재개발"> — 데이터: window.LISTING_API (통합 매물장 웹앱) 의 ?sheet=재개발
// 카드에는 아래에 지정한 항목만 표시합니다(시트에서 내려온 다른 값은 화면에 쓰지 않음).
// 웹앱은 [공개] 표시와 공백을 지워서 내려줍니다. 예) [공개]구역명 -> "구역명"
// 혹시 밑줄(_)이나 공백 차이가 있어도 읽을 수 있도록, 열 제목은 [공개]·공백·밑줄·슬래시를 뺀 형태로 비교합니다.
(function () {
  var body = document.body;
  var SHEET = body.dataset.sheet || "재개발";
  var PHONE = (window.SITE && window.SITE.phone) || "010-5788-0894";
  var API = String(window.LISTING_API || "").trim();
  var ITEMS_PER_PAGE = 8, PAGE_GROUP_SIZE = 5, SLIDE_INTERVAL_MS = 3000;
  var CACHE_KEY = "redev_v2_" + SHEET;
  var HIDDEN_STATUS = ["거래완료", "완료", "계약완료", "숨김", "비공개"];
  var KEYS = ["상태", "매물번호", "거래형태", "종류", "소재지", "면적", "가격", "매물명/특징", "사진",
    "구역명", "사업단계", "신청평형", "대지지분", "권리가액", "프리미엄", "기보증금_대출", "초기실투자금",
    "추가분담금_총매수가", "승계가능여부", "권리산정기준일", "상세설명",
    // 기존 건축물 필수 기재사항(공인중개사법 시행령 제17조의2) — 펼침 메뉴에 표시
    "층/총층", "입주가능일", "방향", "방수/욕실수", "사용승인일", "주차", "관리비"];

  var listings = [], currentPage = 1, slideTimers = [];

  function $(id) { return document.getElementById(id); }
  function norm(k) { return String(k == null ? "" : k).replace(/^\[공개\]/, "").replace(/[\s_\/]/g, ""); }
  var WANT = {}; KEYS.forEach(function (k) { WANT[norm(k)] = 1; });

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

  function toListing(it) {
    var m = {};
    Object.keys(it).forEach(function (k) { m[norm(k)] = it[k]; });
    var v = function (k) { var x = m[norm(k)]; return String(x == null ? "" : x).trim(); };
    var zone = v("구역명");
    return {
      listingNo: v("매물번호"), tradeType: v("거래형태"), kind: v("종류"), location: v("소재지"), area: v("면적"),
      price: v("가격") || "문의",
      title: v("매물명/특징") || (zone ? zone + " 재개발 매물" : "재개발 매물"),
      zone: zone, stage: v("사업단계"), pyeong: v("신청평형"), landShare: v("대지지분"),
      right: v("권리가액"), premium: v("프리미엄"), depositLoan: v("기보증금_대출"), invest: v("초기실투자금"),
      extraTotal: v("추가분담금_총매수가"), succ: v("승계가능여부"), baseDate: v("권리산정기준일"),
      desc: v("상세설명"), photoUrls: parsePhotoUrls(v("사진")),
      floor: v("층/총층"), moveIn: v("입주가능일"), direction: v("방향"), rooms: v("방수/욕실수"),
      useDate: v("사용승인일"), parking: v("주차"), mgmt: v("관리비")
    };
  }
  function itemsToListings(items) {
    return items.filter(function (it) {
      var st = "";
      Object.keys(it).forEach(function (k) { if (norm(k) === "상태") st = String(it[k] == null ? "" : it[k]).trim(); });
      return HIDDEN_STATUS.indexOf(st) < 0;
    }).map(toListing).reverse(); // 최신 매물이 앞으로
  }

  // ---- 필터 (구역명 / 사업단계 / 종류 — 시트 값으로 자동 생성) ----
  var FILTERS = [["filter-zone", "zone"], ["filter-stage", "stage"], ["filter-kind", "kind"]];
  function buildFilterOptions() {
    FILTERS.forEach(function (f) {
      var el = $(f[0]); if (!el) return;
      var keep = el.value, seen = {}, vals = [];
      listings.forEach(function (i) { var x = i[f[1]]; if (x && !seen[x]) { seen[x] = 1; vals.push(x); } });
      vals.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
      el.innerHTML = '<option value="">전체</option>' + vals.map(function (x) {
        return '<option value="' + escapeHtml(x) + '">' + escapeHtml(x) + "</option>";
      }).join("");
      if (keep && seen[keep]) el.value = keep;
    });
  }
  function getFiltered() {
    var sel = FILTERS.map(function (f) { var el = $(f[0]); return [f[1], el ? el.value : ""]; });
    return listings.filter(function (i) {
      return sel.every(function (s) { return !s[1] || i[s[0]] === s[1]; });
    });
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

  // 프리미엄 / 초기실투자금은 눈에 띄는 박스로 따로 표시
  function moneyHtml(item) {
    var boxes = [["프리미엄", item.premium], ["초기 실투자금", item.invest]].filter(function (r) { return r[1]; });
    if (!boxes.length) return "";
    return '<div class="money-grid">' + boxes.map(function (r) {
      return '<div class="money-box' + (boxes.length === 1 ? " only" : "") + '"><span class="money-key">' + escapeHtml(r[0]) + '</span><span class="money-val">' + escapeHtml(r[1]) + "</span></div>";
    }).join("") + "</div>";
  }

  function specHtml(item) {
    var rows = [
      ["소재지:", item.location, true], ["신청평형:", item.pyeong], ["대지지분:", item.landShare],
      ["면적:", item.area], ["권리가액:", item.right], ["승계가능여부:", item.succ],
      ["권리산정기준일:", item.baseDate, true],
      ["기보증금·대출:", item.depositLoan, true], ["추가분담금·총매수가:", item.extraTotal, true]
    ];
    return rows.filter(function (r) { return String(r[1] || "").trim(); }).map(function (r) {
      return "<li" + (r[2] ? ' class="full-width"' : "") + '><span class="spec-key">' + escapeHtml(r[0]) + '</span> <span class="spec-val">' + escapeHtml(r[1]) + "</span></li>";
    }).join("");
  }

  // 기존 건축물 필수 기재사항 (공인중개사법 시행령 제17조의2) — "상세설명 보기" 펼침 메뉴 안에 표시
  // 값이 비어 있어도 항목은 항상 보여주고, 비어 있으면 "확인필요"로 표시합니다.
  function buildingHtml(item) {
    var rows = [
      ["소재지", item.location, true], ["면적", item.area],
      ["가격", item.price === "문의" ? "" : item.price], ["종류", item.kind],
      ["거래형태", item.tradeType], ["해당 층 / 총 층수", item.floor],
      ["사용승인일", item.useDate], ["방향", item.direction],
      ["방 / 욕실 수", item.rooms], ["입주가능일", item.moveIn],
      ["주차대수", item.parking], ["관리비", item.mgmt]
    ];
    var li = rows.map(function (r) {
      var val = String(r[1] || "").trim();
      return "<li" + (r[2] ? ' class="full"' : "") + '><span class="bld-key">' + escapeHtml(r[0]) + ':</span> ' +
        (val ? '<span class="bld-val">' + escapeHtml(val) + "</span>" : '<span class="bld-val empty">확인필요</span>') + "</li>";
    }).join("");
    return '<div class="bld-box"><div class="bld-title">기존 건축물 필수 기재사항</div><ul class="bld-grid">' + li + "</ul>" +
      '<div class="bld-note">※ 재개발 구역 내 기존(종전) 건축물 기준 정보입니다. 정확한 내용은 건축물대장 등 공부를 확인해 안내해 드립니다.</div>' +
      "</div>";
  }

  function footerHtml(item) {
    var no = item.listingNo ? "매물번호: " + escapeHtml(item.listingNo) + " · " : "";
    return '<div class="card-footer-meta">' + no + '<a class="redev-call" href="tel:' + escapeHtml(PHONE) + '">📞 문의 ' + escapeHtml(PHONE) + "</a></div>";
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
        ? "현재 등록된 재개발 매물이 없습니다.<br>전화로 문의해 주시면 안내해 드리겠습니다."
        : "선택한 조건에 해당하는 매물이 없습니다.<br>다른 조건을 선택하시거나 전화로 문의해 주세요.") + "</div>";
      renderPagination(0); return;
    }
    var s = (currentPage - 1) * ITEMS_PER_PAGE;
    grid.innerHTML = filtered.slice(s, s + ITEMS_PER_PAGE).map(function (item, n) {
      var multi = (item.photoUrls || []).length >= 2;
      var more = '<details class="redev-more"><summary>상세설명 보기</summary>' + buildingHtml(item) +
        (item.desc ? '<div class="bld-title bld-desc-title">상세설명</div><p>' + escapeHtml(item.desc) + "</p>" : "") + "</details>";
      var badge = item.stage || item.tradeType || "재개발";
      return '<article class="listing-card"><div class="card-thumb" data-multi-photo="' + multi + '">' + thumbHtml(item, n) + "</div>" +
        '<div class="card-body"><div class="badge-row"><span class="trade-badge">' + escapeHtml(badge) + '</span><span class="kind-text">' + escapeHtml(item.kind) + "</span></div>" +
        (item.zone ? '<div class="zone-text">📍 ' + escapeHtml(item.zone) + "</div>" : "") +
        '<div class="price-text">' + escapeHtml(item.price) + '</div><div class="title-text">' + escapeHtml(item.title) + "</div>" +
        moneyHtml(item) + '<ul class="spec-list">' + specHtml(item) + "</ul>" + more + footerHtml(item) + "</div></article>";
    }).join("");
    renderPagination(filtered.length);
    initPhotoSliders();
  }

  function applyListings(items, keepPage) {
    listings = itemsToListings(items);
    buildFilterOptions();
    currentPage = keepPage || 1;
    render();
  }

  function fetchByJsonp(baseUrl) {
    return new Promise(function (resolve, reject) {
      var cb = "primeRedevCb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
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
      applyListings(cached.items); shown = true;
    }
    return fetchData(url).then(function (data) {
      if (!data || data.ok === false || !Array.isArray(data.items))
        throw new Error(data && data.error ? data.error : "시트 데이터 형식 오류");
      var slim = data.items.map(function (it) {
        var o = {}; Object.keys(it).forEach(function (k) { if (WANT[norm(k)] && it[k] != null) o[k] = it[k]; }); return o;
      });
      var changed = !shown || JSON.stringify(cached.items) !== JSON.stringify(slim);
      if (changed) applyListings(slim, shown ? currentPage : 1);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items: slim })); } catch (_) {}
    }).catch(function (err) {
      if (shown) return;
      countEl.textContent = "불러오기 실패";
      grid.innerHTML = '<div class="status-msg">매물 데이터를 불러오지 못했습니다.<br>잠시 후 다시 시도해 주세요.<br><small style="color:#64748b;">상세: ' + escapeHtml(err && err.message ? err.message : err) + "</small></div>";
      $("pagination").innerHTML = ""; $("pagination-info").textContent = "";
    });
  }

  FILTERS.forEach(function (f) {
    var el = $(f[0]);
    if (el) el.addEventListener("change", function () { currentPage = 1; render(); });
  });
  loadListings();
})();
