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

export interface SideFile {
  label: string;
  type: string; // 이름 아래에 작게 표시 (예: 'PDF', 'Figma')
  size?: string; // 원본 파일 크기 (예: '9.6KB')
  path?: string; // npm run lock-file로 잠근 .enc 파일 (예: 'side/files/이름.enc'). 비밀번호가 맞아야 받을 수 있다. 없으면 '준비 중'
}

// 파일 경로는 모두 public/ 기준이다. ?가 붙은 칸은 비워 두면 화면에서 그 부분이 숨겨진다.
export interface SideProject {
  id: string; // 작업을 구분하는 이름. 서로 겹치지 않게 영문·숫자·하이픈으로 쓴다.
  title: string; // 영어 제목은 Ivy Presto 이탤릭, 한글이 섞이면 Pretendard로 보인다.
  category: SideCategory; // 대표 분류 하나만
  date: string; // 게시일 'YYYY-MM-DD'. 화면에 표시하고 날짜순 정렬에도 쓴다.
  thumbnail: string; // 책장 이미지. 상세 팝업의 대표 이미지(영상이 있으면 재생 전 화면)로도 쓴다.
  ratio?: number; // 책장에서 펼쳐졌을 때의 가로/세로 비율 = 이미지 가로÷세로 (세로형 0.8, 16:9 영상은 16 / 9). 기본 0.8
  focus?: string; // 책장에서 이미지가 잘릴 때 남길 위치 (CSS object-position, 예: '90% 50%'). 기본은 가운데
  preview?: string; // 책장에서 호버하면 무음으로 도는 짧은 영상. 없으면 video를 쓴다.
  video?: string; // 상세 팝업에서 소리와 함께 재생하는 본편
  overview?: string;
  period?: string;
  tools?: string;
  process?: SideProcessStep[];
  images?: string[]; // 제작 과정 아래에 크게 이어서 보여줄 이미지들
  files?: SideFile[];
}

// 책장은 작업 개수에 맞춰 자동으로 늘고 줄며, 순서는 여기 적은 차례가 아니라 게시일(date)로 정해진다.
export const SIDE_PROJECTS: SideProject[] = [
  {
    id: 'toss-card',
    title: 'Toss Card',
    category: 'Motion Graphics',
    date: '2027-01-01',
    thumbnail: 'side/toss-card-thumb.jpg',
    ratio: 16 / 9,
    focus: '92% 50%', // 좁은 화면에서 잘릴 때 카드와 지갑이 보이도록
    preview: 'side/toss-card-preview.mp4',
    video: 'side/toss-card-4k.mp4',
    overview:
      '“토스 카드, 나다움을 고르다”를 주제로 만든 25초 모션그래픽입니다. 누구나 자신에게 맞는 카드를 스스로 고른다는 생각에서 출발해, 카드마다 디자인에 담긴 배려를 장면별로 보여 줍니다.\n\n토스의 공식 광고가 아닌 개인 연습 작업입니다.',
    files: [{ label: '작업 지시서', type: 'MD', size: '9.6KB', path: 'side/files/toss-card-brief.enc' }],
  },
];

// 책장 끝에 붙는 "준비 중" 빈 카드 수. 눌러도 펼쳐지거나 이동하지 않고, 분류 탭의 개수에도 들어가지 않는다.
// 실제 작업을 추가할 때마다 이 숫자를 줄이고, 필요 없어지면 0으로 둔다.
export const EMPTY_CARDS = 5;

// 게시일 표시: '2027-01-01' → '2027.01.01'
export const formatSideDate = (date: string) => date.replace(/-/g, '.');

// 한글이 섞인 제목은 Ivy Presto에 글자가 없어 어색한 대체 글꼴로 보이므로 Pretendard로 바꿔 쓴다.
export const sideTitleClass = (title: string) =>
  /[\u3131-\uD79D]/.test(title) ? 'font-pretendard font-semibold tracking-tight' : 'font-ivypresto font-light italic';
