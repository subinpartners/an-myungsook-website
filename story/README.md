# 이야기 블로그
posts.json을 수정하면 목록과 홈의 최신 글(최대 3개)이 자동으로 갱신됩니다. 날짜는 YYYY-MM-DD 형식입니다. 글 상세는 post.html?id=글ID 로 연결됩니다.
admin.html과 샘플 글 2개는 제공된 원본 그대로입니다.


## SEO 자동 배포
AI 비서와 관리자 모두 기존처럼 `posts.json`에 승인된 글을 추가합니다. `id`는 변경하지 않는 영문/숫자/하이픈/밑줄 고유 값, `date`는 YYYY-MM-DD 형식입니다. 제목, 요약, 본문, 이미지(선택), 작성자(선택), 수정일(선택)을 작성합니다. GitHub Actions 배포 단계가 각 글의 정적 HTML, 고유 canonical, 메타 태그, BlogPosting 구조화 데이터, sitemap.xml을 자동 생성합니다. 기존 공유 주소 `post.html?id=...`는 유지됩니다. Pages의 Source는 GitHub Actions로 설정하고 배포 성공을 확인하세요. 수동 검증은 `node scripts/build-seo.cjs .` (생성 파일 갱신)로 실행할 수 있습니다. 생성 HTML은 직접 수정하지 마세요.
