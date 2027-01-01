// 홈 Portfolio 섹션 아래 "Side Projects" 목록. 책장(SideProjects.tsx)과
// 작업별 상세 페이지(/side/:id, SideProjectDetail.tsx)가 모두 이 파일만 보고 그려진다.
// 항목을 추가하면 책장·분류 탭·개수·상세 페이지가 자동으로 생긴다.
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
  type: string; // 오른쪽에 작게 표시 (예: 'PDF', 'Figma')
  path?: string; // public/ 기준 경로 또는 https 링크. 없으면 '준비 중'으로 보인다.
}

// 파일 경로는 모두 public/ 기준이다. ?가 붙은 칸은 비워 두면 화면에서 그 부분이 숨겨진다.
export interface SideProject {
  id: string; // 상세 페이지 주소가 된다: /side/<id>. 영문·숫자·하이픈만 쓴다.
  title: string; // 영어 제목은 Ivy Presto 이탤릭, 한글이 섞이면 Pretendard로 보인다.
  category: SideCategory; // 대표 분류 하나만
  thumbnail: string; // 책장 이미지. 영상이 없으면 상세 페이지 대표 이미지로도 쓴다.
  ratio?: number; // 책장에서 펼쳐졌을 때의 가로/세로 비율 = 이미지 가로÷세로 (세로형 0.8, 가로형 1.6). 기본 0.8
  video?: string; // 책장에서 펼치면 무음 미리보기, 상세 페이지에서 재생
  overview?: string;
  period?: string;
  tools?: string;
  process?: SideProcessStep[];
  images?: string[]; // 제작 과정 아래에 크게 이어서 보여줄 이미지들
  files?: SideFile[];
}

// 책장은 작업 개수에 맞춰 자동으로 늘고 줄며, 분류 탭은 분류가 2개 이상이 되면 나타난다.
// TODO: 아래 한 개는 임시 내용이다(이미지는 RYZE 이미지 축소본). 실제 작업으로 바꾼 뒤 public/side/temp-*.jpg를 지운다.
export const SIDE_PROJECTS: SideProject[] = [
  {
    id: 'temp-01',
    title: 'Work Title 01',
    category: 'Motion Graphics',
    thumbnail: 'side/temp-01.jpg',
    ratio: 1.57,
    overview: '이 작업을 왜 만들었고 무엇을 보여주고 싶었는지 적는 자리입니다. 두세 문장이면 충분합니다.',
    period: '제작 기간',
    tools: '사용한 도구',
    process: [
      { title: '첫 번째 단계', text: '어떻게 만들었는지 글로 설명하는 자리입니다. 옆에는 스케치나 작업 화면을 둡니다.', image: 'side/temp-process-1.jpg' },
      { title: '두 번째 단계', text: '단계는 필요한 만큼 추가합니다. 이미지 대신 짧은 영상도 넣을 수 있습니다.', image: 'side/temp-process-2.jpg' },
    ],
    files: [{ label: '파일 이름', type: 'PDF' }],
  },
];

// 책장 끝에 붙는 "준비 중" 빈 카드 수. 눌러도 펼쳐지거나 이동하지 않고, 분류 탭의 개수에도 들어가지 않는다.
// 실제 작업을 추가할 때마다 이 숫자를 줄이고, 필요 없어지면 0으로 둔다.
export const EMPTY_CARDS = 5;

// 한글이 섞인 제목은 Ivy Presto에 글자가 없어 어색한 대체 글꼴로 보이므로 Pretendard로 바꿔 쓴다.
export const sideTitleClass = (title: string) =>
  /[\u3131-\uD79D]/.test(title) ? 'font-pretendard font-semibold tracking-tight' : 'font-ivypresto font-light italic';
