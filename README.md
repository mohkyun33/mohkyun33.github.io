# 도안동 프라임부동산 통합 홈페이지 (GitHub Pages)

## 구조
```
index.html            메인 페이지
data/site.js          전화/주소/등록번호 + 통합 매물장 주소(LISTING_API) + 메뉴 목록(CATEGORIES)  <- 주로 여기만 수정
assets/header.css     공통 상단 메뉴 디자인
assets/home.css       메인 페이지 디자인
assets/style.css      하위 페이지 공통 디자인
assets/site.js        공통 메뉴/푸터/카드 렌더링
assets/listing.js     매물 목록 공통 화면 (원투룸/아파트/건물/토지가 함께 사용)
assets/listing.css    매물 목록 공통 디자인
shop/index.html       상가 임대 페이지 (지도 + 매물 목록, 이 파일 하나로 동작)
oneroom/index.html    원투룸 임대 페이지
apt/index.html        아파트 전월세/매매 페이지   (메뉴에서는 아직 "준비중")
building/index.html   다가구/건물 매매 페이지     (메뉴에서는 아직 "준비중")
land/index.html       토지 페이지 (매매·임대, 거래형태 필터)  (assets/land.js 사용)
assets/land.js        토지 전용 목록 화면 (카드에 지정한 항목만 표시)
redevelopment/index.html  재개발 구역 매물 페이지 (assets/redev.js, assets/redev.css 사용)
assets/redev.js       재개발 전용 목록 화면 (카드에 지정한 항목만 표시, 구역/사업단계/종류 필터)
assets/redev.css      재개발 페이지 전용 디자인 (listing.css 위에 덧씌움, 다른 페이지 영향 없음)
```

## 매물 데이터 (통합 매물장)
- 매물은 구글시트 "도안 프라임 통합매물장" 한 파일에서 관리합니다. 탭: 상가 / 원투룸 / 아파트 / 건물 / 토지 / 재개발
- 홈페이지는 시트를 직접 읽지 않고, 시트에 연결된 Apps Script 웹앱(`window.LISTING_API`)이 **공개 열만** 내려줍니다.
  연락처·비밀번호·메모 등 내부 열은 홈페이지로 나가지 않습니다.
- 각 페이지는 탭 이름으로 데이터를 요청합니다: 상가 → `?sheet=상가`, 원투룸 → `?sheet=원투룸`, 재개발 → `?sheet=재개발` ...
- `data/api.js` 의 `window.LISTING_API` 가 비어 있으면 예전 방식(예전 상가 시트 / 예전 원투룸 Apps Script)으로 동작합니다.
  (통합이 끝나 안정적으로 쓰는 것을 확인한 뒤에는 예전 시트와 예전 스크립트를 삭제/비공개 처리해도 됩니다.)
- 설정 방법은 별도로 전달된 「통합매물장_설정안내」 문서를 보세요. 스크립트 원본은 구글시트의 Apps Script(Code.gs)에 들어 있습니다.

## 배포 / 업데이트
1. 저장소 `mohkyun33.github.io` 에서 Add file -> Upload files
2. 압축을 푼 폴더의 **내용물**(index.html, assets, data, shop, oneroom, apt, building, land)을 끌어다 놓기
3. 같은 이름 파일은 덮어쓰기 -> Commit changes
4. 2~3분 뒤 Ctrl+F5 로 새로고침
(Settings -> Pages 는 이미 main / root 로 설정되어 있어야 함)

## 자주 하는 수정
- 전화번호/주소/등록번호: data/site.js 의 SITE 부분
- 메뉴·카드 문구: data/site.js 의 CATEGORIES (status "soon" -> "active" 로 바꾸면 클릭 가능)
- 새 분류 공개: 시트에 매물 입력 -> data/site.js 에서 해당 분류의 status 를 "active" 로
- 사무소 사진 등 이미지: images/ 폴더를 만들어 올린 뒤 CSS 에서 url(../images/파일명) 로 사용

## 참고
- 상가 페이지는 shop/ 에 완전히 통합되었습니다. 별도 저장소 doan-map 은 삭제해도 이 사이트에 영향이 없습니다.
- 대표 도메인은 https://primeland.kr 입니다(canonical·sitemap·robots 기준). GitHub Pages 설정(Settings → Pages)에서 Custom domain 이 primeland.kr 이고 Enforce HTTPS 가 켜져 있어야 하며, 저장소 맨 위의 CNAME 파일은 삭제·덮어쓰기하지 마세요.
- 상가 지도는 카카오 JavaScript 키(shop/index.html 맨 위 KAKAO_JS_KEY)를 사용합니다. 카카오 개발자센터의 플랫폼(Web) 도메인에
  https://mohkyun33.github.io 와 https://primeland.kr 두 주소가 모두 등록되어 있어야 합니다.
- oneroom/app.js, oneroom/style.css 는 assets/listing.js, assets/listing.css 로 대체되어 더 이상 쓰이지 않습니다(저장소에 남아 있으면 삭제해도 됩니다).

## 토지 매물장 (토지 탭)
- 기본 열(상태, 매물번호, 소재지, 지도용주소, 종류, 거래형태, 가격, 면적, 매물명/특징, 사진)은 다른 탭과 같습니다.
- 토지 전용 공개 열은 제목 앞에 [공개] 를 붙여 오른쪽에 추가합니다: [공개]용도지역, [공개]지목별내역, [공개]도로접면, [공개]상세설명
- 상세주소, 연락처, 메모, 등록일은 내부 열이라 홈페이지로 나가지 않습니다(Code.gs 규칙).
- 거래형태(매매/임대)는 토지 페이지의 필터로 구분합니다.

## 재개발 매물장 (재개발 탭)
- 기본 열은 다른 탭과 같고, 재개발 전용 공개 열은 제목 앞에 [공개] 를 붙여 오른쪽에 둡니다:
  [공개]구역명, [공개]사업단계, [공개]신청평형, [공개]대지지분, [공개]권리가액, [공개]프리미엄, [공개]기보증금_대출,
  [공개]초기실투자금, [공개]추가분담금_총매수가, [공개]승계가능여부, [공개]권리산정기준일, [공개]상세설명
- 상세주소, 호실, 등록일, 연락처, 비밀번호, 메모는 내부 열이라 홈페이지로 나가지 않습니다(Code.gs 규칙).
- 금액은 "8억 5,000만원" 처럼 글자로 입력하면 그대로 카드에 표시됩니다. 상태가 "숨김"/"거래완료"이면 표시되지 않습니다.
- Code.gs 맨 위 PUBLIC_SHEETS 목록에 "재개발" 이 들어 있어야 하며, 추가한 뒤에는 웹앱을 "새 버전"으로 다시 배포해야 합니다.
- 카드의 "상세설명 보기"를 펼치면 \"기존 건축물 필수 기재사항\"(소재지·면적·가격·종류·거래형태·해당 층/총 층수·사용승인일·방향·방/욕실 수·입주가능일·주차대수·관리비)이 나옵니다. (중개사무소 정보는 홈페이지 하단에 있어 카드에는 넣지 않았습니다)
  값은 시트의 기본 열(층/총층, 사용승인일, 방향, 방수/욕실수, 입주가능일, 주차, 관리비 등)에서 가져오며, 비어 있으면 \"확인필요\"로 표시됩니다. (공인중개사법 시행령 제17조의2 기준)
- 사진은 구글 드라이브 주소를 여러 형태로 차례로 시도합니다(listing.js / land.js / redev.js 의 fallbackUrls). 한 주소가 막혀도 다음 주소로 자동 전환되고, 모두 실패하면 "사진 준비중"이 표시됩니다.
- 카드에 보이는 항목은 assets/redev.js 의 specHtml()/moneyHtml() 에서 바꿀 수 있습니다. 필터(구역/사업단계/종류)는 시트 값으로 자동 만들어집니다.

## 검색 최적화 / 광고 랜딩 (r9)
- 각 페이지(메인·상가·원투룸·아파트·건물·토지)에 고유 title, description, canonical, Open Graph, 중개사무소 구조화 데이터(JSON-LD)가 들어 있습니다.
- 매물 카드는 자바스크립트로 그려지므로, 검색봇이 읽을 수 있게 **정적 소개글 + 자주 묻는 질문(FAQ)**를 각 페이지 HTML에 직접 넣었습니다(assets/seo.css 로 표시).
  문구를 고칠 때는 해당 페이지 HTML 의 `<section class="seo-box">` 안을 수정하세요.
- 사무소 정보(상호·대표·등록번호·주소·전화)는 공통 하단(푸터)과 구조화 데이터(JSON-LD)에만 있습니다. 변경 시 data/site.js 와 각 페이지 head 의 JSON-LD 를 함께 고치세요.
- robots.txt, sitemap.xml 은 저장소 맨 위(루트)에 둡니다.
- 네이버 서치어드바이저 소유확인 메타태그와 광고 전환추적 스크립트는 각 페이지에 주석으로 자리만 마련되어 있습니다(발급 후 주석 해제).
- 광고그룹별 랜딩: 메인 `/`, 상가 `/shop/`, 원투룸 `/oneroom/`, 아파트 `/apt/`, 건물 `/building/`, 토지 `/land/`, 재개발 `/redevelopment/`

## 웹앱 주소(data/api.js)
- 통합 매물장 웹앱 주소는 data/api.js 한 곳에만 넣습니다. 한 번 넣은 뒤에는 이 파일을 덮어쓰지 마세요(site.js 등을 교체해도 주소가 유지됩니다).

## 분양권 페이지 (r16)
- presale/index.html, assets/presale.js, presale.css, presale-hero.jpg. 시트 탭 "분양권", 단지명 필터.
- Code.gs PUBLIC_SHEETS 에 "분양권" 추가 후 웹앱을 "새 버전"으로 다시 배포하세요.
