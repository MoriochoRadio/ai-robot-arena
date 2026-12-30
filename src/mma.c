// 인간형 격투 물리. 뼈대 열세 조각, 관절 모터, 접촉, 붙잡기, 체력과 숨(스태미나).
// 훈련(native/ppo.c)과 브라우저(WebAssembly)가 같은 코드를 씁니다. 빌드: tools/build-mma.sh
typedef unsigned int u32;
#define PI 3.14159265f
static inline float sq(float x) { return __builtin_sqrtf(x); }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float mx(float a, float b) { return a > b ? a : b; }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float sn(float x) { float k = __builtin_floorf(x / (2 * PI) + 0.5f); x -= k * 2 * PI; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; float y = x * x; return x * (1 + y * (-1.f / 6 + y * (1.f / 120 + y * (-1.f / 5040 + y / 362880)))); }
static inline float cs(float x) { return sn(x + PI / 2); }
static inline float th(float x) { x = cl(x, -4.5f, 4.5f); float y = x * x; return cl(x * (135135 + y * (17325 + y * (378 + y))) / (135135 + y * (62370 + y * (3150 + y * 28))), -1, 1); }
typedef struct { float x, y, z; } V; typedef struct { float x, y, z, w; } Q; typedef struct { V a, b, c; } M;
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
static inline Q qrot(float x, float y, float z, float t) { float s = sn(t * 0.5f); Q r = { x * s, y * s, z * s, cs(t * 0.5f) }; return r; }
static inline M qmat(Q q) { float x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2; M m = { { 1 - yy - zz, xy - wz, xz + wy }, { xy + wz, 1 - xx - zz, yz - wx }, { xz - wy, yz + wx, 1 - xx - yy } }; return m; }
static inline V mv(const M *m, V v) { return v3(dot(m->a, v), dot(m->b, v), dot(m->c, v)); }
static inline V mtv(const M *m, V v) { return v3(m->a.x * v.x + m->b.x * v.y + m->c.x * v.z, m->a.y * v.x + m->b.y * v.y + m->c.y * v.z, m->a.z * v.x + m->b.z * v.y + m->c.z * v.z); }
static M inv3(const M *m) { V a = m->a, b = m->b, c = m->c, r0 = cross(b, c), r1 = cross(c, a), r2 = cross(a, b); float d = 1 / dot(a, r0); M r = { { r0.x * d, r1.x * d, r2.x * d }, { r0.y * d, r1.y * d, r2.y * d }, { r0.z * d, r1.z * d, r2.z * d } }; return r; }

// 몸 조각. 앞은 +z, 왼쪽은 +x
enum { PEL, CHE, HEA, UAL, FAL, UAR, FAR, THL, SHL, FTL, THR, SHR, FTR, NB };
#define NJ 12
static const int PAR[NB] = { -1, PEL, CHE, CHE, UAL, CHE, UAR, PEL, THL, SHL, PEL, THR, SHR };
#define NACT 23   // 허리 3, 팔 (어깨 3 + 팔꿈치 1) x2, 다리 (엉덩이 3 + 무릎 1 + 발목 1) x2, 쥐기 2
#define NSTY 5    // 도장 배합
#define NBODY 5   // 몸 유전자: 키, 팔, 다리, 덩치, 힘과 지구력 사이
#define NOBS 116
#define CAGE 3.7f
#define GRAV 9.81f
#define ROUND 40.f

typedef struct { V p, v, w, iI; Q q; float m, im, r[2], rad; M R, I; V a[2], b[2], ca[2], cb[2]; int nc; } B;
typedef struct { B b[NB]; V an[NB], cn[NB]; Q tgt[NB]; float T[NB], spd[NB]; float body[NBODY], sty[NSTY], act[NACT], prev[NACT];
  float hp, sta, stun, leg[2], down, reach, h, mass, assist, lastHit; int footc[2]; int grab[2]; int gb[2]; V ga[2], gbp[2]; float gt[2], gcool[2], cd[NB]; float work, used;
  // 이번 판단 구간에 일어난 일 (보상과 통계)
  float dealt[4], hits[4], took, kd, td, up, guard; float top, ctrl, sCtrl; float sDealt[4], sHits[4], sTry[4], sKd, sTd, sGrab, sWork, sGround, sBlk, sSlip; float hab[NACT]; int limp; } F;
typedef struct { V n, ra, rb, sv; B *a, *b; float kn, bias, jn, jt, mu, vn; short fa, ia, ca, ib, cb; V p; } C;
typedef struct { V ra, rb, bias; M K; B *a, *b; float mxi; V acc; } PJ; typedef struct { V des, acc; M K; B *a, *b; float mxi; } AJ;
typedef struct { F f[2]; float t; int frame, over, win, how, flip, nev; u32 rng; float ev[48 * 8]; C ct[96]; int nc; PJ pj[2 * NB + 6]; int np; AJ aj[2 * NB]; int na; B gnd; } W;

static u32 rnd(W *w) { u32 x = w->rng; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return w->rng = x; }
static float rf(W *w) { return (rnd(w) >> 8) * (1.f / 16777216.f); }
enum { EV_HIT = 1, EV_BLOCK, EV_KD, EV_TD, EV_UP, EV_GRAB, EV_KO, EV_BELL, EV_COUNT, EV_PIN };
static void event(W *w, int type, int who, int part, float s, V p, int x) { if (w->nev >= 48) return; float *e = w->ev + 8 * w->nev++; e[0] = type; e[1] = who; e[2] = part; e[3] = s; e[4] = p.x; e[5] = p.y; e[6] = p.z; e[7] = x; }

static void refresh(B *b) { b->R = qmat(b->q); M *r = &b->R; V d = b->iI; V x = v3(r->a.x * d.x, r->a.y * d.y, r->a.z * d.z), y = v3(r->b.x * d.x, r->b.y * d.y, r->b.z * d.z), z = v3(r->c.x * d.x, r->c.y * d.y, r->c.z * d.z);
  b->I.a = v3(dot(x, r->a), dot(x, r->b), dot(x, r->c)); b->I.b = v3(b->I.a.y, dot(y, r->b), dot(y, r->c)); b->I.c = v3(b->I.a.z, b->I.b.z, dot(z, r->c)); for (int i = 0; i < b->nc; i++) { b->ca[i] = add(b->p, mv(r, b->a[i])); b->cb[i] = add(b->p, mv(r, b->b[i])); } }
static void shape(B *b, float m, float r, V a, V c, float ix, float iy, float iz) { b->m = m; b->im = 1 / m; b->nc = 1; b->a[0] = a; b->b[0] = c; b->r[0] = r; b->iI = v3(1 / ix, 1 / iy, 1 / iz); b->rad = mx(len(a), len(c)) + r; }

static float g01(float g, float a, float b) { return a + (b - a) * cl(g, 0, 1); }
static void bodyOf(F *f) { // 몸 유전자 -> 뼈대. 단위는 m, kg
  float *g = f->body, h = g01(g[0], 0.92f, 1.08f), al = g01(g[1], 0.92f, 1.1f) * h, ll = g01(g[2], 0.93f, 1.07f) * h, bu = g01(g[3], 0.82f, 1.22f), st = g01(g[4], 0.88f, 1.12f); // st 크면 힘이 세고 빨리 지침
  float m = 72 * h * h * bu, k = sq(bu), sh = 0.185f * h * (0.6f + 0.4f * bu); B *b = f->b; f->h = h; f->mass = m;
  float lt = 0.43f * ll, ls = 0.42f * ll, lu = 0.29f * al, lf = 0.27f * al, hw = 0.095f * h;
#define CY(mm, r, l) (mm) * ((l) * (l) / 12 + (r) * (r) / 4)
  shape(&b[PEL], 0.17f * m, 0.105f * k * h, v3(0.07f * h, 0, 0), v3(-0.07f * h, 0, 0), 0.17f * m * 0.012f, 0.17f * m * 0.014f, 0.17f * m * 0.014f);
  shape(&b[CHE], 0.30f * m, 0.125f * k * h, v3(0.085f * h, 0.03f, 0), v3(-0.085f * h, 0.03f, 0), 0.30f * m * 0.024f, 0.30f * m * 0.018f, 0.30f * m * 0.026f);
  shape(&b[HEA], 0.075f * m, 0.115f * h, v3(0, 0, 0), v3(0, 0, 0), 0.075f * m * 0.009f, 0.075f * m * 0.009f, 0.075f * m * 0.009f);
  for (int s = 0; s < 2; s++) { int o = s * 2, q = s * 3; // 팔다리는 -y 방향으로 뻗음
    shape(&b[UAL + o], 0.032f * m, 0.047f * k, v3(0, lu / 2, 0), v3(0, -lu / 2, 0), CY(0.032f * m, 0.06f, lu), 0.032f * m * 0.004f, CY(0.032f * m, 0.06f, lu));
    B *a = &b[FAL + o]; shape(a, 0.030f * m, 0.041f * k, v3(0, lf / 2, 0), v3(0, -lf / 2 + 0.03f, 0), CY(0.030f * m, 0.06f, lf), 0.030f * m * 0.004f, CY(0.030f * m, 0.06f, lf)); a->nc = 2; a->a[1] = a->b[1] = v3(0, -lf / 2 - 0.02f, 0); a->r[1] = 0.062f; a->rad = lf / 2 + 0.09f;
    shape(&b[THL + q], 0.105f * m, 0.072f * k, v3(0, lt / 2, 0), v3(0, -lt / 2, 0), CY(0.105f * m, 0.08f, lt), 0.105f * m * 0.005f, CY(0.105f * m, 0.08f, lt));
    shape(&b[SHL + q], 0.047f * m, 0.050f * k, v3(0, ls / 2, 0), v3(0, -ls / 2, 0), CY(0.047f * m, 0.07f, ls), 0.047f * m * 0.004f, CY(0.047f * m, 0.07f, ls));
    a = &b[FTL + q]; shape(a, 0.016f * m, 0.036f, v3(0.028f, 0, 0.15f * h), v3(0.02f, 0, -0.05f * h), 0.016f * m * 0.012f, 0.016f * m * 0.012f, 0.016f * m * 0.006f); a->nc = 2; a->a[1] = v3(-0.028f, 0, 0.15f * h); a->b[1] = v3(-0.02f, 0, -0.05f * h); a->r[1] = 0.036f;
    float x = s ? -1 : 1; f->an[UAL + o] = v3(x * sh, 0.13f * h, 0); f->cn[UAL + o] = v3(0, lu / 2, 0); f->an[FAL + o] = v3(0, -lu / 2, 0); f->cn[FAL + o] = v3(0, lf / 2, 0);
    f->an[THL + q] = v3(x * hw, -0.05f * h, 0); f->cn[THL + q] = v3(0, lt / 2, 0); f->an[SHL + q] = v3(0, -lt / 2, 0); f->cn[SHL + q] = v3(0, ls / 2, 0); f->an[FTL + q] = v3(0, -ls / 2, 0); f->cn[FTL + q] = v3(0, 0.035f, 0); }
  f->an[CHE] = v3(0, 0.11f * h, 0); f->cn[CHE] = v3(0, -0.17f * h, 0); f->an[HEA] = v3(0, 0.19f * h, 0.01f); f->cn[HEA] = v3(0, -0.12f * h, 0); f->reach = sh + lu + lf;
  float S = st * m / 72; static const float T0[NB] = { 0, 230, 26, 78, 58, 78, 58, 230, 190, 95, 230, 190, 95 }, S0[NB] = { 0, 9, 10, 15, 19, 15, 19, 12, 15, 14, 12, 15, 14 }; for (int i = 1; i < NB; i++) { f->T[i] = T0[i] * S; f->spd[i] = S0[i] / sq(h); } }

// 기본 자세(가드)와 행동이 바꿀 수 있는 폭. 신경망은 이 자세에서 얼마나 벗어날지를 냄
static const float A0[21] = { 0.10f, 0, -0.25f, /* 왼팔: 앞으로 들기, 벌리기, 비틀기, 팔꿈치 */ 0.95f, 0.10f, 0.25f, 1.9f, /* 오른팔 */ 0.75f, 0.12f, 0.25f, 2.1f, /* 왼다리: 들기, 벌리기, 비틀기, 무릎, 발목 */ 0.55f, 0.13f, 0.0f, 0.55f, 0.02f, /* 오른다리 */ -0.05f, 0.13f, 0.35f, 0.55f, 0.35f };
static const float AR_[21] = { 0.7f, 0.45f, 0.9f, 1.3f, 0.9f, 0.9f, 1.9f, 1.3f, 0.9f, 0.9f, 1.9f, 1.5f, 0.75f, 0.8f, 1.3f, 0.6f, 1.6f, 0.75f, 0.8f, 1.3f, 0.6f };
static void targets(F *f) { float a[21]; for (int i = 0; i < 21; i++) a[i] = A0[i] + AR_[i] * cl(f->act[i] + f->hab[i], -1.15f, 1.15f);
  f->tgt[CHE] = qmul(qrot(0, 1, 0, a[2]), qmul(qrot(1, 0, 0, a[0]), qrot(0, 0, 1, a[1]))); f->tgt[HEA] = qmul(qrot(0, 1, 0, -a[2] * 0.7f), qrot(1, 0, 0, -a[0] * 0.5f + 0.12f));
  for (int s = 0; s < 2; s++) { float x = s ? -1 : 1, *q = a + 3 + 4 * s, *l = a + 11 + 5 * s; int o = s * 2, k = s * 3;
    f->tgt[UAL + o] = qmul(qrot(1, 0, 0, -cl(q[0], -0.9f, 2.6f)), qmul(qrot(0, 0, 1, x * cl(q[1], -0.7f, 1.4f)), qrot(0, 1, 0, -x * q[2]))); f->tgt[FAL + o] = qrot(1, 0, 0, -cl(q[3], 0.05f, 2.5f));
    f->tgt[THL + k] = qmul(qrot(1, 0, 0, -cl(l[0], -0.7f, 2.0f)), qmul(qrot(0, 0, 1, x * cl(l[1], -0.25f, 1.1f)), qrot(0, 1, 0, x * l[2]))); f->tgt[SHL + k] = qrot(1, 0, 0, cl(l[3], 0.03f, 2.3f)); f->tgt[FTL + k] = qrot(1, 0, 0, -cl(l[4], -0.7f, 0.6f) * 1.f); } }

static void pose(F *f, V at, float yaw, float lean) { // 뿌리에서 바깥으로 목표 자세대로 놓음
  B *b = f->b; b[PEL].q = qmul(qrot(0, 1, 0, yaw), qrot(1, 0, 0, lean)); b[PEL].p = at; refresh(&b[PEL]); static const int ORD[12] = { CHE, HEA, UAL, FAL, UAR, FAR, THL, SHL, FTL, THR, SHR, FTR };
  for (int i = 0; i < 12; i++) { int c = ORD[i], p = PAR[c]; b[c].q = qmul(b[p].q, f->tgt[c]); refresh(&b[c]); b[c].p = sub(add(b[p].p, mv(&b[p].R, f->an[c])), mv(&b[c].R, f->cn[c])); refresh(&b[c]); }
  for (int i = 0; i < NB; i++) b[i].v = b[i].w = v3(0, 0, 0); }
static void lift(F *f) { float lo = 9; for (int i = 0; i < NB; i++) for (int c = 0; c < f->b[i].nc; c++) lo = mn(lo, mn(f->b[i].ca[c].y, f->b[i].cb[c].y) - f->b[i].r[c]); for (int i = 0; i < NB; i++) { f->b[i].p.y -= lo - 0.002f; refresh(&f->b[i]); } }

static void initF(F *f, const float *body, const float *sty) { for (u32 i = 0; i < sizeof(F); i++) ((char *)f)[i] = 0; for (int i = 0; i < NBODY; i++) f->body[i] = body[i]; for (int i = 0; i < NSTY; i++) f->sty[i] = sty[i]; bodyOf(f); f->hp = 100; f->sta = 1; f->assist = 1; f->lastHit = -9; targets(f); }
static void begin(W *w, u32 seed, float gap) { w->rng = seed * 2654435761u ^ 0x9e3779b9u; if (!w->rng) w->rng = 1; for (int i = 0; i < 5; i++) rnd(w); w->t = 0; w->frame = w->over = w->how = w->nev = 0; w->win = -1; w->flip = seed & 1; w->gnd.im = 0; w->gnd.p = w->gnd.v = w->gnd.w = v3(0, 0, 0); w->gnd.I.a = w->gnd.I.b = w->gnd.I.c = v3(0, 0, 0);
  float t0 = rf(w) * 0.6f - 0.3f; for (int k = 0; k < 2; k++) { float s = k ? 1 : -1; F *f = &w->f[k]; pose(f, v3(s * gap * cs(t0), 1, s * gap * sn(t0)), (k ? -PI / 2 : PI / 2) - t0 + (rf(w) - 0.5f) * 0.4f, 0); lift(f); } }

// ---------- 구속 ----------
static inline V velAt(B *b, V r) { return add(b->v, cross(b->w, r)); }
static inline void imp(B *b, V r, V P, float s) { b->v = mad(b->v, P, b->im * s); b->w = mad(b->w, mv(&b->I, cross(r, P)), s); }
static void kpart(M *K, B *b, V r) { M *I = &b->I; V c0 = cross(mv(I, v3(0, r.z, -r.y)), r), c1 = cross(mv(I, v3(-r.z, 0, r.x)), r), c2 = cross(mv(I, v3(r.y, -r.x, 0)), r); K->a.x += b->im + c0.x; K->a.y += c1.x; K->a.z += c2.x; K->b.x += c0.y; K->b.y += b->im + c1.y; K->b.z += c2.y; K->c.x += c0.z; K->c.y += c1.z; K->c.z += b->im + c2.z; }
static void pointJ(W *w, B *a, B *b, V ra, V rb, float h, float beta, float mxi) { PJ *j = &w->pj[w->np++]; j->a = a; j->b = b; j->ra = ra; j->rb = rb; j->mxi = mxi; j->acc = v3(0, 0, 0); V e = sub(add(b->p, rb), add(a->p, ra)); float l = len(e); if (l > 0.2f) e = mul(e, 0.2f / l); j->bias = mul(e, beta / h); M K = { { 0, 0, 0 }, { 0, 0, 0 }, { 0, 0, 0 } }; kpart(&K, a, ra); kpart(&K, b, rb); j->K = inv3(&K); }
static void motorJ(W *w, B *a, B *b, Q t, float rate, float vm, float T, float h) { AJ *j = &w->aj[w->na++]; j->a = a; j->b = b; Q qi = { -b->q.x, -b->q.y, -b->q.z, b->q.w }, e = qmul(t, qi); float s = e.w < 0 ? -2 : 2; V d = v3(e.x * s * rate, e.y * s * rate, e.z * s * rate); float l = len(d); if (l > vm) d = mul(d, vm / l); j->des = d; j->acc = v3(0, 0, 0); j->mxi = T * h; M K = { add(a->I.a, b->I.a), add(a->I.b, b->I.b), add(a->I.c, b->I.c) }; j->K = inv3(&K); }
static void solveP(PJ *j) { V dv = add(sub(velAt(j->b, j->rb), velAt(j->a, j->ra)), j->bias), P = mv(&j->K, dv); if (j->mxi > 0) { V n = add(j->acc, P); float l = len(n); if (l > j->mxi) n = mul(n, j->mxi / l); P = sub(n, j->acc); j->acc = n; } imp(j->b, j->rb, P, -1); imp(j->a, j->ra, P, 1); }
static void solveA(AJ *j) { V e = sub(j->des, sub(j->b->w, j->a->w)), P = mv(&j->K, e), n = add(j->acc, P); float l = len(n); if (l > j->mxi) n = mul(n, j->mxi / l); P = sub(n, j->acc); j->acc = n; j->b->w = add(j->b->w, mv(&j->b->I, P)); j->a->w = sub(j->a->w, mv(&j->a->I, P)); }
static C *contact(W *w, B *a, B *b, V p, V n, float pen, float mu, float h) { if (w->nc >= 96) return 0; C *c = &w->ct[w->nc++]; c->a = a; c->b = b; c->p = p; c->ra = sub(p, a->p); c->rb = sub(p, b->p); c->n = n; c->mu = mu; c->jn = c->jt = 0; c->fa = -1; V rn = cross(c->ra, n), rm = cross(c->rb, n); c->kn = 1 / (a->im + b->im + dot(rn, mv(&a->I, rn)) + dot(rm, mv(&b->I, rm))); c->vn = dot(sub(velAt(b, c->rb), velAt(a, c->ra)), n); c->bias = mn(2.5f, 0.2f / h * mx(0, pen - 0.004f)); return c; }
static void solveC(C *c) { V dv = sub(velAt(c->b, c->rb), velAt(c->a, c->ra)); float vn = dot(dv, c->n), l = c->kn * (c->bias - vn), old = c->jn; c->jn = mx(0, old + l); l = c->jn - old; V P = mul(c->n, l); imp(c->b, c->rb, P, 1); imp(c->a, c->ra, P, -1);
  dv = sub(velAt(c->b, c->rb), velAt(c->a, c->ra)); V t = mad(dv, c->n, -dot(dv, c->n)); float s = len(t); if (s < 1e-4f) return; t = mul(t, 1 / s); V rn = cross(c->ra, t), rm = cross(c->rb, t); float kt = 1 / (c->a->im + c->b->im + dot(rn, mv(&c->a->I, rn)) + dot(rm, mv(&c->b->I, rm))), jt = mn(s * kt, mx(0, c->mu * c->jn - c->jt)); c->jt += jt; P = mul(t, -jt); imp(c->b, c->rb, P, 1); imp(c->a, c->ra, P, -1); }
static float segseg(V p1, V q1, V p2, V q2, V *c1, V *c2) { V d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2); float a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), s, t; if (a < 1e-7f && e < 1e-7f) s = t = 0; else if (a < 1e-7f) { s = 0; t = cl(f / e, 0, 1); } else { float c = dot(d1, r); if (e < 1e-7f) { t = 0; s = cl(-c / a, 0, 1); } else { float b = dot(d1, d2), dn = a * e - b * b; s = dn > 1e-7f ? cl((b * f - c * e) / dn, 0, 1) : 0.5f; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a, 0, 1); } else if (t > 1) { t = 1; s = cl((b - c) / a, 0, 1); } } } *c1 = mad(p1, d1, s); *c2 = mad(p2, d2, t); V d = sub(*c2, *c1); return dot(d, d); }

// 기술 종류: 0 주먹, 1 팔꿈치와 팔뚝, 2 발차기(정강이, 발), 3 무릎
static int techOf(int i, int c) { if (i == FAL || i == FAR) return c ? 0 : 1; if (i == SHL || i == SHR || i == FTL || i == FTR) return 2; if (i == THL || i == THR) return 3; return -1; }
static void hit(W *w, int s, int i, int ci, int j, float v, float kn, V p) { // s가 i로 상대의 j를 때림
  F *f = &w->f[s], *o = &w->f[1 - s]; int t = techOf(i, ci); if (t < 0 || w->over || f->cd[i] > 0) return; static const float K[4] = { 1.0f, 0.9f, 1.2f, 1.1f }; float d = K[t] * mx(0, v - 1.6f) * sq(mn(kn, 7)) * 1.05f; if (d < 0.8f) return; if (f->down > 0.4f) d *= 0.5f;
  int leg = j >= THL, arm = j >= UAL && j <= FAR; float q = j == HEA ? 2.0f : arm ? 0.12f : leg ? 0.6f : 1.0f; d *= q; f->cd[i] = 0.22f; if (i >= THL) f->cd[i < THR ? THL : THR] = f->cd[i < THR ? SHL : SHR] = f->cd[i < THR ? FTL : FTR] = 0.3f;
  o->hp -= d; o->took += d; o->lastHit = w->t; if (leg) o->leg[j >= THR] = mn(0.7f, o->leg[j >= THR] + d * 0.02f); if (j == HEA) o->stun = mn(1.6f, o->stun + d * 0.085f); else if (!arm && !leg) { o->stun = mn(1.6f, o->stun + d * 0.02f); o->sta = mx(0, o->sta - d * 0.006f); }
  f->dealt[t] += d; f->sDealt[t] += d; if (!arm) { f->hits[t]++; f->sHits[t]++; } else o->sBlk++; if (o->down > 0.4f) f->sGround += d; event(w, arm ? EV_BLOCK : EV_HIT, 1 - s, j, d, p, t); }

static void substep(W *w, float h) {
  w->np = w->na = w->nc = 0; w->flip ^= 1;
  for (int kk = 0; kk < 2; kk++) { int k = kk ^ w->flip; F *f = &w->f[k], *o = &w->f[1 - k]; B *b = f->b; float str = f->limp ? 0.02f : (0.42f + 0.58f * f->sta) * (1 - 0.6f * cl(f->stun, 0, 1)); for (int i = 0; i < NB; i++) { b[i].v.y -= GRAV * h; b[i].w = mul(b[i].w, 1 - 0.3f * h); if (f->cd[i] > 0) f->cd[i] -= h; }
    for (int c = 1; c < NB; c++) { B *a = &b[PAR[c]], *d = &b[c]; pointJ(w, a, d, mv(&a->R, f->an[c]), mv(&d->R, f->cn[c]), h, 0.3f, 0); float T = f->T[c] * str * (c >= THL ? 1 - 0.6f * f->leg[c >= THR] : 1); motorJ(w, a, d, qmul(a->q, f->tgt[c]), c >= THL ? 20 : 18, f->spd[c], T, h); }
    // 균형 도움: 골반과 가슴을 세우는 힘. 머리를 맞아 어지러우면 사라짐
    if (!f->limp) for (int q = 0; q < 2; q++) { B *p = &b[q ? CHE : PEL]; V up = v3(p->R.a.y, p->R.b.y, p->R.c.y), tl = cross(up, v3(0, 1, 0)); float A = f->assist * (1 - cl(f->stun * 1.25f, 0, 1)) * (f->footc[0] && f->footc[1] ? 1 : f->footc[0] || f->footc[1] ? 1.3f : 0.35f) * (0.5f + 0.5f * f->sta) * (1 - 0.3f * (o->grab[0] + o->grab[1])), lim = (q ? 85 : 190) * A * f->mass / 72; if (f->down > 0.5f) { lim += 160 * mn(1, f->down - 0.5f) * f->assist; }
      V tq = mad(mul(tl, (q ? 260 : 520)), v3(p->w.x, 0, p->w.z), q ? -22 : -40); float l = len(tq); if (l > lim) tq = mul(tq, lim / l); p->w = mad(p->w, mv(&p->I, tq), h); }
    if (!f->limp && f->down > 0.6f && b[PEL].p.y < 0.75f * f->h) { float F_ = f->mass * GRAV * mn(0.75f, (f->down - 0.6f) * 0.7f) * f->assist * (o->top > 0.2f ? 0.35f : 1); b[PEL].v.y += F_ * h * b[PEL].im * 0.6f; b[CHE].v.y += F_ * h * b[CHE].im * 0.4f; } // 일어나기 도움
    for (int s = 0; s < 2; s++) if (f->grab[s]) { B *a = &b[s ? FAR : FAL], *t = &o->b[f->gb[s]]; pointJ(w, a, t, mv(&a->R, f->ga[s]), mv(&t->R, f->gbp[s]), h, 0.1f, 420 * h * (0.4f + 0.6f * f->sta) * (f->stun > 0.6f ? 0.2f : 1)); }
    f->footc[0] = f->footc[1] = 0;
    for (int i = 0; i < NB; i++) { B *p = &b[i]; if (p->p.y > p->rad + 0.05f && p->p.x * p->p.x + p->p.z * p->p.z < (CAGE - 0.9f) * (CAGE - 0.9f)) continue; for (int c = 0; c < p->nc; c++) for (int s = 0; s < 2; s++) { V e = s ? p->cb[c] : p->ca[c]; float pen = p->r[c] - e.y; if (s && p->a[c].x == p->b[c].x && p->a[c].y == p->b[c].y && p->a[c].z == p->b[c].z) continue; int foot = i == FTL ? 1 : i == FTR ? 2 : 0; if (pen > 0) { contact(w, &w->gnd, p, v3(e.x, 0, e.z), v3(0, 1, 0), pen, foot ? 1.1f : 0.7f, h); if (foot) f->footc[foot - 1] = 1; }
        float r = sq(e.x * e.x + e.z * e.z); if (r + p->r[c] > CAGE && s == 0) { V n = v3(-e.x / r, 0, -e.z / r); contact(w, &w->gnd, p, mad(e, n, -p->r[c]), n, r + p->r[c] - CAGE, 0.3f, h); } } } }
  F *x = &w->f[0], *y = &w->f[1]; V dc = sub(x->b[PEL].p, y->b[PEL].p); if (dot(dc, dc) < 4.8f) for (int i = 0; i < NB; i++) { B *a = &x->b[i]; for (int j = 0; j < NB; j++) { B *b = &y->b[j]; V d = sub(b->p, a->p); float rr = a->rad + b->rad; if (dot(d, d) > rr * rr) continue; for (int c = 0; c < a->nc; c++) for (int e = 0; e < b->nc; e++) { V p, q; float rs = a->r[c] + b->r[e], d2 = segseg(a->ca[c], a->cb[c], b->ca[e], b->cb[e], &p, &q); if (d2 >= rs * rs) continue; int held = 0; for (int s = 0; s < 2; s++) { if (x->grab[s] && i == (s ? FAR : FAL) && x->gb[s] == j) held = 1; if (y->grab[s] && j == (s ? FAR : FAL) && y->gb[s] == i) held = 1; } if (held) continue; float l = sq(d2); V n = l > 1e-4f ? mul(sub(q, p), 1 / l) : norm(d); C *k = contact(w, a, b, mad(p, n, a->r[c] - (rs - l) * 0.5f), n, rs - l, 0.45f, h); if (k) { k->fa = 0; k->ia = i; k->ca = c; k->ib = j; k->cb = e; } } } }
  for (int it = 0; it < 4; it++) { for (int i = 0; i < w->na; i++) solveA(&w->aj[i]); for (int i = 0; i < w->np; i++) solveP(&w->pj[i]); for (int i = 0; i < w->nc; i++) solveC(&w->ct[i]); }
  // 쓴 힘 -> 숨. 관절마다 토크 x 상대 회전 속도
  for (int i = 0; i < w->na; i++) { AJ *j = &w->aj[i]; float p = dot(j->acc, sub(j->b->w, j->a->w)); p = p < 0 ? -p * 0.3f : p; F *f = j->a >= y->b && j->a < y->b + NB ? y : x; f->work += p; }
  for (int i = 0; i < w->nc; i++) { C *c = &w->ct[i]; if (c->fa < 0 || c->jn <= 0) continue; float v = -c->vn; int q = w->flip; for (int z = 0; z < 2; z++) { int s = z ^ q; B *me = s ? c->b : c->a; V r = s ? c->rb : c->ra; float own = dot(velAt(me, r), c->n) * (s ? -1 : 1); (void)own; hit(w, s, s ? c->ib : c->ia, s ? c->cb : c->ca, s ? c->ia : c->ib, v, c->kn, c->p); }
    for (int s = 0; s < 2; s++) { int me = s ? c->ib : c->ia, cc = s ? c->cb : c->ca, tg = s ? c->ia : c->ib, hd = me == FAL ? 0 : me == FAR ? 1 : -1; F *f = &w->f[s]; if (hd < 0 || !cc || f->grab[hd] || f->gcool[hd] > 0 || f->act[21 + hd] <= 0 || f->limp || tg == FAL || tg == FAR || tg == FTL || tg == FTR) continue; B *a = &f->b[me], *t = &w->f[1 - s].b[tg]; f->grab[hd] = 1; f->gt[hd] = 0; f->gb[hd] = tg; f->ga[hd] = mtv(&a->R, sub(c->p, a->p)); f->gbp[hd] = mtv(&t->R, sub(c->p, t->p)); f->sGrab++; event(w, EV_GRAB, s, tg, 0, c->p, hd); } }
  for (int k = 0; k < 2; k++) for (int i = 0; i < NB; i++) { B *q = &w->f[k].b[i]; float l = len(q->v); if (l > 16) q->v = mul(q->v, 16 / l); l = len(q->w); if (l > 28) q->w = mul(q->w, 28 / l); q->p = mad(q->p, q->v, h); Q o = q->q; float hx = 0.5f * h; Q d = { q->w.x * hx, q->w.y * hx, q->w.z * hx, 0 }, n = qmul(d, o); o.x += n.x; o.y += n.y; o.z += n.z; o.w += n.w; float s = 1 / sq(o.x * o.x + o.y * o.y + o.z * o.z + o.w * o.w); o.x *= s; o.y *= s; o.z *= s; o.w *= s; q->q = o; refresh(q); } }

static void finish(W *w, int win, int how) { if (w->over) return; w->over = 1; w->win = win; w->how = how; w->f[1 - win].limp = how == 1; event(w, EV_KO, 1 - win, 0, how, w->f[1 - win].b[HEA].p, 0); }
static void frame60(W *w) { // 1/60초. 신경망은 두 장면에 한 번(짝수 장면 전에) act를 채움
  if (w->frame % 2 == 0) for (int k = 0; k < 2; k++) if (!w->f[k].limp) targets(&w->f[k]);
  for (int s = 0; s < 4; s++) substep(w, 1.f / 240); w->t += 1.f / 60; w->frame++; float dt = 1.f / 60;
  for (int k = 0; k < 2; k++) { F *f = &w->f[k], *o = &w->f[1 - k]; float P = f->work * f->h; f->work = 0; float E = g01(f->body[4], 15000, 11000) * f->mass / 72; float held = (f->grab[0] + f->grab[1]) * 0.012f; float use = P / E + held * dt; f->sWork += P; f->sta = cl(f->sta - use + (0.035f + (f->down > 0.5f ? 0.02f : 0)) * dt, 0, 1); f->stun = mx(0, f->stun - 0.55f * dt); f->used += use;
    for (int s = 0; s < 2; s++) { if (f->gcool[s] > 0) f->gcool[s] -= dt; if (f->grab[s]) { f->gt[s] += dt; if (f->act[21 + s] <= 0 || f->gt[s] > (o->down > 0.4f ? 8 : 4) || f->stun > 1 || f->limp || w->over) { f->grab[s] = 0; f->gcool[s] = 0.5f; } } }
    float py = f->b[PEL].p.y / f->h, uy = f->b[CHE].R.b.y, hy = f->b[HEA].p.y / f->h; int low = py < 0.55f || uy < 0.35f || hy < 0.85f; float old = f->down; if (low) f->down += dt; else { if (f->down > 0.35f) { f->up++; event(w, EV_UP, k, 0, f->down, f->b[PEL].p, 0); } f->down = 0; }
    if (old <= 0.35f && f->down > 0.35f && !w->over) { int byHit = w->t - f->lastHit < 0.9f && (f->stun > 0.35f), td = o->grab[0] || o->grab[1] || o->gcool[0] > 0.1f || o->gcool[1] > 0.1f; if (byHit) { o->kd++; o->sKd++; event(w, EV_KD, k, 0, f->stun, f->b[PEL].p, 0); } else if (td) { o->td++; o->sTd++; event(w, EV_TD, k, 0, 0, f->b[PEL].p, 0); } else { int push = w->t - f->lastHit < 1.2f; f->guard++; if (!push) f->sSlip++; event(w, EV_KD, k, push ? 2 : 1, 0, f->b[PEL].p, 0); } }
    // 누르기: 넘어진 상대를 붙잡고 위에 있으면 시간이 쌓임. 5초면 이김
    { V d = sub(f->b[PEL].p, o->b[CHE].p); int on = o->down > 0.4f && (f->grab[0] || f->grab[1]) && f->b[CHE].p.y > o->b[CHE].p.y + 0.08f && d.x * d.x + d.z * d.z < 0.8f && !w->over; if (on) { int n0 = (int)f->top; f->top += dt; f->ctrl += dt; f->sCtrl += dt; if ((int)f->top > n0 && f->top >= 1) event(w, EV_PIN, k, (int)f->top, 0, o->b[CHE].p, 0); } else f->top = mx(0, f->top - 1.5f * dt); }
    if (!w->over) for (int n = 2; n < 7; n++) if (old < n && f->down >= n && o->down < 0.35f) event(w, EV_COUNT, k, n, 0, f->b[PEL].p, 0); }
  if (!w->over) { F *a = &w->f[0], *b = &w->f[1]; if (a->hp <= 0 || b->hp <= 0) finish(w, a->hp <= 0 && b->hp <= 0 ? (a->hp >= b->hp ? 0 : 1) : a->hp <= 0 ? 1 : 0, 1); else if (a->down > 7 && b->down < 0.35f) finish(w, 1, 4); else if (b->down > 7 && a->down < 0.35f) finish(w, 0, 4); else if (a->top >= 5) finish(w, 0, 5); else if (b->top >= 5) finish(w, 1, 5); else if (w->t >= ROUND) { float x = (100 - b->hp) + 6 * a->sKd + 5 * a->sTd + 2 * a->sCtrl, y = (100 - a->hp) + 6 * b->sKd + 5 * b->sTd + 2 * b->sCtrl; finish(w, x == y ? (int)(rnd(w) & 1) : x > y ? 0 : 1, 3); } } }

static void observe(W *w, int k, float *o) { F *f = &w->f[k], *e = &w->f[1 - k]; B *b = f->b, *t = e->b; V fw = mv(&b[PEL].R, v3(0, 0, 1)); float l = sq(fw.x * fw.x + fw.z * fw.z) + 1e-4f, fx = fw.x / l, fz = fw.z / l; int n = 0; V c = b[PEL].p;
#define LOC(v, s) { V q_ = v; o[n++] = (q_.x * fz - q_.z * fx) * (s); o[n++] = q_.y * (s); o[n++] = (q_.x * fx + q_.z * fz) * (s); }
  o[n++] = c.y - 0.9f; V up = v3(b[PEL].R.a.y, b[PEL].R.b.y, b[PEL].R.c.y); LOC(up, 1); V cu = v3(b[CHE].R.a.y, b[CHE].R.b.y, b[CHE].R.c.y); LOC(cu, 1); LOC(b[PEL].v, 0.4f); LOC(b[PEL].w, 0.2f); LOC(b[CHE].w, 0.2f); // 16
  static const int KP[9] = { HEA, FAL, FAR, UAL, UAR, SHL, SHR, FTL, FTR }; for (int i = 0; i < 9; i++) LOC(sub(b[KP[i]].p, c), 1.5f); // 27 -> 43
  static const int KV[5] = { FAL, FAR, FTL, FTR, HEA }; for (int i = 0; i < 5; i++) LOC(sub(b[KV[i]].v, b[PEL].v), 0.15f); // 15 -> 58
  o[n++] = f->footc[0]; o[n++] = f->footc[1]; // 60
  static const int KO[8] = { PEL, HEA, CHE, FAL, FAR, FTL, FTR, SHL }; for (int i = 0; i < 7; i++) LOC(sub(t[KO[i]].p, c), 0.8f); LOC(sub(t[PEL].v, b[PEL].v), 0.3f); V ef = mv(&t[PEL].R, v3(0, 0, 1)); LOC(ef, 1); // 27 -> 87
  LOC(sub(t[FAL].v, t[PEL].v), 0.12f); LOC(sub(t[FAR].v, t[PEL].v), 0.12f); // 93
  o[n++] = f->hp / 100; o[n++] = e->hp / 100; o[n++] = f->sta; o[n++] = e->sta; o[n++] = f->stun; o[n++] = e->stun; o[n++] = mn(2, f->down); o[n++] = mn(2, e->down); o[n++] = f->grab[0]; o[n++] = f->grab[1]; o[n++] = e->grab[0] + e->grab[1]; o[n++] = (f->leg[0] + f->leg[1]) * 0.7f; // 105
  float r = sq(c.x * c.x + c.z * c.z) + 1e-3f, wl = r / CAGE; V wd = v3(-c.x / r * wl * wl, 0, -c.z / r * wl * wl); o[n++] = wd.x * fz - wd.z * fx; o[n++] = wd.x * fx + wd.z * fz; // 107
  for (int i = 0; i < 4; i++) o[n++] = f->body[i] - 0.5f; for (int i = 0; i < NSTY; i++) o[n++] = f->sty[i]; // 116
  for (int i = 0; i < NOBS; i++) o[i] = cl(o[i], -4, 4); }
