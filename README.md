# tech-profile

AI 엔지니어 기술 프로필 사이트. GitHub Pages로 배포하고, Velog 글은 RSS로 동기화합니다.

| 탭 | 파일 | 내용 |
|---|---|---|
| About | `index.html` | 한 줄 소개, 학력·경력, 기술 스택, 링크, 최신 글 3개 |
| Projects | `projects.html` | 문제 → 접근법 → 구조도 → 상대 수치 → 데모 |
| Tech Blog | `blog.html` | Velog RSS 글 목록 + 태그 필터 |
| Books | `books.html` | 서적 리뷰, 컨퍼런스·세미나 후기 |

## Velog 연동 방식
Velog RSS(`https://v2.velog.io/rss/@lee_project`)는 브라우저에서 직접 읽을 수 없어서(CORS 차단),
GitHub Actions가 **6시간마다** RSS를 받아 `data/posts.json`으로 커밋하고 사이트를 다시 배포합니다.
바로 반영하려면 Actions → *Sync Velog RSS & Deploy* → **Run workflow**를 누르세요.

- 태그(`#Paper`, `#Project`, `#Troubleshooting`, `#Experiment`, `#Study`)는 글 제목으로 추론합니다.
- 추론이 틀리면 `data/tag-overrides.json`에 `"제목 일부": "Paper"` 형태로 추가하세요.

## 내용 채우기
노란 형광 표시(`<span class="todo">`)가 직접 채울 자리입니다. `grep -n 'class="todo"' *.html`로 찾을 수 있습니다.
PDF 이력서는 `assets/cv.pdf`를 추가하고 `index.html`의 주석을 해제하세요.

## 로컬 실행
```bash
node scripts/fetch-velog.mjs   # 최신 글 받기 (선택)
python3 -m http.server 8000    # http://localhost:8000
```
