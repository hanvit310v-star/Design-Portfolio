// 문의 중계 서버 주소. `npm run contact-setup`이 배포를 마치면 자동으로 채운다.
// 공개되어도 되는 주소다(비밀 키는 중계 서버에만 있다). 비어 있으면 배포 사이트에 문의 버튼이 나오지 않는다.
// vite.config.ts도 이 값을 읽어 보안 정책(CSP)의 통신 허용 목록에 넣는다.
export const CONTACT_ENDPOINT = 'https://portfolio-contact.vit-design-portfolio.workers.dev';
