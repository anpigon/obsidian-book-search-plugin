# 옵시디언 책 검색 플러그인

![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/anpigon/obsidian-book-search-plugin/release.yml?logo=github)
![GitHub release (latest SemVer)](https://img.shields.io/github/v/release/anpigon/obsidian-book-search-plugin?sort=semver)
![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/anpigon/obsidian-book-search-plugin/total)
[![English](https://img.shields.io/badge/Language-English-blueviolet)](README.md)

옵시디언에서 책을 검색해 독서노트를 쉽게 만듭니다.

한국어 사이트: https://anpigon.github.io/obsidian-book-search-plugin/ko/

## 데모 영상

https://user-images.githubusercontent.com/3969643/184918274-8ad24546-2e01-4288-a855-c8eeb1feca7d.mp4

## 설치

옵시디언 커뮤니티 플러그인에서 "Book Search"를 검색해 설치합니다. [설치 링크](https://obsidian.md/plugins?id=obsidian-book-search-plugin)를 눌러도 됩니다.

## 사용 방법

1. 리본 아이콘을 누르거나 `Create new book note` 명령을 실행합니다.
2. 제목, 저자, 출판사 또는 ISBN(10자리, 13자리)으로 검색합니다.
3. 검색 결과에서 책을 고릅니다.
4. 노트가 만들어집니다.

같은 이름의 노트가 이미 있으면 노트를 열지, 내 글은 두고 갱신할지 물으며, Esc를 누르면 아무것도 하지 않습니다. 갱신하면 노트에 없는 속성만 추가하고, `%%==BOOK_SEARCH_KEEP==%%` 줄이 있을 때는 그 위의 본문을 템플릿 내용으로 바꾸며 그 줄부터 아래는 그대로 둡니다. 이 줄은 템플릿의 속성 블록 아래에 한 줄로 넣어 두고, 옛 노트에는 남길 글 위에 직접 넣습니다. 노트는 파일 이름으로만 찾으므로 갱신하기 전에 같은 책, 같은 판인지 확인해야 합니다.

| 명령 | 하는 일 |
| --- | --- |
| `Create new book note` | 책을 검색해 새 노트를 만듭니다. |
| `Insert the metadata` | 현재 노트에 책의 속성과 템플릿 본문을 추가합니다. |
| `Insert book at cursor` | 템플릿에서 속성 블록을 뺀 본문을 커서 위치에 넣습니다. |
| `Append book to note` | 설정에서 지정한 노트의 끝에 책을 한 줄씩 추가합니다. |

## 검색 서비스

설정의 `Service provider`에서 고릅니다.

| 서비스 | API 키 | 설명 |
| --- | --- | --- |
| Open Library (`openlibrary`) | 필요 없음 | 기본값입니다. |
| Kakao (`kakao`) | 본인의 REST API 키 (무료) | 한국어 책을 찾기에 좋습니다. |
| Google Books (`google`) | 본인의 API 키 | [키 발급 방법(영문)](README.md#how-to-add-an-api-key-to-bypass-rate-limits)을 참고합니다. |

### 카카오 키 발급

무료이며, Daum 검색 API는 앱당 하루 30,000건의 책 검색을 허용합니다.

1. [Kakao Developers](https://developers.kakao.com)에 로그인하고 앱을 만듭니다(**My Application > Add application**).
2. 앱의 **App keys** 페이지에서 **REST API key**를 복사합니다. JavaScript, Native app, Admin 키가 아닙니다.
3. 플러그인 설정에서 `Service provider`를 `kakao`로 바꿉니다. **Kakao API > Kakao REST API key**에 키를 붙여 넣고 **Save key**를 누릅니다.
4. **API check**를 눌러 키가 동작하는지 확인합니다.

REST API 키는 다른 사람에게 알려주지 말고, 이슈나 스크린샷처럼 공개된 곳에 올리지 않아야 합니다. 키는 보관함(vault) 안의 플러그인 `data.json`에 저장됩니다. 보관함을 공유한다면 이 파일을 공개 동기화나 백업에서 제외해야 합니다.

## 자주 쓰는 설정

- `New file location`: 새 노트를 만들 폴더입니다. `Books/{{author}}`처럼 변수를 쓸 수 있습니다.
- `New file name`: 파일 이름 형식이며, 기본 형식은 `{{title}} - {{author}}`입니다.
- `Template file`: 노트를 만들 때 사용할 템플릿 파일입니다.
- `Your categories`: 한 줄에 하나씩 적으면, 책을 고른 뒤 그중 하나를 선택해 서비스의 분류 대신 씁니다. `Append book to note`는 추가 템플릿, 노트 경로, 파일 이름 형식, frontmatter 설정에 분류 변수가 있을 때만 선택 창을 띄웁니다.
- `Note to append to`: `Append book to note` 명령이 책을 추가할 노트입니다.
- `Enable cover image save`: 표지 이미지를 보관함에 저장하며, 저장 폴더는 `Cover image path`에서 정합니다.

## 템플릿 예시

```
---
title: <%=JSON.stringify(book.title || '')%>
author: <%=JSON.stringify(book.authors || [])%>
publisher: <%=JSON.stringify(book.publisher || '')%>
publish: {{publishDate}}
isbn: "{{isbn13}}"
cover: {{coverUrl}}
status: unread
---

# {{title}}
```

`JSON.stringify`를 쓰면 따옴표나 쉼표가 든 제목과 이름도 속성에 그대로 담깁니다.

사용할 수 있는 모든 변수는 [변수 목록(영문)](README.md#template-variables-definitions)에서 확인합니다.

### 저자를 링크로 넣기

`{{authorLinks}}`를 쓰면 저자를 Obsidian 링크로 넣을 수 있습니다.

```
---
authors: {{authorLinks}}
---
```

저자가 두 명인 책은 다음과 같이 만들어집니다.

```
---
authors:
  - "[[첫째 저자]]"
  - "[[둘째 저자]]"
---
```

frontmatter 밖에서는 `[[첫째 저자]], [[둘째 저자]]`로 적힙니다. 이름에 든 `[ ] | # ^` 문자는 공백으로 바뀝니다. 이 변수는 파일 이름과 폴더 이름에서는 빈 값이 됩니다.

## 블로그 글

- [[옵시디언] '네이버 책 검색 API'를 사용하여 독서노트 생성하기](https://anpigon.tistory.com/177)
- [[옵시디언] 책 검색 플러그인 (Book Search Plugin v0.1.0)](https://anpigon.tistory.com/165)

첫 번째 글이 다루는 네이버 책 검색 API는 2026-07-31에 종료되어 플러그인에서 지원이 제거되었습니다. 한국어 책을 찾을 때는 카카오 책 검색을 쓰면 됩니다.

## 문의와 기여

버그 신고, 개선 제안, 질문은 [이슈](https://github.com/anpigon/obsidian-book-search-plugin/issues)에 남겨 주시기 바랍니다. [풀 리퀘스트](https://github.com/anpigon/obsidian-book-search-plugin/pulls)도 환영합니다.

## 라이선스

MIT 라이선스를 따릅니다. 자세한 내용은 [LICENSE.txt](LICENSE.txt)에 있습니다.

## 개발 지원

이 플러그인 개발에 도움을 주고 싶다면, 저에게 커피 한 잔을 사 주시면 감사하겠습니다.

<a href="https://www.buymeacoffee.com/anpigon" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60"></a>
