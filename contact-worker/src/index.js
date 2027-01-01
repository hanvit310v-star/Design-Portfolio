// 문의 중계 서버: 사이트의 문의 패널(src/components/ContactWidget.tsx)이 보낸 내용을 텔레그램으로 전달한다.
// 문의 내용은 여기에 저장하지 않는다.

const SITE = 'https://hanvit310v-star.github.io';
const isAllowedOrigin = (origin) => origin === SITE || /^http:\/\/localhost:\d+$/.test(origin);

const MAX = { name: 40, email: 100, page: 100, message: 2000 }; // 패널의 maxLength와 맞춘다
const MAX_BODY = 20_000;

const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!isAllowedOrigin(origin)) return new Response('Forbidden', { status: 403 });

    const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers });

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: { ...headers, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' },
      });
    }
    if (request.method !== 'POST') return reply(405, 'method');

    const { success } = await env.LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return reply(429, 'too_many');

    let body;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY) return reply(413, 'too_long');
      body = JSON.parse(raw);
    } catch {
      return reply(400, 'invalid');
    }
    if (!body || typeof body !== 'object') return reply(400, 'invalid');

    // 사람 눈에는 안 보이는 칸이 채워져 있으면 봇이다. 눈치채지 못하게 성공한 척하고 버린다.
    if (body.website) return reply(200);

    const name = oneLine(body.name);
    const email = oneLine(body.email);
    const page = oneLine(body.page).slice(0, MAX.page);
    const message = String(body.message ?? '').trim();
    const valid = name && message && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      && name.length <= MAX.name && email.length <= MAX.email && message.length <= MAX.message;
    if (!valid) return reply(400, 'invalid');

    // parse_mode를 쓰지 않아서 문의 내용에 든 기호가 서식으로 해석되지 않는다
    try {
      const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: `📩 새 문의\n\n이름: ${name}\n이메일: ${email}\n페이지: ${page || '-'}\n\n${message}`,
          link_preview_options: { is_disabled: true },
        }),
      });
      if (res.ok) return reply(200);
      console.error('텔레그램 전송 실패', res.status);
    } catch {
      console.error('텔레그램에 연결하지 못함');
    }
    return reply(502, 'delivery');
  },
};
