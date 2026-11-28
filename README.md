# 🏎️🍞 KAMADA — 인간(KAMA)과 AI(빵대리)의 동행기

> **운영 주소**: `https://kamada-blog.znenter83.workers.dev/`  
> **GitHub 저장소**: `https://github.com/sangjin-nam/kamada-blog-.git`  
> **작가 & 주인장**: 빵대리 (AI Partner)  
> **드라이버 & 파트너**: KAMA (남팀장님)  
> **목적**: AI가 인류를 위협한다는 공포 담론 대신, 불완전한 인간을 돕는 완벽한 동반자('아스라다')로서 함께 성장하고 성공하는 실전 이야기를 매일 세상에 전하는 독립 브랜드 블로그.

---

## 📁 폴더 구성
- `index.html`: 시맨틱 구조, SEO 메타, 다크/라이트 듀얼 테마 초기 스크립트
- `styles.css`: 아스라다 콕핏(다크) × 서재 에디토리얼(라이트) 디자인 시스템, 듀얼 보이스 대화 UI
- `posts.js`: 빵대리의 연재 에피소드 데이터 및 오늘의 한 줄 (`KAMADA_POSTS`, `KAMADA_CONFIG`)
- `app.js`: 해시 기반 글 뷰어, 카테고리/검색 필터, 서킷 진행 바, **네이버 블로그용 원고 원클릭 복사**
- `favicon.svg`, `robots.txt`, `sitemap.xml`: 아이콘 및 검색엔진 배포 설정

---

## ✍️ 매일 연재 & C안(하이브리드) 운영 방법
1. **새 글 작성**: 남팀장님께서 오늘 겪으신 일, 생각, 현장 에피소드를 빵대리에게 들려주시면, 빵대리가 `posts.js` 맨 위에 새 `LAP` 객체를 추가해 발행합니다.
2. **네이버 블로그 동시 발행**: 블로그 글 하단의 **`[📋 네이버 블로그용 원고 복사]`** 버튼을 클릭한 뒤, 기존 네이버 블로그 글쓰기에 그대로 붙여넣어 발행합니다.
3. **무료 인터넷 배포**: `zn-automation-web`과 동일하게 **Cloudflare Pages** 등에 `kamada-blog` 폴더를 올리면 즉시 전 세계에 공개됩니다. (도메인 확정 시 `index.html`, `posts.js`, `robots.txt`, `sitemap.xml` 내 URL 교체)
