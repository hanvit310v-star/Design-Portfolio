// 홈 Portfolio 섹션 아래 "Side Projects" 목록. 책장(SideProjects.tsx)과
// 작업별 상세 팝업(SideProjectDetail.tsx)가 모두 이 파일만 보고 그려진다.
// 항목을 추가하면 책장·분류 탭·개수·상세 팝업이 자동으로 생긴다.
// 새 분류는 SIDE_CATEGORIES에 이름을 추가하면 되고, 작업이 0개인 분류는 탭에 나오지 않는다.
export const SIDE_CATEGORIES = ['Motion Graphics', 'Content Design', 'Branding', 'Graphic'] as const;
export type SideCategory = (typeof SIDE_CATEGORIES)[number];

export interface SideProcessStep {
  title: string;
  text: string;
  image?: string;
  video?: string;
}

export interface SideImage {
  src: string; // PC용 (가로형)
  mobile?: string; // 휴대폰용 (세로형, 화면 폭 767px 이하). 없으면 src를 그대로 쓴다.
  alt: string; // 이미지 내용을 한 줄로 (화면을 읽어 주는 기능과 검색에 쓰인다)
}

export interface SideFile {
  name: string; // 원본 파일 이름에서 확장자만 뺀 것 (확장자는 type에)
  type: string; // 이름 아래에 작게 표시 (예: 'PDF', 'Figma')
  size?: string; // 원본 파일 크기 (예: '9.6KB')
  path?: string; // npm run lock-file로 잠근 .enc 파일 (예: 'side/files/이름.enc'). 비밀번호가 맞아야 받을 수 있다. 없으면 '준비 중'
}

// 파일 경로는 모두 public/ 기준이다. ?가 붙은 칸은 비워 두면 화면에서 그 부분이 숨겨진다.
export interface SideProject {
  id: string; // 작업을 구분하는 이름. 서로 겹치지 않게 영문·숫자·하이픈으로 쓴다.
  title: string;
  category: SideCategory; // 대표 분류 하나만
  date: string; // 게시일 'YYYY-MM-DD'. 화면에 표시하고 날짜순 정렬에도 쓴다.
  thumbnail: string; // 책장 이미지. 상세 팝업의 대표 이미지(영상이 있으면 재생 전 화면)로도 쓴다.
  ratio?: number; // 책장에서 펼쳐졌을 때의 가로/세로 비율 = 이미지 가로÷세로 (세로형 0.8, 16:9 영상은 16 / 9). 기본 0.8
  focus?: string; // 책장에서 이미지가 잘릴 때 남길 위치 (CSS object-position, 예: '90% 50%'). 기본은 가운데
  preview?: string; // 책장에서 호버하면 무음으로 도는 짧은 영상. 없으면 video를 쓴다.
  video?: string; // 상세 팝업에서 소리와 함께 재생하는 본편
  overview?: string;
  period?: string; // 작업 기간 (예: '3시간'). 상세 팝업에서 게시일 바로 밑에 표시
  tools?: string; // 사용한 툴. 상세 팝업에서 작업 기간 밑에 '툴'로 표시
  process?: SideProcessStep[];
  images?: SideImage[]; // Process에 가로를 꽉 채워 위에서 아래로 이어 붙이는 이미지들. 추가한 뒤 node scripts/gen-image-sizes.mjs 실행
  files?: SideFile[];
}

// 책장은 작업 개수에 맞춰 자동으로 늘고 줄며, 순서는 여기 적은 차례가 아니라 게시일(date)로 정해진다.
export const SIDE_PROJECTS: SideProject[] = [
  {
    id: 'toss-card',
    title: 'Toss Card',
    category: 'Motion Graphics',
    date: '2027-01-01',
    period: '3시간',
    thumbnail: 'side/toss-card-thumb.jpg',
    ratio: 16 / 9,
    focus: '92% 50%', // 좁은 화면에서 잘릴 때 카드와 지갑이 보이도록
    preview: 'side/toss-card-preview.mp4',
    video: 'side/toss-card-4k.mp4',
    overview:
      '“토스 카드, 나다움을 고르다”를 주제로 만든 25초 모션그래픽입니다. 누구나 자신에게 맞는 카드를 스스로 고른다는 생각에서 출발해, 카드마다 디자인에 담긴 배려를 장면별로 보여 줍니다.\n\n토스의 공식 광고가 아닌 개인 연습 작업입니다.',
    images: [
      { src: 'side/process/toss-card-process-01.webp', mobile: 'side/process-mobile/toss-card-process-m-01.webp', alt: '토스 카드, 나다움을 고르다 — AI와 협업해 만든 3D 모션그래픽, 그 과정과 방법' },
      { src: 'side/process/toss-card-process-02.webp', mobile: 'side/process-mobile/toss-card-process-m-02.webp', alt: '사람과 AI의 역할 분담' },
      { src: 'side/process/toss-card-process-03.webp', mobile: 'side/process-mobile/toss-card-process-m-03.webp', alt: '지시서의 기본 구조' },
      { src: 'side/process/toss-card-process-04.webp', mobile: 'side/process-mobile/toss-card-process-m-04.webp', alt: '제작 전, 공식 자료 조사' },
      { src: 'side/process/toss-card-process-05.webp', mobile: 'side/process-mobile/toss-card-process-m-05.webp', alt: '느낌을 수치로 바꾸기' },
      { src: 'side/process/toss-card-process-06.webp', mobile: 'side/process-mobile/toss-card-process-m-06.webp', alt: '금지 기준 정하기' },
      { src: 'side/process/toss-card-process-07.webp', mobile: 'side/process-mobile/toss-card-process-m-07.webp', alt: '단계별 품질 확인' },
      { src: 'side/process/toss-card-process-08.webp', mobile: 'side/process-mobile/toss-card-process-m-08.webp', alt: '강점에 맞춘 도구 선택' },
      { src: 'side/process/toss-card-process-09.webp', mobile: 'side/process-mobile/toss-card-process-m-09.webp', alt: 'AI가 놓친 부분 바로잡기' },
      { src: 'side/process/toss-card-process-10.webp', mobile: 'side/process-mobile/toss-card-process-m-10.webp', alt: '다음 작업을 위한 기준 정리' },
    ],
    files: [{ name: '작업지시서_토스카드', type: 'MD', size: '29.1KB', path: 'side/files/toss-card-brief.enc' }],
  },
];

// 책장 끝에 붙는 "준비 중" 빈 카드 수. 눌러도 펼쳐지거나 이동하지 않고, 분류 탭의 개수에도 들어가지 않는다.
// 실제 작업을 추가할 때마다 이 숫자를 줄이고, 필요 없어지면 0으로 둔다.
export const EMPTY_CARDS = 5;

// 게시일 표시: '2027-01-01' → '2027.01.01'
export const formatSideDate = (date: string) => date.replace(/-/g, '.');
