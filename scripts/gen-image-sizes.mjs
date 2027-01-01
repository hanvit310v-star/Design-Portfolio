// 프로젝트 상세(추모·29cm·CGV)와 사이드 프로젝트 Process 이미지의 가로·세로 픽셀 크기 목록을 만든다.
//   실행: node scripts/gen-image-sizes.mjs
// → src/data/imageSizes.ts 를 다시 쓴다. public/ 아래 FOLDERS에 적힌 폴더의 이미지를 교체·추가했다면 한 번 실행한다.
//
// 왜 필요한가: <img>에 크기 정보가 없으면 이미지가 도착하기 전까지 높이가 0이라, 아직 안 받은 이미지들이 한 지점에
// 겹쳐 있다가 그 근처로 스크롤하는 순간 전부 한꺼번에 요청·디코딩돼 버벅이고, 페이지 길이도 계속 바뀐다.
// 크기를 미리 알려주면 브라우저가 자리를 먼저 잡아 둔다(이미지가 뜬 뒤의 모습은 완전히 같다).
// 외부 라이브러리 없이 WebP/PNG/JPEG 파일 머리(header)만 읽어 크기를 구한다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath — 폴더 이름에 한글·공백이 있어도 올바른 경로로 바꾼다(URL 그대로 쓰면 %E1… 로 깨짐).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDERS = ['Choomo', '29CM', 'CGV', 'side/process', 'side/process-mobile'];
const OUT = path.join(ROOT, 'src/data/imageSizes.ts');

function sizeOf(buf) {
  // PNG
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  // WebP
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
    if (chunk === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (chunk === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
    }
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      }
      i += 2 + len;
    }
  }
  return null;
}

const entries = [];
for (const folder of FOLDERS) {
  const dir = path.join(ROOT, 'public', folder);
  for (const name of fs.readdirSync(dir).sort()) {
    if (!/\.(webp|png|jpe?g)$/i.test(name)) continue;
    const size = sizeOf(fs.readFileSync(path.join(dir, name)));
    if (size) entries.push([`${folder}/${name}`, size]);
  }
}

const body = entries.map(([k, [w, h]]) => `  ${JSON.stringify(k)}: [${w}, ${h}],`).join('\n');
fs.writeFileSync(
  OUT,
  `// 자동 생성 파일 — 직접 고치지 말고 \`node scripts/gen-image-sizes.mjs\`로 다시 만든다.\n` +
    `// 프로젝트 상세 이미지의 [가로, 세로] 픽셀 크기. <img width/height>로 자리를 미리 잡는 데 쓴다.\n` +
    `// 목록에 없는 이미지는 크기 정보 없이(예전 방식 그대로) 표시되고, 크기가 실제와 달라도 이미지가 뜨면\n` +
    `// 실제 비율로 그려지므로 모양이 찌그러지지는 않는다.\n` +
    `export const IMAGE_SIZES: Record<string, [number, number]> = {\n${body}\n};\n`,
);
console.log(`${entries.length} images → ${path.relative(ROOT, OUT)}`);
