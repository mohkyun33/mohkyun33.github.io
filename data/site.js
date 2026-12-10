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

// 통합 매물장 웹앱 주소 (Apps Script 배포 후 나오는 https://script.google.com/macros/s/.../exec 를 따옴표 안에 붙여넣기)
// 비워 두면 예전 방식(상가: 예전 구글시트 직접 / 원투룸: 예전 Apps Script)으로 그대로 동작합니다.
window.LISTING_API = "";

// (선택) 토지 페이지만 먼저 통합 매물장으로 연결하고 싶을 때, 같은 웹앱 주소를 여기에 넣으세요.
// 비워 두면 위 LISTING_API 를 따라갑니다. 상가/원투룸은 LISTING_API 가 비어 있는 동안 예전 방식 그대로입니다.
window.LAND_API = "https://script.google.com/macros/s/AKfycbz16rS1D1EZE0bhdlzGv_BzPE6uq5pdFbSwORVd9XTepRIQSek3rmKyNuM2xD_3udQqlQ/exec";

// 메뉴/카드 목록 — 새 매물 종류는 항목 1개만 추가하면 메인 카드와 상단 메뉴에 자동 반영됩니다.
// status: "active"(클릭 가능) | "soon"(준비중, 클릭 불가)
// external: true 이면 새 탭으로 열림
window.CATEGORIES = [
  { id: "shop",     icon: "🏪", title: "상가 임대",       tag: "임대", desc: "도안동 상가 매물 지도·평형별 검색",
    url: "shop/", status: "active" },
  { id: "oneroom",  icon: "🛏️", title: "원투룸 임대",     tag: "임대", desc: "도안동 원룸·투룸 임대 매물",
    url: "oneroom/", status: "active" },
  { id: "apt",      icon: "🏢", title: "아파트 전월세/매매", tag: "임대·매매", desc: "도안동 아파트 전세·월세·매매 상담",
    url: "apt/", status: "soon" },
  { id: "building", icon: "🏘️", title: "다가구/건물 매매", tag: "매매", desc: "다가구주택·꼬마빌딩 매매",
    url: "building/", status: "soon" },
  { id: "land",     icon: "🌱", title: "토지 매매",       tag: "매매", desc: "대전·충청 토지 매매 매물",
    url: "land/", status: "active" },
  { id: "landrent", icon: "🚜", title: "토지 임대",       tag: "임대", desc: "주차장·야적장·창고부지 토지 임대",
    url: "land-rent/", status: "active" }
];
