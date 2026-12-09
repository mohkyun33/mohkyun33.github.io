# 도안동 프라임부동산 통합 홈페이지 (GitHub Pages)

## 구조
```
index.html            메인 (카드 메뉴 자동 생성)
data/site.js          전화/주소/등록번호 + 메뉴 목록(CATEGORIES)  ← 주로 여기만 수정
assets/style.css      공통 디자인
assets/site.js        공통 헤더/푸터/카드 렌더링
oneroom/              원투룸 임대 페이지 (index.html + style.css + app.js, 시트 연동)
apt/index.html        새 종류 페이지 템플릿 (복사해서 사용)
```

## 배포 (최초 1회)
1. GitHub에서 새 저장소를 **`mohkyun33.github.io`** 이름으로 생성 (Public)
2. 이 폴더의 파일을 전부 업로드(커밋)
3. Settings → Pages → Branch: `main` / `(root)` → Save
4. 1~2분 후 https://mohkyun33.github.io/ 접속
※ 기존 https://mohkyun33.github.io/doan-map/ 주소는 그대로 유지됩니다(기존 링크·QR 안 깨짐).

## 새 매물 종류 추가 (2단계)
1. `apt/` 폴더를 복사해 `building/` 등으로 이름 변경, `data-page`·제목만 수정
2. `data/site.js`의 `CATEGORIES`에서 해당 항목 `status: "soon"` → `"active"`
→ 메인 카드와 모든 페이지 상단 메뉴에 자동 반영

## 참고
- 상가 지도(doan-map)는 지금은 기존 주소로 연결하고, 여유 있을 때 `shop/` 폴더로 옮긴 뒤 url만 `shop/`으로 바꾸면 됩니다.
- 원투룸은 구글사이트 소스를 `oneroom/`으로 옮겼습니다. 매물 데이터는 기존 Apps Script URL(`oneroom/app.js` 맨 위)을 그대로 사용합니다.
- 메뉴는 모두 같은 창에서 전환됩니다(새 창 없음).
- 상가(doan-map)에서 메인으로 돌아오는 링크는 doan-map 저장소 index.html에 `<a href="https://mohkyun33.github.io/">← 도안동 프라임부동산 메인</a>` 한 줄을 넣어 주세요.
- 나중에 도메인(예: doanprime.kr)을 구입하면 Settings → Pages → Custom domain에서 연결 가능합니다.
