# Design System (`junhochoi-dev.github.io`)

이 문서는 포트폴리오/블로그 전체에서 일관된 디자인 톤과 UI 패턴을 유지하기 위한 기준 문서입니다.  
실제 스타일 토큰과 구현은 [`assets/main.scss`](assets/main.scss)에 정의되어 있습니다.

---

## 1. 디자인 방향
- **컨셉**: Toss / Notion 기반 미니멀 라이트 테마 (`Design System — Toss / Notion inspired minimal`)
- **원칙**:
  - 장식·그림자 남발 대신 **얇은 보더(`1px solid $c-line`)**, **여백**, **명확한 타이포그래피 위계**로 구분
  - 포인트 컬러(`#3182F6`)는 핵심 CTA, 섹션 아이브로우, 현재 진행 항목, 수치 강조 등 **제한된 영역**에만 사용
  - 한국어 가독성을 위해 `word-break: keep-all`, `line-height: 1.7`, `letter-spacing: -0.01em` 기본 적용

---

## 2. 디자인 토큰 (`assets/main.scss`)

### 컬러 팔레트
| 용도 | 변수 | 값 |
| --- | --- | --- |
| 기본 배경 | `$c-bg` | `#FFFFFF` |
| 서브 배경 (카드/테이블 헤더) | `$c-bg-sub` | `#F9FAFB` |
| 채움 배경 (배지/세컨더리 버튼) | `$c-bg-fill` | `#F2F4F6` |
| 기본 제목/강조 텍스트 | `$c-text` | `#191F28` |
| 본문 텍스트 | `$c-text-body` | `#333D4B` |
| 보조 본문 | `$c-text-mid` | `#4E5968` |
| 서브/메타 텍스트 | `$c-text-sub` | `#6B7684` |
| 비활성/라벨 텍스트 | `$c-text-mute` | `#8B95A1` |
| 기본 구분선 | `$c-line` | `#E5E8EB` |
| 강조 구분선/호버 보더 | `$c-line-strong` | `#D1D6DB` |
| 포인트 컬러 | `$c-point` | `#3182F6` |
| 포인트 호버 | `$c-point-hover` | `#1B64DA` |
| 포인트 틴트 (배지/셀렉션) | `$c-point-tint` | `#E8F3FF` |

### 타이포그래피
- **기본 산세리프 (`$font-sans`)**: `Pretendard Variable`, `Pretendard`, 시스템 산세리프
- **사이트 타이틀 (`.site-title`)**: `"Chakra Petch"` (`font-weight: 700`, `letter-spacing: 0.1em`)
- **모노스페이스 (`$font-mono`)**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **숫자 정렬**: 날짜·기간·수치(`.tl-date`, `.tl-card-date`, `.metric-value` 등)에는 `font-variant-numeric: tabular-nums` 사용

### 라운딩 & 모션
- **Radius**: `$radius-s: 8px`, `$radius-m: 12px`, `$radius-l: 16px`, `$radius-xl: 20px`
- **Easing**: `$ease: cubic-bezier(0.22, 0.61, 0.36, 1)`
- **전환**: 호버 인터랙션은 `0.15s ease` 기준
- **접근성**: `prefers-reduced-motion: reduce` 환경에서는 스크롤 리빌(`.reveal`) 및 타임라인 자동 스크롤 비활성화

---

## 3. 레이아웃 & 간격
- **전체 컨테이너 (`.wrapper`)**: `max-width: 1680px`, `width: 94%`, 좌우 패딩 `32px` (모바일 `<= 768px`에서는 `width: 100%`, 좌우 패딩 `20px`)
- **페이지 상하 여백 (`.page-content`)**: `padding: 24px 0 96px`
- **홈 섹션 간격 (`.home-section`)**: `padding-top: 72px` (`tight` 변형은 `40px`)
- **섹션 헤더 (`.section-head`)**:
  - `.section-eyebrow`: `0.86rem`, `font-weight: 700`, `$c-point` (한글 카테고리명)
  - `.section-heading`: `1.75rem`, `font-weight: 800`, `letter-spacing: -0.03em` (영문/핵심 제목)
  - `.section-desc`: `0.98rem`, `$c-text-sub` (선택적 1줄 설명)

---

## 4. 주요 컴포넌트 패턴

### 버튼
- `.btn-primary`: `$c-point` 배경, `#FFFFFF` 텍스트, `height: 46px`, `border-radius: 10px`
- `.btn-secondary`: `$c-bg-fill` 배경, `$c-text-body` 텍스트
- `.btn-outline`: `$c-bg` 배경, `1px solid $c-line` 보더
- `.text-btn`: 배경/보더 없는 텍스트 액션 링크

### 타임라인
- **세로 경력 타임라인 (`.tl`)**: 좌측 `168px` 날짜/기간(`.tl-date`, `.tl-duration`), 우측 `1px solid $c-line` 세로선 + 원형 마커(`.tl-body::before`). 첫 번째 항목 마커만 `$c-point`로 강조.
- **가로 자동 스크롤 타임라인 (`.tl-marquee`)**:
  - 상단 `1px` 타임라인 축 위에 `250px` 고정 폭 카드(`.tl-card`) 배치
  - 카테고리별 도트/태그 컬러 구분 (`exp`: `$c-point`, `cert`: `$c-text`, `award`: `$c-text-mid`, `edu`: `$c-text-mute`)
  - 좌우 끝 페이드 마스크(`mask-image`) + 일시정지/재생 토글(`.tl-marquee-toggle`) + 호버/드래그/휠 스크롤 지원

### 테이블 & 리스트
- **`.flat-table`**: 학력(`.edu-list`), 자격증(`.cert-list`), 수상(`.record-list`) 등 표 형태 리스트에 사용. 모바일(`<= 980px` / `<= 768px`)에서는 헤더를 숨기고 `data-label` 기반 단일 컬럼 카드로 전환.

### 갤러리 & 라이트박스
- **`.doc-gallery`**: `grid-template-columns: repeat(auto-fill, minmax(190px, 1fr))`, `gap: 12px`, WebP 썸네일 버튼(`.doc-thumb.js-lightbox`)
- **`.lightbox`**: `aria-modal="true"`, `ESC` 및 배경 클릭 닫기 지원

### 아코디언 (Q&A)
- **`.qna-item` (`<details>` / `<summary>`)**: Notion 토글 스타일. 접힌 상태에서 질문(`.qna-question`) + 1줄 요약(`.qna-headline`), 펼치면 STAR 구조(`.star`: 문제 상황 → 역할·행동 → 결과) 표시.

---

## 5. 반응형 브레이크포인트
- `<= 980px`: 메트릭 2열, 원칙 1열, 자격증 테이블 모바일 카드형 전환
- `<= 900px`: 스탯 2열, 레이스 리스트 1열
- `<= 768px`: `.wrapper` 좌우 패딩 `20px`, 히어로 타이틀 `2rem`, 섹션 간격 축소
- `<= 600px`: `minima` 기본 `.site-nav` 모바일 드롭다운 스타일 오버라이드

---

## 6. 새 섹션/페이지 추가 시 체크리스트
1. 색상은 하드코딩 대신 `$c-*` 토큰을 사용한다.
2. 홈 섹션은 `<section class="home-section reveal">` + `.section-head` 구조를 따른다.
3. 데이터는 가능한 `_data/profile.yml` 또는 컬렉션(`_projects/` 등)에 분리해 관리한다.
4. 자격증/상장 등 이미지 에셋은 용량 최적화를 위해 `.webp` 사용을 권장한다.
