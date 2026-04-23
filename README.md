# YouTube PIP Subtitle

유튜브 동영상을 Picture-in-Picture로 재생할 때 자막이 PIP 창 안에 표시되도록 해주는 확장 프로그램.
Document Picture-in-Picture API를 사용해 `<video>` 엘리먼트와 유튜브 자막 컨테이너를 PIP 창으로 이동시킨다.

## 요구사항

- Node.js 22
- Whale v4.36+ (Chromium 138+) 또는 Chrome 116+

## 개발

```bash
npm install
npm run dev        # Vite dev 서버 (HMR)
npm run build      # dist/ 생성
npm run lint       # ESLint
npm run format     # Prettier
```

## 브라우저에 로드

1. `npm run build`로 `dist/` 생성
2. Whale: `whale://extensions` 접속 → 우상단 "개발자 모드" ON
3. "압축해제된 확장 프로그램 로드" → `dist/` 폴더 선택
4. `youtube.com/watch?...` 방문 후 플레이어의 PIP 버튼 클릭

## 범위

- `youtube.com/watch` 페이지만 지원 (Shorts, Live, Embed 제외)
- Document Picture-in-Picture API 필수
