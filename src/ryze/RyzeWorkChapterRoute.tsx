// /projects/2/:chapter 라우트 — 화면 폭에 따라 PC 화면과 태블릿·모바일 화면 중 하나를 고른다.
//  - 1280px 이상: RyzeWorkChapterDetail(기존 PC 화면 그대로)
//  - 1279px 이하: RyzeWorkChapterCompact.tsx의 세로 배치 화면
// 분기를 이 파일에 따로 둔 이유 — Compact 화면은 RyzeWorkChapterDetail의 데이터·차트를 가져다 쓰므로,
// Detail 안에서 Compact를 다시 불러오면 두 파일이 서로를 불러오는 순환 참조가 된다.
import React from 'react';
import { useParams } from 'react-router-dom';
import { useRyzeCompact } from './shared';
import RyzeWorkChapterDetail from './RyzeWorkChapterDetail';
import { RyzeGalleryChapterCompact, RyzePlanningCompact } from './RyzeWorkChapterCompact';
import { hasRyzeGallery } from './RyzeWorkGallery';

const RyzeWorkChapterRoute: React.FC = () => {
  const compact = useRyzeCompact();
  const { chapter = '' } = useParams();
  if (compact && chapter === 'planning') return <RyzePlanningCompact />;
  if (compact && hasRyzeGallery(chapter)) return <RyzeGalleryChapterCompact slug={chapter} />;
  return <RyzeWorkChapterDetail />;
};

export default RyzeWorkChapterRoute;
