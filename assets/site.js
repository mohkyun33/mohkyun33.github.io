// 공통 헤더/푸터/카드 렌더링. 각 페이지는 <body data-root="../" data-page="apt"> 만 지정하면 됩니다.
(function () {
  // ▼ 매물접수 주소: 따옴표 안에 붙여넣으세요. 비워 두면 그 버튼은 숨겨집니다.
  var TALK_URL  = "https://talk.naver.com/profile/w8bjjw5";   // 네이버 톡톡
  var KAKAO_URL = "https://open.kakao.com/o/sQ09SG2i";   // 카카오 오픈채팅
  var S = window.SITE, C = window.CATEGORIES;
  var root = document.body.dataset.root || "";
  var page = document.body.dataset.page || "";
  function href(c) { return /^https?:/.test(c.url) ? c.url : root + c.url; }
  function link(c, cls) {
    if (c.status !== "active") return '<span class="' + cls + ' off">' + c.title + '</span>';
    return '<a class="' + cls + (c.id === page ? " on" : "") + '" href="' + href(c) + '"' +
      (c.external ? ' target="_blank" rel="noopener"' : "") + ">" + c.title + "</a>";
  }
  function chip(url, cls, text, name) {
    return url ? '<a class="chip ' + cls + '" href="' + url + '" target="_blank" rel="noopener" aria-label="' + name + '로 매물접수">💬 ' + text + "</a>" : "";
  }
  var ask = chip(TALK_URL, "talk", "톡톡", "네이버 톡톡") + chip(KAKAO_URL, "kakao", "카톡", "카카오 오픈채팅");
  if (ask) ask = '<div class="ask"><span>매물접수</span>' + ask + "</div>";
  var h = document.getElementById("site-header");
  if (h) h.innerHTML =
    '<div class="bar"><a class="brand" href="' + root + 'index.html">' + S.name + "</a>" +
    '<nav>' + C.map(function (c) { return link(c, "nav-i"); }).join("") + "</nav>" +
    ask +
    '<a class="call" href="tel:' + S.phone + '" aria-label="전화 ' + S.phone + '">📞<span class="num"> ' + S.phone + "</span></a></div>";
  var f = document.getElementById("site-footer");
  if (f) f.innerHTML =
    "<p><b>" + S.office + "</b> | 대표 공인중개사: " + S.ceo + " | 등록번호: " + S.license + "</p>" +
    "<p>소재지: " + S.address + "</p>" +
    '<p><a class="btn" href="tel:' + S.phone + '">📞 전화연결 · ' + S.phone + "</a></p>" +
    "<p class=\"hint\">💡 매물번호를 말씀해 주시면 더욱 신속하고 정확한 상담이 가능합니다.</p>";
  var ART = {shop: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="24" y="30" width="72" height="42" fill="#fff"/><rect x="18" y="20" width="84" height="14" fill="#f97316"/><rect x="18" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="32" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="46" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="60" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="74" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="88" y="20" width="7" height="14" fill="#fff" opacity=".85"/><rect x="34" y="42" width="22" height="30" fill="#c2410c"/><rect x="64" y="42" width="24" height="16" fill="#fed7aa"/></svg>',oneroom: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="30" y="16" width="60" height="56" fill="#fff"/><rect x="26" y="12" width="68" height="6" fill="#1d4ed8"/><rect x="38" y="26" width="12" height="9" fill="#bfdbfe"/><rect x="58" y="26" width="12" height="9" fill="#bfdbfe"/><rect x="78" y="26" width="12" height="9" fill="#bfdbfe"/><rect x="38" y="42" width="12" height="9" fill="#bfdbfe"/><rect x="58" y="42" width="12" height="9" fill="#bfdbfe"/><rect x="78" y="42" width="12" height="9" fill="#bfdbfe"/><rect x="38" y="58" width="12" height="9" fill="#bfdbfe"/><rect x="58" y="58" width="12" height="9" fill="#bfdbfe"/><rect x="78" y="58" width="12" height="9" fill="#bfdbfe"/><rect x="52" y="58" width="16" height="14" fill="#3b82f6"/></svg>',apt: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="40" y="6" width="40" height="66" fill="#fff"/><rect x="34" y="62" width="14" height="10" fill="#6d28d9"/><rect x="72" y="52" width="16" height="20" fill="#6d28d9"/><rect x="46" y="12" width="7" height="6" fill="#8b5cf6"/><rect x="58" y="12" width="7" height="6" fill="#8b5cf6"/><rect x="70" y="12" width="7" height="6" fill="#8b5cf6"/><rect x="46" y="22" width="7" height="6" fill="#8b5cf6"/><rect x="58" y="22" width="7" height="6" fill="#8b5cf6"/><rect x="70" y="22" width="7" height="6" fill="#8b5cf6"/><rect x="46" y="32" width="7" height="6" fill="#8b5cf6"/><rect x="58" y="32" width="7" height="6" fill="#8b5cf6"/><rect x="70" y="32" width="7" height="6" fill="#8b5cf6"/><rect x="46" y="42" width="7" height="6" fill="#8b5cf6"/><rect x="58" y="42" width="7" height="6" fill="#8b5cf6"/><rect x="70" y="42" width="7" height="6" fill="#8b5cf6"/><rect x="46" y="52" width="7" height="6" fill="#8b5cf6"/><rect x="58" y="52" width="7" height="6" fill="#8b5cf6"/><rect x="70" y="52" width="7" height="6" fill="#8b5cf6"/></svg>',presale: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="40" y="6" width="40" height="66" fill="#fff"/><rect x="34" y="62" width="14" height="10" fill="#0f766e"/><rect x="72" y="52" width="16" height="20" fill="#0f766e"/><rect x="46" y="12" width="7" height="6" fill="#2dd4bf"/><rect x="58" y="12" width="7" height="6" fill="#2dd4bf"/><rect x="70" y="12" width="7" height="6" fill="#2dd4bf"/><rect x="46" y="22" width="7" height="6" fill="#2dd4bf"/><rect x="58" y="22" width="7" height="6" fill="#2dd4bf"/><rect x="70" y="22" width="7" height="6" fill="#2dd4bf"/><rect x="46" y="32" width="7" height="6" fill="#2dd4bf"/><rect x="58" y="32" width="7" height="6" fill="#2dd4bf"/><rect x="70" y="32" width="7" height="6" fill="#2dd4bf"/><rect x="46" y="42" width="7" height="6" fill="#2dd4bf"/><rect x="58" y="42" width="7" height="6" fill="#2dd4bf"/><rect x="70" y="42" width="7" height="6" fill="#2dd4bf"/><rect x="46" y="52" width="7" height="6" fill="#2dd4bf"/><rect x="58" y="52" width="7" height="6" fill="#2dd4bf"/><rect x="70" y="52" width="7" height="6" fill="#2dd4bf"/></svg>',building: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="16" y="22" width="88" height="50" fill="#fff"/><path d="M12 22 L60 6 L108 22Z" fill="#b45309"/><rect x="24" y="30" width="12" height="10" fill="#fde68a"/><rect x="44" y="30" width="12" height="10" fill="#fde68a"/><rect x="64" y="30" width="12" height="10" fill="#fde68a"/><rect x="84" y="30" width="12" height="10" fill="#fde68a"/><rect x="24" y="50" width="12" height="10" fill="#fde68a"/><rect x="44" y="50" width="12" height="10" fill="#fde68a"/><rect x="64" y="50" width="12" height="10" fill="#fde68a"/><rect x="84" y="50" width="12" height="10" fill="#fde68a"/><rect x="52" y="56" width="16" height="16" fill="#f59e0b"/></svg>',land: '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M0 72 Q30 44 60 58 T120 50 V80 H0Z" fill="#22c55e"/><path d="M0 76 Q40 60 80 68 T120 64 V80 H0Z" fill="#15803d"/><rect x="82" y="36" width="3" height="26" fill="#15803d"/><rect x="85" y="36" width="20" height="12" fill="#fff"/><circle cx="34" cy="38" r="12" fill="#15803d"/><rect x="33" y="48" width="3" height="12" fill="#15803d"/></svg>',redev: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="14" y="40" width="30" height="32" fill="#fff"/><rect x="20" y="48" width="7" height="7" fill="#fecdd3"/><rect x="31" y="48" width="7" height="7" fill="#fecdd3"/><rect x="20" y="60" width="7" height="12" fill="#be123c"/><rect x="62" y="22" width="44" height="50" fill="#fff"/><rect x="68" y="30" width="8" height="7" fill="#fda4af"/><rect x="82" y="30" width="8" height="7" fill="#fda4af"/><rect x="96" y="30" width="6" height="7" fill="#fda4af"/><rect x="68" y="44" width="8" height="7" fill="#fda4af"/><rect x="82" y="44" width="8" height="7" fill="#fda4af"/><rect x="96" y="44" width="6" height="7" fill="#fda4af"/><rect x="80" y="58" width="12" height="14" fill="#be123c"/><rect x="52" y="8" width="3" height="64" fill="#9f1239"/><rect x="36" y="8" width="38" height="3" fill="#9f1239"/><rect x="38" y="11" width="2" height="12" fill="#9f1239"/><rect x="36" y="23" width="6" height="5" fill="#f59e0b"/></svg>'};
  var CC = {shop: "--c:#c2410c;--b1:#fff1e6;--b2:#ffd9b8",oneroom: "--c:#1d4ed8;--b1:#e8f1ff;--b2:#c7dcff",apt: "--c:#6d28d9;--b1:#f1ecff;--b2:#d9ccff",presale: "--c:#0f766e;--b1:#effcf9;--b2:#c2f3ea",building: "--c:#b45309;--b1:#fff7de;--b2:#ffe7a3",land: "--c:#15803d;--b1:#e9fbef;--b2:#c3f0d2",redev: "--c:#be123c;--b1:#fff1f3;--b2:#ffd0d9"};
  var g = document.getElementById("cards");
  if (g) g.innerHTML = C.map(function (c) {
    var on = c.status === "active";
    var inner = '<div class="cat-art">' + (ART[c.id] || c.icon) + '<span class="cat-tag">' + (c.tag || "") + "</span></div>" +
      "<h3>" + c.title + "</h3><p>" + c.desc + "</p>" +
      (on ? '<span class="cat-go">매물 보러가기 →</span>' : '<span class="cat-soon">준비중</span>');
    return on
      ? '<a class="cat" style="' + (CC[c.id] || "") + '" href="' + href(c) + '"' + (c.external ? ' target="_blank" rel="noopener"' : "") + ">" + inner + "</a>"
      : '<div class="cat off" style="' + (CC[c.id] || "") + '">' + inner + "</div>";
  }).join("");
  document.querySelectorAll("[data-site]").forEach(function (e) { e.textContent = S[e.dataset.site] || ""; });
  document.querySelectorAll("[data-tel]").forEach(function (e) { e.href = "tel:" + S.phone; });
  document.querySelectorAll("[data-map]").forEach(function (e) { e.href = "https://map.kakao.com/?q=" + encodeURIComponent(S.address.replace(/\(.*?\)/g, "")); });
})();
