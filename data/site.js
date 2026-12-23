// 사이트 공통 정보 — 전화번호/주소가 바뀌면 여기만 수정하세요.
window.SITE = {
  name: "도안동 프라임부동산",
  tagline: "대전 서구 도안동 일원 부동산 중개",
  phone: "010-5788-0894",
  office: "프라임부동산중개",
  ceo: "모형균",
  license: "30170-2023-00127",
  address: "대전시 서구 용소로 39(도안동 1905), 1층",
  addressShort: "대전시 서구 용소로 39, 1층"
};

// 통합 매물장 웹앱 주소(window.LISTING_API)는 data/api.js 에 있습니다. 이 파일을 수정·교체해도 주소가 지워지지 않습니다.


// 메뉴/카드 목록 — 새 매물 종류는 항목 1개만 추가하면 메인 카드와 상단 메뉴에 자동 반영됩니다.
// status: "active"(클릭 가능) | "soon"(준비중, 클릭 불가)
// external: true 이면 새 탭으로 열림
window.CATEGORIES = [
  { id: "shop",     icon: "🏪", title: "상가 임대",       tag: "임대", desc: "도안동 상가 매물 지도·평형별 검색",
    url: "shop/", status: "active" },
  { id: "oneroom",  icon: "🛏️", title: "원투룸 임대",     tag: "임대", desc: "도안동 원룸·투룸 임대 매물",
    url: "oneroom/", status: "active" },
  { id: "presale",  icon: "📝", title: "분양권",           tag: "매매", desc: "도안 아파트 분양권 전매, 단지명별 검색",
    url: "presale/", status: "active" },
   { id: "redev",    icon: "🏗️", title: "재개발",          tag: "매매", desc: "재개발 구역 조합원 입주권·권리가액·프리미엄 안내",
    url: "redevelopment/", status: "active" },
   { id: "land",     icon: "🌱", title: "토지",            tag: "매매·임대", desc: "대전·충청 토지 매물",
    url: "land/", status: "active" },
  { id: "apt",      icon: "🏢", title: "아파트 전월세/매매", tag: "임대·매매", desc: "도안동 아파트 전세·월세·매매 상담",
    url: "apt/", status: "soon" },
  { id: "building", icon: "🏘️", title: "다가구/건물 매매", tag: "매매", desc: "다가구주택·꼬마빌딩 매매",
    url: "building/", status: "soon" }
];
