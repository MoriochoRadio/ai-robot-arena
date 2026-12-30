// 고물 로봇 격투 물리. 강체 + 관절 모터 + 접촉을 직접 풀고, 신경망 조종기까지 이 안에서 돕니다.
// 같은 WebAssembly를 훈련(node)과 화면(브라우저)이 함께 쓰므로 같은 씨앗이면 결과가 똑같습니다.
// 빌드: tools/build-arena.sh
#define E(n) __attribute__((export_name(#n)))
typedef unsigned int u32;
#define PI 3.14159265f
#define NB 10            // 로봇 하나의 몸 조각: 0 몸통, 1 머리, 2~9 팔(위팔, 아래팔) x4
#define NA 4
#define MAXS 6
static inline float sq(float x) { return __builtin_sqrtf(x); }
static inline float fabsx(float x) { return __builtin_fabsf(x); }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float sn(float x) { float k = __builtin_floorf(x / (2 * PI) + 0.5f); x -= k * 2 * PI; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; float y = x * x; return x * (1 + y * (-1.f / 6 + y * (1.f / 120 + y * (-1.f / 5040 + y / 362880)))); }
static inline float cs(float x) { return sn(x + PI / 2); }
static inline float th(float x) { x = cl(x, -4.5f, 4.5f); float y = x * x; return cl(x * (135135 + y * (17325 + y * (378 + y))) / (135135 + y * (62370 + y * (3150 + y * 28))), -1, 1); }

typedef struct { float x, y, z; } V;
typedef struct { float x, y, z, w; } Q;
typedef struct { V a, b, c; } M; // 행
static inline V v3(float x, float y, float z) { V r = { x, y, z }; return r; }
static inline V add(V a, V b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v3(a.x * s, a.y * s, a.z * s); }
static inline V mad(V a, V b, float s) { return v3(a.x + b.x * s, a.y + b.y * s, a.z + b.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float len(V a) { return sq(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 1e-8f ? mul(a, 1 / l) : v3(0, 1, 0); }
static inline Q qmul(Q a, Q b) { Q r = { a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z }; return r; }
static inline Q qaxis(V ax, float t) { float s = sn(t * 0.5f); Q r = { ax.x * s, ax.y * s, ax.z * s, cs(t * 0.5f) }; return r; }
static inline M qmat(Q q) {
  float x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2;
  M m = { { 1 - yy - zz, xy - wz, xz + wy }, { xy + wz, 1 - xx - zz, yz - wx }, { xz - wy, yz + wx, 1 - xx - yy } }; return m;
}
static inline V mv(const M *m, V v) { return v3(dot(m->a, v), dot(m->b, v), dot(m->c, v)); }
static inline V mtv(const M *m, V v) { return v3(m->a.x * v.x + m->b.x * v.y + m->c.x * v.z, m->a.y * v.x + m->b.y * v.y + m->c.y * v.z, m->a.z * v.x + m->b.z * v.y + m->c.z * v.z); }
static M inv3(const M *m) {
  V a = m->a, b = m->b, c = m->c; V r0 = cross(b, c), r1 = cross(c, a), r2 = cross(a, b); float d = 1 / dot(a, r0);
  M r = { { r0.x * d, r1.x * d, r2.x * d }, { r0.y * d, r1.y * d, r2.y * d }, { r0.z * d, r1.z * d, r2.z * d } }; return r;
}

// ---------- 유전자 ----------
// 몸 12 + 팔 유전자 2개 x (모양 10 + 두뇌) + 운전 두뇌
#define ND 19
#define HD 10
#define OD 3
#define NI 18
#define HI 8
#define OI 4
#define G_BODY 12
#define G_ARM 10
#define W_ARM (NI * HI + HI + HI * OI + OI)
#define W_DRV (ND * HD + HD + HD * OD + OD)
#define G_ONE (G_ARM + W_ARM)
#define G_LEN (G_BODY + 2 * G_ONE + W_DRV)
enum { W_FIST, W_HAMMER, W_FORK, W_FAN, W_PAN, W_PLUNGER };
enum { L_WHEEL, L_BIPED, L_SPIDER, L_POGO, L_TRACK };

typedef struct { V a, b; float r; } Cap;
typedef struct {
  V p, v, w, iI; Q q; float im, m; M R, I; // I: 세계 좌표 관성의 역
  Cap c[2]; int nc; V ca[2], cb[2]; float rad; // rad: 경계 반지름
  float hp, hpm, sharp; int on; // on: 1 붙어 있음, 2 떨어져 나감(잔해), 0 없음
} B;
typedef struct { // 팔 하나
  int on, gene; float mir, az, l1, l2, tw, phase, freq, T, spin; V mount; int weapon; float size;
  Q tU, tF; float str; V tipL; // 아래팔 좌표의 끝
  int stuck; V sa, sb; int sb_i; float st, cool, touch; V prevTip, tipV;
  const float *w;
} Arm;
typedef struct {
  const float *g; B b[NB]; Arm a[NA]; int na, legs, ns; float legH, sw, sl, mass, vmax, side, turn, engine, mu, gyro, ks, power;
  V sup[MAXS]; float supc[MAXS]; V supw[MAXS]; int grounded; float cmd[3], down, air, hopT, hpmax, dealt, taken, lastHit, r0; V headM; int blind, downs, out, loose; float yaw; float hitB[NB], hitT[NB];
} R;
typedef struct { R r[2]; float t; int frame, over, win, how; u32 rng; float quiet; int nev; float ev[64 * 8]; int dbgc; float close0, approach; } W;
static W w0, *W0 = &w0;

static u32 rnd(void) { u32 x = W0->rng; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return W0->rng = x; }
static float rf(void) { return (rnd() >> 8) * (1.f / 16777216.f); }

#define RING 5.0f
#define LIP 4.55f
#define GRAV 15.0f
#define TMAX 25.0f
static inline float groundH(float x, float z, V *n) {
  float r2 = x * x + z * z; if (r2 > RING * RING) return -99; if (r2 < LIP * LIP) { *n = v3(0, 1, 0); return 0; }
  float r = sq(r2), d = r - LIP, s = 2.3f * d; *n = norm(v3(-x / r * s, 1, -z / r * s)); return 1.15f * d * d;
}
static void event(int type, int who, int part, float s, V p, int x) {
  if (W0->nev >= 64) return; float *e = W0->ev + 8 * W0->nev++; e[0] = type; e[1] = who; e[2] = part; e[3] = s; e[4] = p.x; e[5] = p.y; e[6] = p.z; e[7] = x;
}
enum { EV_HIT = 1, EV_ARMOFF, EV_HEADOFF, EV_DOWN, EV_UP, EV_STICK, EV_OUT, EV_KO, EV_CLASH, EV_TIME, EV_COUNT };

static void capsule(B *b, float r, float h, float m) { // z축 캡슐의 관성
  float iz = 0.5f * m * r * r, ix = m * (r * r * 0.4f + h * h / 3 + 0.4f * r * h); b->m = m; b->im = 1 / m; b->iI = v3(1 / ix, 1 / ix, 1 / iz);
}
static void refresh(B *b) {
  b->R = qmat(b->q); M *r = &b->R; V d = b->iI;
  V x = v3(r->a.x * d.x, r->a.y * d.y, r->a.z * d.z), y = v3(r->b.x * d.x, r->b.y * d.y, r->b.z * d.z), z = v3(r->c.x * d.x, r->c.y * d.y, r->c.z * d.z);
  b->I.a = v3(dot(x, r->a), dot(x, r->b), dot(x, r->c)); b->I.b = v3(b->I.a.y, dot(y, r->b), dot(y, r->c)); b->I.c = v3(b->I.a.z, b->I.b.z, dot(z, r->c));
  for (int i = 0; i < b->nc; i++) { b->ca[i] = add(b->p, mv(r, b->c[i].a)); b->cb[i] = add(b->p, mv(r, b->c[i].b)); }
}
static inline float ge(const float *g, int i, float a, float b) { return a + (b - a) * cl(g[i], 0, 1); }

// 심판이 정한 무기와 다리의 힘 조절값. 훈련 중에 한쪽만 이기지 않게 맞춘 뒤 고정함 (tools/train.cjs)
static float TU[11] = { 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1 };
E(tune) float *tune(void) { return TU; }
static const float WD[6][4] = { // 밀도, 날카로움, 기본 길이, 튼튼함
  { 1.25f, 1.0f, 0, 1.0f }, { 1.5f, 1.15f, 0, 0.9f }, { 0.7f, 2.1f, 0, 0.9f }, { 0.8f, 0.7f, 0, 0.9f }, { 1.0f, 0.75f, 0, 1.9f }, { 0.8f, 0.6f, 0, 1.0f } };

static void decode(R *o, const float *g) {
  for (u32 i = 0; i < sizeof(R); i++) ((char *)o)[i] = 0;
  o->g = g; o->legs = (int)cl(g[0], 0, 4); int ax = (int)cl(g[1], 0, 2);
  float hl = ge(g, 2, 0.08f, 0.5f), r = ge(g, 3, 0.34f, 0.62f), hr = ge(g, 6, 0.16f, 0.34f), gear = ge(g, 8, 0.8f, 1.2f), armor = ge(g, 9, 0.75f, 1.5f);
  if (ax == 1) hl *= 0.85f;
  static const float LT[5][9] = { // 높이 최소/최대, 앞 속도, 옆 속도, 도는 빠르기, 접지, 균형 도움, 다리 무게, 폭
    { 0.16f, 0.36f, 4.4f, 0.5f, 4.8f, 1.0f, 0.0f, 1.1f, 1.00f },
    { 0.42f, 0.85f, 3.9f, 2.6f, 5.6f, 1.1f, 0.9f, 1.0f, 0.85f },
    { 0.26f, 0.60f, 3.9f, 3.6f, 5.0f, 1.15f, 0.1f, 1.3f, 1.35f },
    { 0.40f, 0.80f, 4.4f, 3.2f, 6.2f, 1.1f, 1.6f, 0.7f, 0.50f },
    { 0.18f, 0.34f, 3.7f, 0.2f, 4.0f, 1.45f, 0.0f, 1.9f, 1.05f } };
  const float *L = LT[o->legs];
  o->legH = ge(g, 4, L[0], L[1]); float st = ge(g, 5, 0.75f, 1.3f) * L[8];
  // 팔 읽기
  float ma = 0; int n = 0;
  for (int k = 0; k < 2; k++) {
    const float *a = g + G_BODY + k * G_ONE; int mode = (int)cl(a[0], 0, 3); // 0 없음(첫 팔은 항상 있음), 1 가운데 하나, 2 한쪽 하나, 3 양쪽
    if (k == 0 && mode == 0) mode = 3; if (mode == 0) continue;
    for (int s = 0; s < (mode == 3 ? 2 : 1); s++) {
      Arm *A = &o->a[n]; B *u = &o->b[2 + 2 * n], *f = u + 1; A->on = 1; A->gene = k; A->mir = s ? -1 : 1; A->w = a + G_ARM;
      A->az = mode == 1 ? (k ? 0 : 0) : ge(a, 1, 0.35f, 1.75f); float hgt = ge(a, 2, -0.5f, 0.95f);
      A->l1 = ge(a, 3, 0.28f, 0.85f); A->l2 = ge(a, 4, 0.30f, 1.0f); float tk = ge(a, 5, 0.06f, 0.13f); A->weapon = (int)cl(a[6], 0, 5); A->size = ge(a, 7, 0.6f, 1.25f);
      A->tw = ge(a, 8, 0, PI / 2); A->freq = ge(a, 9, 0.5f, 3.2f); A->phase = s ? PI : 0;
      float lx = ax == 0 ? hl : 0, lz = ax == 2 ? hl : 0, ly = ax == 1 ? hl : 0, ca = cs(hgt), sa = sn(A->az), cz = cs(A->az);
      A->mount = v3((sa * r * ca + (sa > 0.05f ? lx : 0)) * A->mir, sn(hgt) * r * 0.9f + ly * (hgt > 0 ? 0.8f : 0.2f), cz * r * ca + lz * (cz > 0 ? 1 : -1));
      u->nc = 1; u->c[0].a = v3(0, 0, -A->l1 / 2); u->c[0].b = v3(0, 0, A->l1 / 2); u->c[0].r = tk; u->sharp = 0.3f;
      float mu_ = 3.2f * (A->l1 * tk * tk * PI * 3 + 0.02f); capsule(u, mx(tk, 0.1f), A->l1 / 2, mu_); u->rad = A->l1 / 2 + tk;
      const float *D = WD[A->weapon]; float z = A->size, h2 = A->l2 / 2; f->nc = 2; f->c[0].a = v3(0, 0, -h2); f->c[0].b = v3(0, 0, h2 * 0.8f); f->c[0].r = tk * 0.85f; f->sharp = D[1];
      float wm, wr;
      switch (A->weapon) {
        case W_FIST: wr = 0.21f * z; f->c[1].a = f->c[1].b = v3(0, 0, h2); wm = 1.0f * z * z * z; break;
        case W_HAMMER: wr = 0.15f * z; f->c[1].a = v3(0, 0.2f * z, h2); f->c[1].b = v3(0, -0.2f * z, h2); wm = 1.05f * z * z * z; break;
        case W_FORK: wr = 0.075f * z; f->c[1].a = v3(0, 0, h2 * 0.8f); f->c[1].b = v3(0, 0, h2 + 0.3f * z); wm = 0.75f * z * z; break;
        case W_FAN: wr = 0.27f * z; f->c[1].a = f->c[1].b = v3(0, 0, h2 + 0.05f); wm = 0.8f * z * z; break;
        case W_PAN: wr = 0.28f * z; f->c[1].a = v3(-0.1f * z, 0, h2 + 0.1f); f->c[1].b = v3(0.1f * z, 0, h2 + 0.1f); wm = 1.0f * z * z; break;
        default: wr = 0.17f * z; f->c[1].a = f->c[1].b = v3(0, 0, h2 + 0.06f); wm = 0.6f * z * z; break;
      }
      f->c[1].r = wr; A->tipL = v3(0, 0, mx(f->c[1].b.z, f->c[1].a.z)); float mf = 3.0f * (A->l2 * tk * tk * PI * 3 + 0.02f) + wm; capsule(f, mx(wr, 0.12f), h2 * 1.15f, mf); f->rad = h2 + wr + 0.3f * z;
      u->hpm = u->hp = 11 + 125 * tk; f->hpm = f->hp = (11 + 125 * tk) * D[3]; ma += mu_ + mf; n++;
    }
  }
  o->na = n;
  // 몸통, 머리
  float vol = 4.19f * r * r * r + PI * r * r * 2 * hl, mt = vol * 3.4f * armor + L[7], mh = 0.35f + 14 * hr * hr * hr, tot = mt + mh + ma; // 체급 제한 11: 넘치면 몸통 철판이 얇아짐
  if (tot > 11) mt = mx(1.6f, mt - (tot - 11)); tot = mt + mh + ma; o->mass = tot;
  B *t = &o->b[0], *hd = &o->b[1]; t->nc = 1; t->sharp = 0.45f; float up = 0.12f + 0.1f * o->legH; // 다리 무게 때문에 무게중심이 조금 아래
  V e = ax == 0 ? v3(hl, 0, 0) : ax == 1 ? v3(0, hl, 0) : v3(0, 0, hl); t->c[0].a = add(v3(0, up, 0), e); t->c[0].b = sub(v3(0, up, 0), e); t->c[0].r = r; t->rad = r + hl + up;
  float il = mt * (0.4f * r * r + hl * hl / 3 + 0.4f * r * hl), is = 0.5f * mt * r * r; t->m = mt; t->im = 1 / mt; t->iI = v3(1 / (ax == 0 ? is : il), 1 / (ax == 1 ? is : il), 1 / (ax == 2 ? is : il));
  t->hpm = t->hp = o->hpmax = (34 + 13.5f * mt) * TU[6 + o->legs]; for (int i = 0; i < n; i++) o->a[i].mount.y += up;
  hd->nc = 1; hd->c[0].a = hd->c[0].b = v3(0, 0, 0); hd->c[0].r = hr; capsule(hd, hr, 0.02f, mh); hd->iI = v3(2.5f / (mh * hr * hr), 2.5f / (mh * hr * hr), 2.5f / (mh * hr * hr)); hd->rad = hr; hd->sharp = 0.6f; hd->hpm = hd->hp = 10 + 55 * hr;
  o->headM = v3(0, up + r + (ax == 1 ? hl : 0) + hr * 0.75f, ax == 2 ? hl * 0.6f : 0.05f);
  // 다리
  float bot = r + (ax == 1 ? hl : 0) - up, wx = (r + (ax == 0 ? hl * 0.8f : 0)) * st, wz = (r + (ax == 2 ? hl * 0.8f : 0)) * st; o->sw = wx; o->sl = wz; float Lg = bot + o->legH; o->r0 = Lg;
  if (o->legs == L_BIPED) { o->ns = 4; float fl = 0.62f * r + 0.12f; for (int i = 0; i < 4; i++) o->sup[i] = v3(i & 1 ? wx * 0.62f : -wx * 0.62f, 0, i & 2 ? fl : -fl); }
  else if (o->legs == L_POGO) { o->ns = 3; for (int i = 0; i < 3; i++) o->sup[i] = v3(sn(i * 2.0944f) * wx, 0, cs(i * 2.0944f) * wx); }
  else if (o->legs == L_SPIDER) { o->ns = 6; for (int i = 0; i < 6; i++) { float q = PI / 6 + i * PI / 3; o->sup[i] = v3(sn(q) * wx, 0, cs(q) * wz); } }
  else { o->ns = 4; if (o->legs == L_TRACK) wz *= 1.15f; for (int i = 0; i < 4; i++) o->sup[i] = v3(i & 1 ? wx * 0.95f : -wx * 0.95f, 0, i & 2 ? wz : -wz); }
  float lt = __builtin_sqrtf(sq(8.5f / tot)); // 가벼울수록 빠름
  o->vmax = L[2] * lt * gear; o->side = L[3] * lt * gear; o->turn = L[4] * lt; o->engine = 62 / gear; o->mu = L[5]; o->gyro = L[6]; o->ks = tot * GRAV / (o->ns * 0.07f);
  for (int i = 0; i < n; i++) { static const float sh[5] = { 0, 1, 0.74f, 0.55f, 0.45f }; o->a[i].T = 30 * sh[n]; }
}

static void place(R *o, V at, float yaw, float power, int loose) {
  o->power = power; o->loose = loose; Q q = qaxis(v3(0, 1, 0), yaw); B *t = &o->b[0]; t->p = v3(at.x, o->r0 - 0.06f, at.z); t->q = q; t->on = 1; refresh(t);
  B *h = &o->b[1]; h->q = q; h->p = add(t->p, mv(&t->R, o->headM)); h->on = 1; refresh(h);
  for (int i = 0; i < o->na; i++) {
    Arm *A = &o->a[i]; B *u = &o->b[2 + 2 * i], *f = u + 1; A->tU = qaxis(v3(0, 1, 0), A->az * A->mir); A->tF.w = 1; A->tF.x = A->tF.y = A->tF.z = 0; A->str = 1;
    u->q = qmul(q, A->tU); u->on = 1; V m = add(t->p, mv(&t->R, A->mount)); refresh(u); u->p = add(m, mv(&u->R, v3(0, 0, A->l1 / 2))); refresh(u);
    f->q = u->q; f->on = 1; refresh(f); f->p = add(add(u->p, mv(&u->R, v3(0, 0, A->l1 / 2))), mv(&f->R, v3(0, 0, A->l2 / 2))); refresh(f); A->prevTip = add(f->p, mv(&f->R, A->tipL));
    if (loose == i) { u->hp *= 0.25f; f->hp *= 0.25f; }
  }
}

// ---------- 두뇌 ----------
static void net(const float *w, const float *in, int I, int H, int O, float *out) {
  float h[16]; for (int j = 0; j < H; j++) { float s = w[I * H + j]; const float *c = w + j * I; for (int i = 0; i < I; i++) s += c[i] * in[i]; h[j] = th(s); }
  const float *v = w + I * H + H; for (int k = 0; k < O; k++) { float s = v[H * O + k]; for (int j = 0; j < H; j++) s += v[k * H + j] * h[j]; out[k] = th(s); }
}
static float lastD[2][ND], lastA[2][NA][NI];
static void think(int me) {
  R *o = &W0->r[me], *e = &W0->r[1 - me]; B *t = &o->b[0], *et = &e->b[0];
  V f = mv(&t->R, v3(0, 0, 1)); float fl = sq(f.x * f.x + f.z * f.z); if (fl > 0.2f) o->yaw = 0; float fx = fl > 1e-3f ? f.x / fl : 0, fz = fl > 1e-3f ? f.z / fl : 1; // 바라보는 쪽
  V d = sub(et->p, t->p); float D = sq(d.x * d.x + d.z * d.z) + 1e-3f; V rv = sub(et->v, t->v); int see = !o->blind;
#define RX(v) ((v).x * fz - (v).z * fx)
#define FZ(v) ((v).x * fx + (v).z * fz)
  float in[ND], out[OD]; V upv = v3(t->R.a.y, t->R.b.y, t->R.c.y), ef = mv(&et->R, v3(0, 0, 1)); float r2 = (t->p.x * t->p.x + t->p.z * t->p.z) / (RING * RING); V c = mul(v3(-t->p.x, 0, -t->p.z), r2 / RING);
  in[0] = see ? RX(d) / D : 0; in[1] = see ? FZ(d) / D : 0; in[2] = see ? cl(D / 4, 0, 2) : 0; in[3] = see ? RX(rv) / 4 : 0; in[4] = see ? FZ(rv) / 4 : 0;
  in[5] = RX(t->v) / 4; in[6] = FZ(t->v) / 4; in[7] = t->w.y / 5; in[8] = RX(upv) * 2; in[9] = FZ(upv) * 2; in[10] = RX(c); in[11] = FZ(c); in[12] = t->hp / t->hpm; in[13] = see ? et->hp / et->hpm : 0;
  in[14] = see ? -(ef.x * d.x + ef.z * d.z) / D : 0; in[15] = see ? (ef.x * d.z - ef.z * d.x) / D : 0; in[16] = see ? (e->down > 0.3f) : 0; in[17] = sn(W0->t * 2.2f); in[18] = cl((W0->t - o->lastHit) * 0.5f, 0, 1);
  for (int i = 0; i < ND; i++) { in[i] = cl(in[i], -2, 2); lastD[me][i] = in[i]; }
  net(o->g + G_BODY + 2 * G_ONE, in, ND, HD, OD, o->cmd);
  (void)out;
  for (int i = 0; i < o->na; i++) {
    Arm *A = &o->a[i]; B *u = &o->b[2 + 2 * i], *fa = u + 1; if (fa->on != 1) continue; float ai[NI], ao[OI];
    V sh = add(t->p, mv(&t->R, A->mount)); float sa = sn(A->az * A->mir), ca = cs(A->az * A->mir);
    // 어깨 좌표: 몸통 좌표를 팔이 달린 각도만큼 돌리고, 왼팔이면 거울로
#define SF(v, X, Y, Z) { V q_ = mtv(&t->R, v); float xx = q_.x * ca - q_.z * sa; X = xx * A->mir; Y = q_.y; Z = q_.x * sa + q_.z * ca; }
    V to = sub(et->p, sh); SF(to, ai[0], ai[1], ai[2]); ai[3] = len(to) / 2; ai[0] /= 1.5f; ai[1] /= 1.5f; ai[2] /= 1.5f; SF(rv, ai[4], ai[5], ai[6]); ai[4] /= 5; ai[5] /= 5; ai[6] /= 5;
    V tip = add(fa->p, mv(&fa->R, A->tipL)), dir = sub(tip, sh); SF(dir, ai[7], ai[8], ai[9]); SF(A->tipV, ai[10], ai[11], ai[12]); ai[10] /= 8; ai[11] /= 8; ai[12] /= 8;
    ai[13] = sn(W0->t * A->freq * 2 * PI + A->phase); ai[14] = cs(W0->t * A->freq * 2 * PI + A->phase);
    V th_ = v3(0, 0, 0); float best = 9; for (int k = 0; k < e->na; k++) { B *ef_ = &e->b[3 + 2 * k]; if (ef_->on != 1) continue; V q = sub(add(ef_->p, mv(&ef_->R, e->a[k].tipL)), sh); float L = len(q); if (L < best) { best = L; th_ = q; } }
    SF(th_, ai[15], ai[16], ai[17]); if (best > 3) ai[15] = ai[16] = ai[17] = 0;
    if (!see) { ai[0] = ai[1] = ai[2] = ai[3] = ai[4] = ai[5] = ai[6] = ai[15] = ai[16] = ai[17] = 0; }
    for (int k = 0; k < NI; k++) { ai[k] = cl(ai[k], -2, 2); lastA[me][i][k] = ai[k]; }
    net(A->w, ai, NI, HI, OI, ao);
    float yaw = A->az * A->mir + ao[0] * 1.5f * A->mir, pit = -(0.35f + ao[1] * 1.25f), bend = (ao[2] * 0.5f + 0.5f) * 2.3f;
    A->tU = qmul(qaxis(v3(0, 1, 0), yaw), qaxis(v3(1, 0, 0), pit)); float c2 = cs(A->tw), s2 = sn(A->tw) * A->mir; A->tF = qaxis(v3(-c2, -s2, 0), bend); A->str = 0.55f + 0.45f * ao[3];
  }
}

// ---------- 구속 풀기 ----------
typedef struct { B *a, *b; V ra, rb, bias; M K; } J;
typedef struct { B *a, *b; V des, acc; M K; float mxi; } AJ;
typedef struct { B *a, *b; V ra, rb, n, t1, sv; float kn, bias, jn, jt, mu, vn0; int o1, i1, i2; V p; } C;
static J js[2 * (1 + NA * 2) + 8]; static AJ as_[2 * (1 + NA * 2)]; static C ct[160]; static int nj, na_, nc;
static inline V velAt(B *b, V r) { return add(b->v, cross(b->w, r)); }
static inline void imp(B *b, V r, V P, float s) { b->v = mad(b->v, P, b->im * s); b->w = mad(b->w, mv(&b->I, cross(r, P)), s); }
static void kpart(M *K, B *b, V r) { // im*1 - [r] I [r]
  M *I = &b->I; V c0 = cross(mv(I, cross(r, v3(1, 0, 0))), r), c1 = cross(mv(I, cross(r, v3(0, 1, 0))), r), c2 = cross(mv(I, cross(r, v3(0, 0, 1))), r);
  K->a.x += b->im + c0.x; K->a.y += c1.x; K->a.z += c2.x; K->b.x += c0.y; K->b.y += b->im + c1.y; K->b.z += c2.y; K->c.x += c0.z; K->c.y += c1.z; K->c.z += b->im + c2.z;
}
static void pointJ(B *a, B *b, V ra, V rb, float h, float beta) {
  J *j = &js[nj++]; j->a = a; j->b = b; j->ra = ra; j->rb = rb; V e = sub(add(b->p, rb), add(a->p, ra)); float l = len(e); if (l > 0.35f) e = mul(e, 0.35f / l); j->bias = mul(e, beta / h);
  M K = { { 0, 0, 0 }, { 0, 0, 0 }, { 0, 0, 0 } }; kpart(&K, a, ra); kpart(&K, b, rb); j->K = inv3(&K);
}
static void motorJ(B *a, B *b, Q target, float rate, float vm, float T, float h) {
  AJ *j = &as_[na_++]; j->a = a; j->b = b; Q qi = { -b->q.x, -b->q.y, -b->q.z, b->q.w }, e = qmul(target, qi); float s = e.w < 0 ? -2 : 2; V d = v3(e.x * s * rate, e.y * s * rate, e.z * s * rate); float l = len(d); if (l > vm) d = mul(d, vm / l);
  j->des = d; j->acc = v3(0, 0, 0); j->mxi = T * h; M K = { add(a->I.a, b->I.a), add(a->I.b, b->I.b), add(a->I.c, b->I.c) }; j->K = inv3(&K);
}
static void solveJ(J *j) {
  V dv = add(sub(velAt(j->b, j->rb), velAt(j->a, j->ra)), j->bias), P = mv(&j->K, dv); imp(j->b, j->rb, P, -1); imp(j->a, j->ra, P, 1);
}
static void solveA(AJ *j) {
  V e = sub(j->des, sub(j->b->w, j->a->w)), P = mv(&j->K, e), n = add(j->acc, P); float l = len(n); if (l > j->mxi) n = mul(n, j->mxi / l); P = sub(n, j->acc); j->acc = n;
  j->b->w = add(j->b->w, mv(&j->b->I, P)); j->a->w = sub(j->a->w, mv(&j->a->I, P));
}
static B worldB;
static void contact(B *a, B *b, V p, V n, float pen, float mu, float rest, float h, int o1, int i1, int i2) { // n: a -> b
  if (nc >= 160) return; C *c = &ct[nc++]; c->a = a; c->b = b; c->p = p; c->ra = sub(p, a->p); c->rb = sub(p, b->p); c->n = n; c->mu = mu; c->jn = c->jt = 0; c->o1 = o1; c->i1 = i1; c->i2 = i2; c->sv = v3(0, 0, 0);
  V rn = cross(c->ra, n), rm = cross(c->rb, n); c->kn = 1 / (a->im + b->im + dot(rn, mv(&a->I, rn)) + dot(rm, mv(&b->I, rm)));
  V dv = sub(velAt(b, c->rb), velAt(a, c->ra)); float vn = dot(dv, n); c->vn0 = vn; c->bias = mn(4.f, 0.18f / h * mx(0, pen - 0.01f)); if (vn < -1.2f) c->bias = mx(c->bias, -vn * rest);
}
static void solveC(C *c) {
  V dv = sub(velAt(c->b, c->rb), velAt(c->a, c->ra)); float vn = dot(dv, c->n), l = c->kn * (c->bias - vn), old = c->jn; c->jn = mx(0, old + l); l = c->jn - old; V P = mul(c->n, l); imp(c->b, c->rb, P, 1); imp(c->a, c->ra, P, -1);
  if (c->mu <= 0) return; dv = add(sub(velAt(c->b, c->rb), velAt(c->a, c->ra)), c->sv); V t = mad(dv, c->n, -dot(dv, c->n)); float s = len(t); if (s < 1e-4f) return; t = mul(t, 1 / s);
  V rn = cross(c->ra, t), rm = cross(c->rb, t); float kt = 1 / (c->a->im + c->b->im + dot(rn, mv(&c->a->I, rn)) + dot(rm, mv(&c->b->I, rm))), jt = mn(s * kt, mx(0, c->mu * c->jn - c->jt)); c->jt += jt; P = mul(t, -jt); imp(c->b, c->rb, P, 1); imp(c->a, c->ra, P, -1);
}
static float segseg(V p1, V q1, V p2, V q2, V *c1, V *c2) {
  V d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2); float a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), s, t;
  if (a < 1e-6f && e < 1e-6f) { s = t = 0; } else if (a < 1e-6f) { s = 0; t = cl(f / e, 0, 1); }
  else { float c = dot(d1, r); if (e < 1e-6f) { t = 0; s = cl(-c / a, 0, 1); } else { float b = dot(d1, d2), dn = a * e - b * b; s = dn > 1e-6f ? cl((b * f - c * e) / dn, 0, 1) : 0.5f; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a, 0, 1); } else if (t > 1) { t = 1; s = cl((b - c) / a, 0, 1); } } }
  *c1 = mad(p1, d1, s); *c2 = mad(p2, d2, t); V d = sub(*c2, *c1); return dot(d, d);
}

// 14초가 지나면 과열: 두 배로 아픔
static void damage(int who, int part, float d, V p, int by, float js_) { // who가 맞음
  R *o = &W0->r[who], *e = &W0->r[1 - who]; B *b = &o->b[part]; if (W0->over || o->b[0].hp <= 0 || d <= 0) return;
  if (b->on != 1) return; if (W0->t > 14) d *= 2; if (e->down > 1.0f) d *= 0.6f; b->hp -= d; if (part) o->b[0].hp -= d * (part == 1 ? 0.5f : 0.3f); else if (o->b[1].on == 1 && d > 4) { // 몸통을 세게 맞으면 머리 나사도 풀림
    o->b[1].hp -= d * 0.17f; if (o->b[1].hp <= 0) { o->b[1].hp = 0.01f; damage(who, 1, 0.02f, o->b[1].p, by, 0); } } e->dealt += d; o->taken += d; o->hitB[part] += d; e->lastHit = W0->t; W0->quiet = 0;
  if (part && b->hp <= 0) {
    if (part == 1) { b->on = 2; o->blind = 1; b->v = add(b->v, v3((rf() - 0.5f) * 3, 5 + rf() * 2, (rf() - 0.5f) * 3)); b->w = v3(rf() * 20 - 10, rf() * 20 - 10, rf() * 20 - 10); event(EV_HEADOFF, who, part, d, p, by); }
    else { int a = (part - 2) / 2; B *u = &o->b[2 + 2 * a], *f = u + 1; o->a[a].stuck = 0;
      if (part & 1) { f->on = 2; u->on = 2; } else { f->on = u->on = 2; }
      u->v.y += 3; f->v.y += 4; f->w = add(f->w, v3(rf() * 12 - 6, rf() * 12 - 6, rf() * 12 - 6)); event(EV_ARMOFF, who, a, d, p, by); o->a[a].on = 2; }
  }
}

static int flip; // 계산 순서 때문에 한쪽이 유리하지 않게, 매번 누구부터 풀지 바꿈
static void substep(float h) {
  nj = na_ = nc = 0; flip ^= 1;
  for (int kk = 0; kk < 2; kk++) { int k = kk ^ flip;
    R *o = &W0->r[k]; B *t = &o->b[0]; float pw = o->power, alive = t->hp > 0 && !W0->over ? 1 : 0; if (W0->over && W0->win == k) alive = 1;
    for (int i = 0; i < NB; i++) { B *b = &o->b[i]; if (!b->on) continue; b->v.y -= GRAV * h; b->w = mul(b->w, 1 - 0.4f * h); }
    // 다리: 바닥을 향한 스프링과 마찰로 버티고 움직임
    M *Rt = &t->R; V dn = v3(-Rt->a.y, -Rt->b.y, -Rt->c.y); float upy = -dn.y; o->grounded = 0;
    V f = v3(Rt->a.z, Rt->b.z, Rt->c.z); float fl = sq(f.x * f.x + f.z * f.z) + 1e-4f, fx = f.x / fl, fz = f.z / fl; float cx = o->cmd[1] * o->side, cz = o->cmd[0] * o->vmax * (o->cmd[0] < 0 ? 0.7f : 1), wy = o->cmd[2] * o->turn;
    float slow = 0.75f + 0.25f * pw; cx *= pw; cz *= pw; wy *= slow; V des = v3(cx * fz + cz * fx, 0, -cx * fx + cz * fz);
    for (int i = 0; i < o->ns; i++) {
      V m = mv(Rt, o->sup[i]); o->supc[i] = 0; V top = add(t->p, m); if (dn.y > -0.42f || !alive) { o->supw[i] = mad(top, dn, o->r0); continue; }
      V n; float T = top.y / -dn.y; V g = mad(top, dn, T); float gh = groundH(g.x, g.z, &n); if (gh < -9) { o->supw[i] = mad(top, dn, o->r0); continue; } if (gh > 0) { T = (top.y - gh) / -dn.y; g = mad(top, dn, T); }
      float c = o->r0 - T; o->supw[i] = c > 0 && T > 0 ? g : mad(top, dn, o->r0); if (c <= 0 || T <= 0) continue; c = mn(c, 0.3f);
      V ra = sub(g, t->p), vc = velAt(t, ra); float N = o->ks * c - dot(vc, n) * o->mass * 14 / o->ns; if (o->legs == L_POGO) { float ph = o->hopT; if (ph < 0.12f) N += o->mass * 26; }
      N = cl(N, 0, o->mass * 70); o->grounded++; o->supc[i] = c; imp(t, ra, mul(n, N * h), 1);
      V want = v3(des.x + wy * ra.z, 0, des.z - wy * ra.x); V e = sub(want, vc); e = mad(e, n, -dot(e, n)); V F = mul(e, o->mass * 9.0f / o->ns); float fm = mn(o->mu * N, o->engine * pw * (o->mass / 8.5f + 0.4f) * 0.75f / o->ns * 3.0f), l = len(F); if (l > fm) F = mul(F, fm / l);
      imp(t, v3(ra.x, ra.y * 0.55f, ra.z), mul(F, h), 1);
    }
    o->hopT += h; if (o->hopT > 0.62f) o->hopT = 0;
    // 균형 도움과 일어나기
    V tl = v3(Rt->b.z * 0 - 0, 0, 0); { V up = v3(-dn.x, -dn.y, -dn.z); tl = cross(up, v3(0, 1, 0)); if (upy < -0.95f) tl = v3(Rt->a.x, Rt->b.x, Rt->c.x); }
    float gy = o->grounded ? o->gyro * 22 : o->gyro * 9, lim = o->mass * GRAV * 0.5f; if (o->down > 0.7f) { gy = 10 + 60 * (o->down - 0.7f); lim = o->mass * GRAV * (0.55f + 0.45f * o->down); }
    if (alive && gy > 0) { V tq = mad(mul(tl, gy * o->mass * 0.35f), v3(t->w.x, 0, t->w.z), -0.05f * gy * o->mass * 0.35f); float l = len(tq); if (l > lim) tq = mul(tq, lim / l); t->w = mad(t->w, mv(&t->I, tq), h); if (o->down > 1.0f && t->p.y < o->r0 * 0.8f) t->v.y += GRAV * h * 0.5f; }
    // 관절
    B *hd = &o->b[1]; if (hd->on == 1) { pointJ(t, hd, mv(Rt, o->headM), v3(0, 0, 0), h, 0.25f); motorJ(t, hd, t->q, 14, 10, 6, h); }
    for (int i = 0; i < o->na; i++) {
      Arm *A = &o->a[i]; B *u = &o->b[2 + 2 * i], *f_ = u + 1; if (!A->on) continue; float am = (alive ? 1 : 0.03f) * pw * A->str;
      if (u->on == 1) { pointJ(t, u, mv(Rt, A->mount), mv(&u->R, v3(0, 0, -A->l1 / 2)), h, 0.25f); motorJ(t, u, qmul(t->q, A->tU), 16, 15, A->T * am, h); }
      if (u->on == f_->on) { pointJ(u, f_, mv(&u->R, v3(0, 0, A->l1 / 2)), mv(&f_->R, v3(0, 0, -A->l2 / 2)), h, 0.25f); if (u->on == 1) motorJ(u, f_, qmul(u->q, A->tF), 18, 18, A->T * 0.62f * am, h); }
      if (A->stuck) { B *tb = &W0->r[1 - k].b[A->sb_i]; A->st -= h; if (A->st <= 0 || f_->on != 1 || !tb->on) { A->stuck = 0; A->cool = 1.1f; } else pointJ(f_, tb, mv(&f_->R, A->sa), mv(&tb->R, A->sb), h, 0.12f); } else if (A->cool > 0) A->cool -= h;
    }
    // 바닥
    for (int i = 0; i < NB; i++) { B *b = &o->b[i]; if (!b->on) continue; if (b->p.y - b->rad > 0.6f) continue;
      for (int c = 0; c < b->nc; c++) for (int s = 0; s < 2; s++) {
        V p = s ? b->cb[c] : b->ca[c]; if (s && c == b->nc - 1 && b->c[c].a.z == b->c[c].b.z && b->c[c].a.y == b->c[c].b.y && b->c[c].a.x == b->c[c].b.x) continue; V n = v3(0, 1, 0); float g = groundH(p.x, p.z, &n); if (g < -9) { if (p.y > -0.6f) { // 쟁반 옆면
              float r = sq(p.x * p.x + p.z * p.z); if (r - b->c[c].r < RING && p.y - b->c[c].r < 0.05f && p.y > -0.25f) { V q = v3(p.x / r, 0, p.z / r); contact(&worldB, b, v3(q.x * RING, p.y, q.z * RING), q, RING - (r - b->c[c].r), 0.3f, 0, h, -1, i, 0); } continue; } g = -1.5f; }
        float pen = g + b->c[c].r - p.y; if (pen > 0) contact(&worldB, b, mad(p, n, -b->c[c].r), n, pen, i == 0 && alive ? 0.35f : 0.5f, 0.25f, h, -1, i, 0);
      } }
  }
  // 로봇끼리
  R *a = &W0->r[0], *b = &W0->r[1];
  for (int i = 0; i < NB; i++) { B *x = &a->b[i]; if (!x->on) continue; for (int j = 0; j < NB; j++) { B *y = &b->b[j]; if (!y->on || (x->on == 2 && y->on == 2)) continue;
    V d = sub(y->p, x->p); float rr = x->rad + y->rad; if (dot(d, d) > rr * rr) continue;
    for (int c = 0; c < x->nc; c++) for (int e = 0; e < y->nc; e++) { V p, q; float rs = x->c[c].r + y->c[e].r, d2 = segseg(x->ca[c], x->cb[c], y->ca[e], y->cb[e], &p, &q); if (d2 >= rs * rs) continue; float l = sq(d2); V n = l > 1e-4f ? mul(sub(q, p), 1 / l) : norm(d);
      if (a->a[(i - 2) / 2 & 3].stuck && i > 1 && (i & 1) && a->a[(i - 2) / 2].sb_i == j) continue; if (b->a[(j - 2) / 2 & 3].stuck && j > 1 && (j & 1) && b->a[(j - 2) / 2].sb_i == i) continue;
      int n0 = nc; contact(x, y, mad(p, n, x->c[c].r - (rs - l) * 0.5f), n, rs - l, 0.4f, 0.3f, h, 0, i * 4 + c, j * 4 + e); if (nc == n0) continue; C *k = &ct[n0];
      // 선풍기 날은 겉면이 돌고 있음
      for (int s = 0; s < 2; s++) { int bi = s ? j : i, cc = s ? e : c; R *o = s ? b : a; if (bi > 1 && (bi & 1) && cc == 1 && o->b[bi].on == 1 && o->a[(bi - 2) / 2].weapon == W_FAN && o->b[0].hp > 0) { V ax = v3(o->b[bi].R.a.x, o->b[bi].R.b.x, o->b[bi].R.c.x); k->sv = mul(cross(ax, k->n), 9.0f); k->mu = 0.75f; } }
    } } }
  for (int it = 0; it < 3; it++) { for (int i = 0; i < na_; i++) solveA(&as_[i]); for (int i = 0; i < nj; i++) solveJ(&js[i]); for (int i = 0; i < nc; i++) solveC(&ct[i]); }
  // 충격 -> 손상
  for (int i = 0; i < nc; i++) { C *c = &ct[i]; if (c->jn <= 0) continue;
    if (c->o1 < 0) { B *y = c->b; if (c->i1 == 0 && c->vn0 < -4.5f) { int who = y == &W0->r[0].b[0] ? 0 : 1; float d = (-c->vn0 - 4.5f) * 1.6f; if (y->on == 1 && !W0->over) { y->hp -= d; W0->r[who].taken += d; } } continue; }
    int bi[2] = { c->i1 >> 2, c->i2 >> 2 }, cc[2] = { c->i1 & 3, c->i2 & 3 }; float v = mx(0, -c->vn0 - 0.8f), J_ = mn(c->jn, c->kn * 26);
    float dm[2] = { 0, 0 }; int wp[2] = { -1, -1 }, clash = bi[0] > 1 && bi[1] > 1;
    for (int s = 0; s < 2; s++) { // s가 때리고 1-s가 맞음
      R *o = &W0->r[s]; B *x = &o->b[bi[s]], *y = &W0->r[1 - s].b[bi[1 - s]]; if (x->on != 1 || y->on != 1 || o->b[0].hp <= 0) continue; float dmg = 0, k = x->sharp; int wpn = -1; Arm *A = 0;
      if (bi[s] > 1) { A = &o->a[(bi[s] - 2) / 2]; if (bi[s] & 1) { wpn = A->weapon; if (cc[s] == 0) { k = 0.35f; wpn = -1; } } }
      if (wpn == W_FORK) { V dir = v3(x->R.a.z, x->R.b.z, x->R.c.z); V vt = velAt(x, s ? c->rb : c->ra); float l = len(vt); if (l > 0.5f) k *= 0.6f + 1.5f * mx(0, dot(dir, vt) / l); }
      if (wpn == W_HAMMER) { V vt = velAt(x, s ? c->rb : c->ra); if (vt.y < -2) k *= 1.25f; }
      if (v > 0) { float J2 = c->kn * v; dmg = k * 4.5f * mx(0, J2 - 0.45f); int slot = bi[1 - s]; float *lt = &W0->r[1 - s].hitT[slot]; if (W0->t - *lt < 0.12f) dmg *= 0.25f; else if (dmg > 1) *lt = W0->t; }
      if (wpn == W_FAN) dmg += 32.0f * h * A->size;
      if (wpn == W_PLUNGER && !A->stuck && A->cool <= 0 && !W0->over && (bi[1 - s] != 0 || v > 0)) { A->stuck = 1; A->st = 1.3f; A->sb_i = bi[1 - s]; V q = c->p; A->sa = mtv(&x->R, sub(q, x->p)); A->sb = mtv(&y->R, sub(q, y->p)); event(EV_STICK, s, bi[1 - s], v, q, (bi[s] - 2) / 2); }
      if (dmg <= 0) continue; if (wpn >= 0) dmg *= TU[wpn]; dm[s] = clash ? dmg * 0.55f : dmg; wp[s] = wpn; }
    for (int q = 0; q < 2; q++) { int s = q ^ flip; if (dm[s] <= 0) continue; damage(1 - s, bi[1 - s], dm[s], c->p, bi[s], J_); if (dm[s] > 2.2f) event(clash ? EV_CLASH : EV_HIT, 1 - s, bi[1 - s], dm[s], c->p, wp[s]); }
    }
  for (int k = 0; k < 2; k++) for (int i = 0; i < NB; i++) { B *q = &W0->r[k].b[i]; if (!q->on) continue; float l = len(q->v); if (l > 18) q->v = mul(q->v, 18 / l); l = len(q->w); if (l > 30) q->w = mul(q->w, 30 / l);
    q->p = mad(q->p, q->v, h); Q o = q->q; float hx = 0.5f * h; Q d = { q->w.x * hx, q->w.y * hx, q->w.z * hx, 0 }; Q n = qmul(d, o); o.x += n.x; o.y += n.y; o.z += n.z; o.w += n.w; float s = 1 / sq(o.x * o.x + o.y * o.y + o.z * o.z + o.w * o.w); o.x *= s; o.y *= s; o.z *= s; o.w *= s; q->q = o; refresh(q); }
}

static void finish(int win, int how) { if (W0->over) return; W0->over = 1; W0->win = win; W0->how = how; event(how == 2 ? EV_OUT : how == 3 ? EV_TIME : EV_KO, 1 - win, 0, how, W0->r[1 - win].b[0].p, 0); }
E(frame) int frame(void) { // 1/60초
  W *w = W0; w->nev = 0; if (w->frame % 4 == 0) { if (!w->over) { think(0); think(1); } else { R *l = &w->r[1 - w->win], *v = &w->r[w->win]; l->cmd[0] = l->cmd[1] = l->cmd[2] = 0; v->cmd[0] = v->cmd[1] = 0; v->cmd[2] = 0.75f; // 이긴 쪽은 제자리에서 돌며 팔을 흔듦
      for (int i = 0; i < v->na; i++) { Arm *A = &v->a[i]; A->tU = qmul(qaxis(v3(0, 1, 0), A->az * A->mir), qaxis(v3(1, 0, 0), -1.1f - 0.4f * sn(w->t * 9 + i * 2))); A->tF = qaxis(v3(-1, 0, 0), 0.5f + 0.5f * sn(w->t * 9 + i)); A->str = 0.8f; } } }
  for (int s = 0; s < 4; s++) substep(1.f / 240);
  w->t += 1.f / 60; w->frame++; w->quiet += 1.f / 60;
  for (int k = 0; k < 2; k++) { R *o = &w->r[k]; B *t = &o->b[0]; float up = t->R.b.y;
    for (int i = 0; i < o->na; i++) { Arm *A = &o->a[i]; B *f = &o->b[3 + 2 * i]; if (!f->on) continue; V tip = add(f->p, mv(&f->R, A->tipL)); A->tipV = mul(sub(tip, A->prevTip), 60); A->prevTip = tip; A->spin += 1; }
    if (w->over) continue; if (up < 0.55f || (!o->grounded && t->p.y < o->r0 * 0.75f)) { float old = o->down; o->down += 1.f / 60; if (old <= 0.35f && o->down > 0.35f) { o->downs++; event(EV_DOWN, k, 0, 0, t->p, 0); } for (int n = 1; n < 5; n++) if (old < n && o->down >= n) event(EV_COUNT, k, n, 0, t->p, 0); } else if (up > 0.7f) { if (o->down > 0.35f) event(EV_UP, k, 0, o->down, t->p, 0); o->down = 0; } }
  if (!w->over) { R *a = &w->r[0], *b = &w->r[1]; int oa = a->b[0].p.y < -0.7f, ob = b->b[0].p.y < -0.7f; float ha = a->b[0].hp, hb = b->b[0].hp;
    if (oa || ob) { if (oa && ob) finish(ha / a->hpmax >= hb / b->hpmax ? 0 : 1, 2); else finish(oa ? 1 : 0, 2); }
    else if (ha <= 0 || hb <= 0) { if (ha <= 0 && hb <= 0) finish(ha >= hb ? 0 : 1, 1); else finish(ha <= 0 ? 1 : 0, 1); }
    else if (a->down > 5 || b->down > 5) finish(a->down > b->down ? 1 : 0, 4);
    else if (w->t >= TMAX) { float x = ha / a->hpmax, y = hb / b->hpmax; finish(x == y ? (int)(rnd() & 1) : x > y ? 0 : 1, 3); }
    V d = sub(b->b[0].p, a->b[0].p); float D = len(d); w->approach += D; }
  return w->over;
}

static float genBuf[2][G_LEN], out[256];
static float conds[4]; // 힘 a, 힘 b, 헐거운 팔 a, b
E(gen) float *gen(int i) { return genBuf[i]; }
E(outp) float *outp(void) { return out; }
E(genLen) int genLen(int k) { static const int t[] = { G_LEN, G_BODY, G_ONE, G_ARM, ND, HD, OD, NI, HI, OI }; return t[k]; }
E(begin) void begin(u32 seed) { // 같은 씨앗 = 같은 컨디션, 같은 시작 자리, 같은 경기
  W *w = W0; w->rng = seed * 2654435761u ^ 0x9e3779b9u; if (!w->rng) w->rng = 1; for (int i = 0; i < 6; i++) rnd(); w->t = 0; w->frame = 0; w->over = 0; w->win = -1; w->how = 0; flip = seed & 1; w->quiet = 0; w->nev = 0; w->approach = 0;
  worldB.im = 0; worldB.on = 1; worldB.p = v3(0, 0, 0); float th0 = rf() * 0.5f - 0.25f, gap = 2.2f + rf() * 0.5f;
  for (int k = 0; k < 2; k++) { decode(&w->r[k], genBuf[k]); float pw = 0.88f + 0.24f * (rf() + rf()) * 0.5f; int loose = rf() < 0.22f ? (int)(rf() * w->r[k].na) : -1; if (loose >= w->r[k].na) loose = -1; conds[k] = pw; conds[2 + k] = loose; float sg = k ? 1 : -1;
    place(&w->r[k], v3(sg * gap * cs(th0), 0, sg * gap * sn(th0)), (k ? -PI / 2 : PI / 2) - th0 + (rf() - 0.5f) * 0.7f, pw, loose); }
  worldB.I.a = worldB.I.b = worldB.I.c = v3(0, 0, 0);
}
E(cond) float *cond(void) { return conds; }
E(setCond) void setCond(int k, float pw, int loose) { W0->r[k].power = pw; (void)loose; }
E(fight) int fight(u32 seed) { // 끝까지. out: 이긴 쪽, 방법, 시간, 남은 체력 둘, 준 손상 둘, 넘어진 수 둘, 평균 거리
  begin(seed); while (!frame()) {} W *w = W0; out[0] = w->win; out[1] = w->how; out[2] = w->t;
  for (int k = 0; k < 2; k++) { R *o = &w->r[k]; out[3 + k] = mx(0, o->b[0].hp / o->hpmax); out[5 + k] = o->dealt; out[7 + k] = o->downs; int lost = 0; for (int i = 0; i < o->na; i++) lost += o->b[2 + 2 * i].on == 2; out[10 + k] = lost; out[12 + k] = o->blind; }
  out[9] = w->approach / w->frame; return w->win;
}
E(events) float *events(void) { return W0->ev; }
E(nevents) int nevents(void) { return W0->nev; }
E(brain) float *brain(int who, int arm) { return arm < 0 ? lastD[who] : lastA[who][arm]; }
static float snap[2 * (NB * 9 + MAXS * 4 + 16) + 8];
E(snapshot) float *snapshot(void) {
  float *s = snap; for (int k = 0; k < 2; k++) { R *o = &W0->r[k];
    for (int i = 0; i < NB; i++) { B *b = &o->b[i]; *s++ = b->p.x; *s++ = b->p.y; *s++ = b->p.z; *s++ = b->q.x; *s++ = b->q.y; *s++ = b->q.z; *s++ = b->q.w; *s++ = b->on; *s++ = b->hpm > 0 ? b->hp / b->hpm : 0; }
    for (int i = 0; i < MAXS; i++) { *s++ = o->supw[i].x; *s++ = o->supw[i].y; *s++ = o->supw[i].z; *s++ = i < o->ns ? 1 + o->supc[i] : 0; }
    *s++ = o->down; *s++ = o->grounded; *s++ = o->blind; *s++ = o->dealt; *s++ = o->taken; *s++ = o->cmd[0]; *s++ = o->cmd[1]; *s++ = o->cmd[2]; *s++ = o->hopT; for (int i = 0; i < 4; i++) *s++ = o->a[i].stuck; *s++ = o->loose; *s++ = o->power; *s++ = 0; }
  *s++ = W0->t; *s++ = W0->over; *s++ = W0->win; *s++ = W0->how; return snap;
}
static R dsc;
E(describe) float *describe(int k) { // 화면에 그릴 치수와 공개 능력치
  decode(&dsc, genBuf[k]); R *o = &dsc; float *s = out; int ax = (int)cl(o->g[1], 0, 2); float reach = 0, hit = 0, hpA = 0;
  *s++ = o->legs; *s++ = ax; *s++ = o->b[0].c[0].r; *s++ = len(sub(o->b[0].c[0].a, o->b[0].c[0].b)) / 2; *s++ = (o->b[0].c[0].a.y + o->b[0].c[0].b.y) / 2; *s++ = o->b[1].c[0].r; *s++ = o->legH; *s++ = o->sw; *s++ = o->sl; *s++ = o->ns; *s++ = o->na; *s++ = o->mass; *s++ = o->hpmax; *s++ = o->vmax; *s++ = o->r0; float *mk = s; s += 5; // 20까지
  for (int i = 0; i < 4; i++) { Arm *A = &o->a[i]; B *f = &o->b[3 + 2 * i]; *s++ = A->on; *s++ = A->weapon; *s++ = A->size; *s++ = A->l1; *s++ = A->l2; *s++ = o->b[2 + 2 * i].c[0].r; *s++ = A->mount.x; *s++ = A->mount.y; *s++ = A->mount.z; *s++ = f->c[1].r; *s++ = f->c[1].a.z; *s++ = f->m; *s++ = A->mir; *s++ = A->gene; if (A->on) { reach = mx(reach, A->l1 + A->l2 + f->c[1].r + sq(A->mount.x * A->mount.x + A->mount.z * A->mount.z)); hit += f->m * f->sharp; hpA += f->hpm; } }
  mk[0] = reach; mk[1] = hit; mk[2] = hpA; mk[3] = o->headM.y; mk[4] = o->headM.z; return out;
}
E(supports) float *supports(void) { for (int i = 0; i < MAXS; i++) { out[i * 2] = dsc.sup[i].x; out[i * 2 + 1] = dsc.sup[i].z; } return out; }
