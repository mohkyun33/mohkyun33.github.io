// 공통 헤더/푸터/카드 렌더링. 각 페이지는 <body data-root="../" data-page="apt"> 만 지정하면 됩니다.
(function () {
  var S = window.SITE, C = window.CATEGORIES;
  var root = document.body.dataset.root || "";
  var page = document.body.dataset.page || "";
  function href(c) { return /^https?:/.test(c.url) ? c.url : root + c.url; }
  function link(c, cls) {
    if (c.status !== "active") return '<span class="' + cls + ' off">' + c.title + '</span>';
    return '<a class="' + cls + (c.id === page ? " on" : "") + '" href="' + href(c) + '"' +
      (c.external ? ' target="_blank" rel="noopener"' : "") + ">" + c.title + "</a>";
  }
  var h = document.getElementById("site-header");
  if (h) h.innerHTML =
    '<div class="bar"><a class="brand" href="' + root + 'index.html">' + S.name + "</a>" +
    '<nav>' + C.map(function (c) { return link(c, "nav-i"); }).join("") + "</nav>" +
    '<a class="call" href="tel:' + S.phone + '">📞 ' + S.phone + "</a></div>";
  var f = document.getElementById("site-footer");
  if (f) f.innerHTML =
    "<p><b>" + S.office + "</b> | 대표 공인중개사: " + S.ceo + " | 등록번호: " + S.license + "</p>" +
    "<p>소재지: " + S.address + "</p>" +
    '<p><a class="btn" href="tel:' + S.phone + '">📞 전화연결 · ' + S.phone + "</a></p>" +
    "<p class=\"hint\">💡 매물번호를 말씀해 주시면 더욱 신속하고 정확한 상담이 가능합니다.</p>";
  var g = document.getElementById("cards");
  if (g) g.innerHTML = C.map(function (c) {
    var inner = '<div class="ic">' + c.icon + "</div><h3>" + c.title + "</h3><p>" + c.desc + "</p>" +
      (c.status === "active" ? '<span class="go">바로가기 →</span>' : '<span class="soon">준비중</span>');
    return c.status === "active"
      ? '<a class="card" href="' + href(c) + '"' + (c.external ? ' target="_blank" rel="noopener"' : "") + ">" + inner + "</a>"
      : '<div class="card off">' + inner + "</div>";
  }).join("");
})();
