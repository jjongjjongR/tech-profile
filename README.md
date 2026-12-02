# tech-profile

AI 엔지니어 기술 프로필 사이트. GitHub Pages로 배포하고, Velog 글(RSS)과 네이버 블로그 독서 기록을 자동으로 동기화합니다.

| 탭 | 파일 | 내용 |
|---|---|---|
| About | `index.html` | 한 줄 소개, 학력·경력, 기술 스택, 링크, 최신 글 3개 |
| Projects | `projects.html` | 문제 → 접근법 → 구조도 → 상대 수치 → 데모 |
| Tech Blog | `blog.html` | Velog RSS 글 목록 + 태그 필터 |
| Books | `books.html` | 네이버 블로그 '책읽기'의 독서 기록을 연도별로 정리 |
| etc. | `etc.html` | 음악 발매·사업·교육 등 개발 외 활동 (`data/etc.json`) |

## Velog 연동 방식
Velog RSS(`https://v2.velog.io/rss/@lee_project`)는 브라우저에서 직접 읽을 수 없어서(CORS 차단),
GitHub Actions가 **6시간마다** RSS를 받아 `data/posts.json`으로 커밋하고 사이트를 다시 배포합니다.
바로 반영하려면 Actions → *Sync Velog & Books, Deploy* → **Run workflow**를 누르세요.

- 태그(`#Review`, `#Study`, `#Project`, `#Troubleshooting`, `#Experiment`, `#etc`)는 글 제목으로 추론하고, 어디에도 안 맞으면 `#etc`입니다.
- 추론이 틀리면 `data/tag-overrides.json`에 `"제목 일부": "Review"` 형태로 추가하세요.

## 네이버 블로그 독서 기록 연동 방식
`scripts/fetch-naver-books.mjs`가 블로그 `sx0123`의 '책읽기' 카테고리 아래 연도 하위 카테고리(`2026년`, `2025년` …)를 읽어 `data/books.json`을 만듭니다.
새 연도 카테고리를 만들면 자동으로 새 섹션이 생깁니다.

- 카드의 한 줄 감상(`note`)은 `data/books.json`에서 직접 고치면 됩니다. 이미 있는 책의 `note`는 동기화가 덮어쓰지 않습니다.
- 새로 올린 글의 `note`는 우선 본문 마지막 문장들로 자동으로 채워지니, 필요하면 다듬어 주세요.

## etc. 탭에 항목 추가
`data/etc.json`의 `items`에 객체를 하나 추가하면 연도별로 자동 정렬됩니다.
`type`(Release / Business / Education …), `title`, `subtitle`, `date`(YYYY-MM-DD), `image`, `note`, `links`를 씁니다.
종류가 2개 이상이 되면 상단에 종류 필터가 자동으로 나타납니다.

## 내용 채우기
노란 형광 표시(`<span class="todo">`)가 직접 채울 자리입니다. `grep -n 'class="todo"' *.html`로 찾을 수 있습니다.
PDF 이력서는 `assets/cv.pdf`를 추가하고 `index.html`의 주석을 해제하세요.

## 로컬 실행
```bash
node scripts/fetch-velog.mjs   # 최신 글 받기 (선택)
python3 -m http.server 8000    # http://localhost:8000
```
