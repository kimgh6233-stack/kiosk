// 동치미 다운로드 게이트 서버 (Cloudflare Worker)
// 목적: 3장·5장 리딩 결제 확인 뒤에만, 짧은 시간만 열리는 다운로드 주소를 준다.
// 설치 파일은 공개 저장소가 아니라 비공개 R2 버킷에만 둔다.
//
// 필요한 바인딩/시크릿 (값은 코드·저장소·독스에 적지 않는다):
// - R2 버킷 바인딩: APK_BUCKET  (비공개, 공개 액세스 끔)
// - KV 네임스페이스 바인딩: CODES
// - 시크릿: DOWNLOAD_SECRET (토큰 서명용 긴 무작위 문자열)
// - 시크릿: ADMIN_SECRET    (코드 발급용 긴 무작위 문자열)
// - 변수: APK_KEY (예: dongchimi-galaxy.apk), ALLOWED_ORIGIN (다운로드 사이트 주소)
//
// 흐름:
// 1) 크몽에서 3장·5장 결제 확인 -> 관리자가 POST /admin/issue 로 1회용 코드를 발급
// 2) 그 코드를 구매자 이메일로 안내 (이메일 발송은 아직 수동/별도 연결)
// 3) 구매자가 사이트에 코드 입력 -> POST /verify -> 10분짜리 서명 토큰 발급
// 4) GET /download?token=... -> 토큰이 맞고 안 만료됐을 때만 R2에서 파일 전송

const TOKEN_TTL_SECONDS = 600; // 10분
const CODE_TTL_SECONDS = 60 * 60 * 24 * 14; // 코드 유효 14일

function cors(env) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}
function json(env, status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(env) },
  });
}
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function randomCode() {
  // 사람이 이메일로 받아 입력하기 쉬운 8자리 코드 (헷갈리는 문자 제외)
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => alphabet[b % alphabet.length]).join('');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) });
    if (!env.DOWNLOAD_SECRET || !env.ADMIN_SECRET || !env.APK_BUCKET || !env.CODES) {
      return json(env, 503, { ok: false, error: '서버 설정이 아직 끝나지 않았어요.' });
    }

    // 관리자: 결제 확인 뒤 1회용 코드 발급 (이메일 안내는 별도)
    if (url.pathname === '/admin/issue' && request.method === 'POST') {
      const auth = request.headers.get('Authorization') || '';
      if (!timingSafeEqual(auth, 'Bearer ' + env.ADMIN_SECRET)) return json(env, 401, { ok: false });
      const code = randomCode();
      const hash = await sha256Hex('code:' + code);
      await env.CODES.put('code:' + hash, JSON.stringify({ issuedAt: Date.now(), used: false }), { expirationTtl: CODE_TTL_SECONDS });
      return json(env, 200, { ok: true, code, expiresInDays: 14 });
    }

    // 구매자: 코드 확인 -> 짧은 다운로드 토큰
    if (url.pathname === '/verify' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch { return json(env, 400, { ok: false }); }
      const code = String(body.code || '').trim().toUpperCase();
      if (!code) return json(env, 400, { ok: false, error: '코드를 입력해 주세요.' });
      const hash = await sha256Hex('code:' + code);
      const raw = await env.CODES.get('code:' + hash);
      if (!raw) return json(env, 403, { ok: false, error: '코드가 맞지 않아요. 이메일로 안내받은 코드를 다시 확인해 주세요.' });
      const record = JSON.parse(raw);
      if (record.used) return json(env, 403, { ok: false, error: '이미 사용한 코드예요.' });
      const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
      const payload = hash.slice(0, 16) + '.' + exp;
      const sig = await hmacHex(env.DOWNLOAD_SECRET, payload);
      return json(env, 200, { ok: true, downloadUrl: url.origin + '/download?token=' + payload + '.' + sig, expiresInSeconds: TOKEN_TTL_SECONDS });
    }

    // 다운로드: 서명 토큰이 맞을 때만 비공개 버킷에서 전송
    if (url.pathname === '/download' && request.method === 'GET') {
      const parts = String(url.searchParams.get('token') || '').split('.');
      if (parts.length !== 3) return json(env, 403, { ok: false });
      const [id, expText, sig] = parts;
      const exp = Number(expText);
      if (!exp || exp < Math.floor(Date.now() / 1000)) return json(env, 403, { ok: false, error: '다운로드 주소가 만료됐어요. 코드를 다시 입력해 주세요.' });
      const expected = await hmacHex(env.DOWNLOAD_SECRET, id + '.' + expText);
      if (!timingSafeEqual(sig, expected)) return json(env, 403, { ok: false });
      const object = await env.APK_BUCKET.get(env.APK_KEY || 'dongchimi-galaxy.apk');
      if (!object) return json(env, 404, { ok: false, error: '파일이 아직 준비되지 않았어요.' });
      return new Response(object.body, {
        headers: {
          'Content-Type': 'application/vnd.android.package-archive',
          'Content-Disposition': 'attachment; filename="dongchimi-galaxy.apk"',
          'Cache-Control': 'no-store',
          ...cors(env),
        },
      });
    }

    return json(env, 404, { ok: false });
  },
};
