// 브라우저와 node에서 쓰는 인간형 격투: mma.c + 신경망 추론 + 내보내기. 빌드: tools/build-mma.sh
#include "mma.c"
#define H1 128
#define H2 128
#define NGENE (NBODY + NSTY + 21)
#define EX(n) __attribute__((export_name(#n)))
typedef struct { float fm[NOBS], fs[NOBS], W1[NOBS][H1], b1[H1], W2[H1][H2], b2[H2], W3[H2][NACT], b3[NACT]; } Pol;
static Pol pol[2]; static W ww; static float gene[2][NGENE], out[96], snap[2 * 106 + 4], cond[2];
void *memset(void *p, int c, unsigned long n) { char *q = p; while (n--) *q++ = (char)c; return p; }
void *memcpy(void *a, const void *b, unsigned long n) { char *q = a; const char *r = b; while (n--) *q++ = *r++; return a; }
static void layer(const float *restrict x, const float *restrict W_, const float *restrict b, int I, int O, float *restrict y) { for (int o = 0; o < O; o++) y[o] = b[o]; for (int i = 0; i < I; i++) { float a = x[i]; const float *w = W_ + i * O; for (int o = 0; o < O; o++) y[o] += a * w[o]; } }
static inline void act_(float *y, int n) { for (int i = 0; i < n; i++) { float x = cl(y[i], -4.5f, 4.5f), q = x * x; y[i] = x * (135135 + q * (17325 + q * (378 + q))) / (135135 + q * (62370 + q * (3150 + q * 28))); } }
static float NOISE = 0.12f;
static void think(W *w, int k) { F *f = &w->f[k]; if (f->limp) return; const Pol *p = &pol[k]; float o[NOBS], h1[H1], h2[H2], m[NACT]; observe(w, k, o); for (int i = 0; i < NOBS; i++) o[i] = cl((o[i] - p->fm[i]) * p->fs[i], -6, 6); layer(o, p->W1[0], p->b1, NOBS, H1, h1); act_(h1, H1); layer(h1, p->W2[0], p->b2, H1, H2, h2); act_(h2, H2); layer(h2, p->W3[0], p->b3, H2, NACT, m); for (int i = 0; i < NACT; i++) f->act[i] = cl(m[i] + NOISE * (rf(w) + rf(w) + rf(w) - 1.5f) * 2, -1, 1); }
static void setup(int k) { float *g = gene[k], z[NSTY], s = 1e-6f; for (int i = 0; i < NSTY; i++) { z[i] = mx(0, g[NBODY + i]); s += z[i]; } for (int i = 0; i < NSTY; i++) z[i] /= s; initF(&ww.f[k], g, z); for (int i = 0; i < 21; i++) ww.f[k].hab[i] = g[NBODY + NSTY + i]; }
EX(net) float *net(int k) { return (float *)&pol[k]; }
EX(netLen) int netLen(void) { return sizeof(Pol) / 4; }
EX(gene) float *gene_(int k) { return gene[k]; }
EX(geneLen) int geneLen(void) { return NGENE; }
EX(outp) float *outp(void) { return out; }
EX(events) float *events(void) { return ww.ev; }
EX(nevents) int nevents(void) { return ww.nev; }
EX(cond) float *cond_(void) { return cond; }
EX(noise) void noise(float x) { NOISE = x; }
EX(begin) void begin_(u32 seed) { setup(0); setup(1); begin(&ww, seed, 1.25f); for (int k = 0; k < 2; k++) { cond[k] = 0.92f + 0.16f * rf(&ww); for (int i = 1; i < NB; i++) ww.f[k].T[i] *= cond[k]; } }
static float dist; static int nf;
EX(frame) int frame(void) { ww.nev = 0; if (ww.frame % 2 == 0) { think(&ww, ww.flip); think(&ww, 1 - ww.flip); } frame60(&ww); V d = sub(ww.f[0].b[PEL].p, ww.f[1].b[PEL].p); dist += sq(d.x * d.x + d.z * d.z); nf++; return ww.over; }
EX(stats) void stats(void) { out[0] = ww.win; out[1] = ww.how; out[2] = ww.t; out[3] = nf ? dist / nf : 0; for (int k = 0; k < 2; k++) { F *f = &ww.f[k]; float *o = out + 8 + k * 24; for (int i = 0; i < 4; i++) { o[i] = f->sHits[i]; o[4 + i] = f->sDealt[i]; } o[8] = f->sKd; o[9] = f->sTd; o[10] = f->sCtrl; o[11] = f->sBlk; o[12] = f->sWork; o[13] = f->sGround; o[14] = f->sGrab; o[15] = f->hp; o[16] = f->sta; o[17] = f->sSlip; } }
EX(fight) int fight(u32 seed) { begin_(seed); dist = 0; nf = 0; while (!ww.over) frame(); stats(); return ww.win; }
EX(snapshot) float *snapshot(void) { for (int k = 0; k < 2; k++) { F *f = &ww.f[k]; float *o = snap + k * 106; for (int i = 0; i < NB; i++) { B *b = &f->b[i]; *o++ = b->p.x; *o++ = b->p.y; *o++ = b->p.z; *o++ = b->q.x; *o++ = b->q.y; *o++ = b->q.z; *o++ = b->q.w; } *o++ = f->hp / 100; *o++ = f->sta; *o++ = f->stun; *o++ = f->down; *o++ = f->grab[0]; *o++ = f->grab[1]; *o++ = f->top; *o++ = f->leg[0]; *o++ = f->leg[1]; *o++ = f->footc[0]; *o++ = f->footc[1]; *o++ = f->limp; } float *m = snap + 212; m[0] = ww.t; m[1] = ww.over; m[2] = ww.win; m[3] = ww.how; return snap; }
EX(describe) void describe(int k) { setup(k); F *f = &ww.f[k]; int n = 0; out[n++] = f->mass; out[n++] = f->h; out[n++] = f->reach; out[n++] = f->T[UAL]; out[n++] = g01(f->body[4], 15000, 11000) / 72; for (int i = 0; i < NB; i++) { B *b = &f->b[i]; out[n++] = b->a[0].y; out[n++] = b->b[0].y; out[n++] = b->a[0].x; out[n++] = b->r[0]; } }
