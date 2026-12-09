# 도안동 프라임부동산 통합 홈페이지 (GitHub Pages)

## 구조
```
index.html            메인 페이지
data/site.js          전화/주소/등록번호 + 메뉴 목록(CATEGORIES)  <- 주로 여기만 수정
assets/header.css     공통 상단 메뉴 디자인 (상가 페이지(doan-map)도 이 파일을 불러옴 - 삭제 금지)
assets/home.css       메인 페이지 디자인
assets/style.css      하위 페이지 공통 디자인
assets/site.js        공통 메뉴/푸터/카드 렌더링
oneroom/              원투룸 임대 페이지 (index.html, style.css, app.js)
apt/index.html        아파트 전월세/매매 페이지 (준비중 템플릿)
```

## 배포 / 업데이트
1. 저장소 `mohkyun33.github.io` 에서 Add file -> Upload files
2. 압축을 푼 폴더의 **내용물**(index.html, assets, data, oneroom, apt)을 끌어다 놓기
3. 같은 이름 파일은 덮어쓰기 -> Commit changes
4. 2~3분 뒤 Ctrl+F5 로 새로고침
(Settings -> Pages 는 이미 main / root 로 설정되어 있어야 함)

## 자주 하는 수정
- 전화번호/주소/등록번호: data/site.js 의 SITE 부분
- 메뉴·카드 문구: data/site.js 의 CATEGORIES (status "soon" -> "active" 로 바꾸면 클릭 가능)
- 새 매물 종류 페이지: apt/index.html 을 복사해 폴더명 변경 후 CATEGORIES 에 항목 추가
- 사무소 사진 등 이미지: images/ 폴더를 만들어 올린 뒤 CSS 에서 url(../images/파일명) 로 사용

## 참고
- 상가 페이지(https://mohkyun33.github.io/doan-map/)는 별도 저장소이며, 상단 메뉴는 이 저장소의
  assets/header.css, assets/site.js, data/site.js 를 불러와서 표시됩니다.
- 원투룸 매물은 oneroom/app.js 맨 위의 Apps Script URL 에서 불러옵니다.
