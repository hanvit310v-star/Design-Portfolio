// 사이드 프로젝트 첨부 파일을 비밀번호로 암호화해 public/side/files/<이름>.enc 로 저장한다.
//   사용법: npm run lock-file -- "<원본 파일 경로>" <저장할 이름(영문·숫자·하이픈)>
// 저장소가 공개라서 원본을 올리면 누구나 받을 수 있다 — 반드시 이 .enc 파일만 올린다.
// 비밀번호는 어디에도 저장하지 않는다. 바꾸려면 같은 이름으로 다시 실행하면 된다.
// 파일 구조: 'SIDE1' + salt(16) + iv(12) + AES-GCM 암호문. 푸는 쪽은 src/components/LockedFile.tsx
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LockedFile.tsx와 같아야 한다. 숫자 6자리는 경우의 수가 적어서, 한 번 대입하는 데 드는 시간을 일부러 길게 잡았다.
const ITERATIONS = 3_000_000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const fail = (message) => { console.error(`\n${message}`); process.exit(1); };

// 입력한 글자가 화면에 보이지 않는 비밀번호 입력
const askPassword = (label) => new Promise((resolve) => {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) fail('터미널에서 직접 실행해 주세요.');
  stdin.setRawMode(true); // 안내 문구보다 먼저 켜야 빠르게 입력해도 글자가 보이지 않는다
  stdout.write(label);
  stdin.setEncoding('utf8');
  stdin.resume();
  let value = '';
  const onData = (chunk) => {
    for (const ch of chunk) {
      if (ch === '\r' || ch === '\n') {
        stdin.off('data', onData);
        stdin.setRawMode(false);
        stdin.pause();
        stdout.write('\n');
        resolve(value.normalize('NFC'));
        return;
      }
      if (ch === '\u0003') { stdin.setRawMode(false); fail('취소했습니다.'); }
      if (ch === '\u007f' || ch === '\b') value = [...value].slice(0, -1).join('');
      else if (ch >= ' ') value += ch;
    }
  };
  stdin.on('data', onData);
});

const [source, name] = process.argv.slice(2);
if (!source || !/^[a-z0-9-]+$/.test(name ?? '')) fail('사용법: npm run lock-file -- "<원본 파일 경로>" <저장할 이름(영문 소문자·숫자·하이픈)>');
const sourcePath = path.resolve(source);
if (sourcePath.startsWith(root + path.sep)) fail('원본이 프로젝트 폴더 안에 있습니다. 함께 공개될 수 있으니 폴더 밖으로 옮긴 뒤 다시 실행해 주세요.');
const content = await readFile(sourcePath).catch(() => fail(`파일을 찾을 수 없습니다: ${sourcePath}`));

const password = await askPassword('비밀번호 (숫자 6자리, 화면에 보이지 않음): ');
if (!/^\d{6}$/.test(password)) fail('비밀번호는 숫자 6자리여야 합니다. 다시 실행해 주세요.');
if (password !== (await askPassword('비밀번호 다시 입력: '))) fail('두 비밀번호가 다릅니다. 다시 실행해 주세요.');

// 원래 파일 이름도 함께 암호화한다: 이름 길이(2바이트) + 이름 + 내용
const fileName = Buffer.from(path.basename(sourcePath).normalize('NFC'));
const length = Buffer.alloc(2);
length.writeUInt16BE(fileName.length);

const { subtle } = crypto;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, key, Buffer.concat([length, fileName, content]));

const out = path.join(root, 'public/side/files', `${name}.enc`);
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, Buffer.concat([Buffer.from('SIDE1'), salt, iv, Buffer.from(encrypted)]));
console.log(`\n잠근 파일을 저장했습니다: ${path.relative(root, out)}`);
