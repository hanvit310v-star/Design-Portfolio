// 사이드 프로젝트 첨부 파일을 암호화해 public/side/files/<이름>.enc 로 저장한다. 비밀번호는 묻지 않는다.
//   사용법: npm run lock-file -- "<원본 파일 경로>" <저장할 이름(영문·숫자·하이픈)>
// 저장소가 공개라서 원본을 올리면 누구나 받을 수 있다 — 반드시 이 .enc 파일만 올린다.
// key.json의 자물쇠(공개 키)로 잠그고, 여는 것은 비밀번호를 아는 사람만 할 수 있다(scripts/lock-password.mjs 참고).
// 파일 구조: 'SIDE2' + RSA로 감싼 AES 키(384) + iv(12) + AES-GCM 암호문. 푸는 쪽은 src/components/LockedFile.tsx
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public/side/files');

const fail = (message) => { console.error(`\n${message}`); process.exit(1); };

const [source, name] = process.argv.slice(2);
if (!source || !/^[a-z0-9-]+$/.test(name ?? '')) fail('사용법: npm run lock-file -- "<원본 파일 경로>" <저장할 이름(영문 소문자·숫자·하이픈)>');
const sourcePath = path.resolve(source);
if (sourcePath.startsWith(root + path.sep)) fail('원본이 프로젝트 폴더 안에 있습니다. 함께 공개될 수 있으니 폴더 밖으로 옮긴 뒤 다시 실행해 주세요.');
const content = await readFile(sourcePath).catch(() => fail(`파일을 찾을 수 없습니다: ${sourcePath}`));
const { publicKey } = JSON.parse(await readFile(path.join(dir, 'key.json'), 'utf8').catch(() => fail('비밀번호가 아직 등록되지 않았습니다. 먼저 npm run lock-password 를 실행해 주세요.')));

// 원래 파일 이름도 함께 암호화한다: 이름 길이(2바이트) + 이름 + 내용
const fileName = path.basename(sourcePath).normalize('NFC');
const nameBytes = Buffer.from(fileName);
const length = Buffer.alloc(2);
length.writeUInt16BE(nameBytes.length);

const { subtle } = crypto;
const iv = crypto.getRandomValues(new Uint8Array(12));
const aes = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
const rsa = await subtle.importKey('spki', Buffer.from(publicKey, 'base64'), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
const wrapped = await subtle.encrypt({ name: 'RSA-OAEP' }, rsa, await subtle.exportKey('raw', aes));
const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, aes, Buffer.concat([length, nameBytes, content]));

await writeFile(path.join(dir, `${name}.enc`), Buffer.concat([Buffer.from('SIDE2'), Buffer.from(wrapped), iv, Buffer.from(encrypted)]));

const kb = content.length / 1000;
const { name: title, ext } = path.parse(fileName);
console.log(`\n잠근 파일을 저장했습니다. src/data/sideProjects.ts의 files에는 이렇게 적습니다:
{ name: '${title}', type: '${ext.slice(1).toUpperCase()}', size: '${kb < 1000 ? `${kb.toFixed(1)}KB` : `${(kb / 1000).toFixed(1)}MB`}', path: 'side/files/${name}.enc' }`);
