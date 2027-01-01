// SPDX-License-Identifier: MIT
// guide.cpp — the CPU renderer of cth9191/cpp-motion-guide (MIT, Copyright its authors; see ../LICENSE and upstream/), commit
// 59217c6, adapted to freestanding WebAssembly. Kept from upstream: the reciprocal-depth triangle rasterizer, camera-space near
// clipping, the flat two-term sun-and-sky light, the distance haze and the sky gradient, and the four passes.
// Changed: no C++ library, threads, or FFmpeg pipe; Z up; any picture size, drawn in bands with supersampling; perspective and
// parallel cameras; a sun shadow map in place of the flat-ground projected shadow; blended glass; wireframe of the model's edges;
// depth scaled to the scene; a color per object.
#include <stddef.h>
#include <stdint.h>

namespace {
typedef uint32_t u32;

struct V { double x, y, z; };
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator*(V a, double s) { return {a.x * s, a.y * s, a.z * s}; }
inline double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline double length(V a) { return __builtin_sqrt(dot(a, a)); }
inline V unit(V a) { double l = length(a); return l > 1e-20 ? a * (1 / l) : V{0, 0, 1}; }
inline V mix(V a, V b, double t) { return a + (b - a) * t; }
inline double lo(double a, double b) { return a < b ? a : b; }
inline double hi(double a, double b) { return a > b ? a : b; }
inline double sat(double x) { return lo(1, hi(0, x)); }
inline double abs_(double x) { return __builtin_fabs(x); }
inline u32 pack(V c) {
    return u32(lo(255, hi(0, c.x + .5))) | u32(lo(255, hi(0, c.y + .5))) << 8 | u32(lo(255, hi(0, c.z + .5))) << 16 | 0xff000000u;
}
inline V unpack(u32 c) { return {double(c & 255), double((c >> 8) & 255), double((c >> 16) & 255)}; }

struct Float3 { float x, y, z; };
struct Triangle { Float3 a; u32 color; Float3 b; u32 group; Float3 c; };   // upstream/api.hpp
static_assert(sizeof(Triangle) == 44, "Triangle layout");
inline V vec(Float3 p) { return {p.x, p.y, p.z}; }

// The order of params() in guide.js.
enum P { WIDTH, HEIGHT, SS, PASS, ORTHO, FOCAL, CX, CY, EYE = 8, RIGHT = 11, UP = 14, FORWARD = 17, SUN = 20, SUNON = 23,
         ZENITH = 24, HORIZON = 27, GROUNDRGB = 30, GROUND = 33, GROUNDZ, CENTRE = 35, RADIUS = 38, NEARZ, DNEAR, DFAR, FOG };
enum { SHADED, WIRE, DEPTH, IDS };

extern "C" unsigned char __heap_base;
uintptr_t top = 0;
void* take(size_t bytes) {
    if (!top) top = (uintptr_t)&__heap_base;
    const uintptr_t at = (top + 15) & ~uintptr_t(15);
    if (bytes > 0x70000000u || at + bytes < at || at + bytes > 0x7fff0000u) return nullptr;
    const size_t have = __builtin_wasm_memory_size(0) * 65536u;
    if (at + bytes > have && __builtin_wasm_memory_grow(0, (at + bytes - have + 65535) / 65536) == size_t(-1)) return nullptr;
    top = at + bytes;
    return (void*)at;
}

const double* p;
const Triangle* tris;
int count;
int width, height, ss, pass, ortho;
int W, H;          // in samples
int y0s, y1s;      // the band's sample rows [y0s, y1s)
float* depth;      // 1/z (perspective) or -z (parallel): greater is nearer
u32* color;
u32* out;
u32* object;       // wireframe: which object each sample shows, for the outlines
V eye, right, up_, forward, sun, zenith, horizon;
float* shadow;
int side;
V su, sv;          // the shadow map's axes, across the sun
V centre;
double radius;

V V3(int i) { return {p[i], p[i + 1], p[i + 2]}; }
V camera(V w) { const V d = w - eye; return {dot(d, right), dot(d, up_), dot(d, forward)}; }
V project(V c) {
    const double f = ortho ? p[FOCAL] : p[FOCAL] / c.z;
    return {p[CX] + f * c.x, p[CY] - f * c.y, ortho ? -c.z : 1 / c.z};
}

// ---- the sun's shadow map: depth along the sun, over the whole scene
void castTriangle(const Triangle& t) {
    if (t.color >> 24) return;   // glass lets the sun through
    V q[3] = {vec(t.a), vec(t.b), vec(t.c)};
    for (V& v : q) {
        const V d = v - centre;
        const double k = side / (2 * radius);
        v = {(dot(d, su) + radius) * k, (dot(d, sv) + radius) * k, dot(d, sun)};
    }
    const double det = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x);
    if (abs_(det) < 1e-12) return;
    const int x0 = int(hi(0, __builtin_floor(lo(q[0].x, lo(q[1].x, q[2].x))))), x1 = int(lo(side - 1, __builtin_ceil(hi(q[0].x, hi(q[1].x, q[2].x)))));
    const int y0 = int(hi(0, __builtin_floor(lo(q[0].y, lo(q[1].y, q[2].y))))), y1 = int(lo(side - 1, __builtin_ceil(hi(q[0].y, hi(q[1].y, q[2].y)))));
    for (int y = y0; y <= y1; ++y)
        for (int x = x0; x <= x1; ++x) {
            const double px = x + .5 - q[0].x, py = y + .5 - q[0].y;
            const double u = (px * (q[2].y - q[0].y) - py * (q[2].x - q[0].x)) / det, v = ((q[1].x - q[0].x) * py - (q[1].y - q[0].y) * px) / det;
            if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
            const float z = float(q[0].z + u * (q[1].z - q[0].z) + v * (q[2].z - q[0].z));
            if (z > shadow[y * side + x]) shadow[y * side + x] = z;
        }
}

// The share of the sun that reaches a point with face normal n (3 x 3 percentage-closer filter).
double sunlit(V at, V n) {
    if (!side) return 1;
    const double texel = 2 * radius / side;
    const V d = at + n * (texel * 1.8) - centre;
    const double x = (dot(d, su) + radius) / texel - .5, y = (dot(d, sv) + radius) / texel - .5;
    if (x < 1 || y < 1 || x >= side - 2 || y >= side - 2) return 1;
    const double z = dot(d, sun) + texel * 1.2;
    const int ix = int(x), iy = int(y);
    const double fx = x - ix, fy = y - iy;
    double sum = 0;
    for (int j = -1; j <= 2; ++j)
        for (int i = -1; i <= 2; ++i) {
            const double w = (i == -1 ? 1 - fx : i == 2 ? fx : 1) * (j == -1 ? 1 - fy : j == 2 ? fy : 1);
            if (!(shadow[(iy + j) * side + ix + i] > z)) sum += w;
        }
    return sum / 9;
}

struct Face { V normal; V base; double facing; u32 group; u32 alpha; bool lit; };

V objectColor(u32 id) {
    if (!id) return {64, 64, 64};
    double h = id * .61803398875; h -= __builtin_floor(h);
    const double s = (id % 3 == 0) ? .55 : .78, v = (id % 2) ? .95 : .72;
    double c[3];
    const double off[3] = {0, 2. / 3, 1. / 3};
    for (int i = 0; i < 3; ++i) {
        double k = h + off[i]; k -= __builtin_floor(k);
        c[i] = 255 * v * (1 - s + s * sat(abs_(k * 6 - 3) - 1));
    }
    return {c[0], c[1], c[2]};
}

// One screen triangle. edge[0..2] = which of a-b, b-c, c-a are edges of the model (wireframe).
void triangle(V a, V b, V c, const Face& face, const bool edge[3]) {
    a = project(a); b = project(b); c = project(c);
    const V e = b - a, f = c - a;
    const double det = e.x * f.y - e.y * f.x;
    if (!__builtin_isfinite(det) || abs_(det) < 1e-10) return;
    const double left = hi(0, lo(a.x, lo(b.x, c.x))), rightmost = lo(W - 1, hi(a.x, hi(b.x, c.x)));
    const double topmost = hi(y0s, lo(a.y, lo(b.y, c.y))), bottom = lo(y1s - 1, hi(a.y, hi(b.y, c.y)));
    if (!(left <= rightmost) || !(topmost <= bottom)) return;
    const int x0 = int(__builtin_ceil(left)), x1 = int(rightmost), y0 = int(__builtin_ceil(topmost)), y1 = int(bottom);
    const double ux = f.y / det, uy = -f.x / det, vx = -e.y / det, vy = e.x / det;
    const double du = hi(1e-9, __builtin_sqrt(ux * ux + uy * uy)), dv = hi(1e-9, __builtin_sqrt(vx * vx + vy * vy));
    const double dw = hi(1e-9, __builtin_sqrt((ux + vx) * (ux + vx) + (uy + vy) * (uy + vy)));
    for (int y = y0; y <= y1; ++y) {
        double u = ux * (x0 - a.x) + uy * (y - a.y), v = vx * (x0 - a.x) + vy * (y - a.y);
        for (int x = x0; x <= x1; ++x, u += ux, v += vx) {
            if (u < -1e-9 || v < -1e-9 || u + v > 1.000000001) continue;
            const size_t i = size_t(y - y0s) * W + x;
            const float key = float(a.z + e.z * u + f.z * v);
            if (!(key > depth[i])) continue;
            const double z = ortho ? -double(key) : 1 / double(key);
            if (pass == SHADED) {
                if (!face.alpha) depth[i] = key;
                const double sx = (x - p[CX]) / p[FOCAL] * (ortho ? 1 : z), sy = (p[CY] - y) / p[FOCAL] * (ortho ? 1 : z);
                const V at = eye + right * sx + up_ * sy + forward * z;
                const V n = face.normal;
                V lit = face.base;
                if (face.lit) {
                    const double light = p[SUNON] > 0 ? .47 * face.facing * (face.facing > 0 ? sunlit(at, n) : 0) : 0;
                    lit = face.base * (p[SUNON] > 0 ? .52 + .14 * n.z + light : .68 + .22 * n.z + .12 * abs_(n.x)) + V{3, 5, 8};
                }
                lit = {lo(255, lit.x), lo(255, lit.y), lo(255, lit.z)};
                const double d = hi(0, z);
                double haze = d / (d + p[FOG]);
                haze = haze * haze * (2 - haze);
                if (face.group == 0 && face.lit) haze = sat(haze * 1.7);
                const V done = mix(lit, horizon, haze);
                color[i] = pack(face.alpha ? mix(unpack(color[i]), done, face.alpha / 255.) : done);
            } else {
                depth[i] = key;
                if (pass == WIRE) {
                    object[i] = face.group;
                    double dist = 1e9;
                    if (edge[0]) dist = lo(dist, v / dv);
                    if (edge[1]) dist = lo(dist, (1 - u - v) / dw);
                    if (edge[2]) dist = lo(dist, u / du);
                    const double half = .75 * ss;
                    const double ink = 1 - sat(dist - half + .5);
                    color[i] = pack(mix(V{14, 21, 28}, V{214, 232, 244}, ink));
                } else if (pass == DEPTH) {
                    const double k = 255 - 235 * sat((z - p[DNEAR]) / hi(1e-9, p[DFAR] - p[DNEAR]));
                    color[i] = pack({k, k, k});
                } else color[i] = pack(objectColor(face.group));
            }
        }
    }
}

// World triangle → face setup, near-plane clip in camera space, raster.
void draw(V a, V b, V c, u32 paint, u32 group, unsigned mask) {
    Face face;
    face.base = {double((paint >> 16) & 255), double((paint >> 8) & 255), double(paint & 255)};
    face.alpha = pass == SHADED ? paint >> 24 : 0;
    face.group = group;
    face.lit = true;
    V n = unit(cross(b - a, c - a));
    const V view = ortho ? forward : a - eye;
    if (dot(n, view) > 0) n = n * -1.;
    face.normal = n;
    face.facing = hi(0, dot(n, sun));
    V in[3] = {camera(a), camera(b), camera(c)};
    const double nearZ = p[NEARZ];
    if (ortho || (in[0].z >= nearZ && in[1].z >= nearZ && in[2].z >= nearZ)) {
        const bool edge[3] = {bool(mask & 1), bool(mask & 2), bool(mask & 4)};
        triangle(in[0], in[1], in[2], face, edge);
        return;
    }
    V poly[4];
    bool from[4];   // is the polygon edge that starts at this corner one of the model's?
    int n2 = 0;
    for (int i = 0; i < 3; ++i) {
        const V s = in[i], e = in[(i + 1) % 3];
        const bool si = s.z >= nearZ, ei = e.z >= nearZ, m = mask >> i & 1;
        if (si) { poly[n2] = s; from[n2++] = m; }
        if (si != ei) {
            poly[n2] = mix(s, e, (nearZ - s.z) / (e.z - s.z));
            from[n2++] = si ? false : m;
        }
    }
    for (int k = 2; k < n2; ++k) {
        const bool edge[3] = {k == 2 && from[0], from[k - 1], k == n2 - 1 && from[k]};
        triangle(poly[0], poly[k - 1], poly[k], face, edge);
    }
}

void background() {
    const double rows = y1s - y0s;
    for (int j = 0; j < int(rows); ++j) {
        const int y = y0s + j;
        for (int x = 0; x < W; ++x) {
            V c = {0, 0, 0};
            if (pass == SHADED) {
                const V ray = ortho ? V{0, 0, (p[CY] - y) / H} : unit(forward + right * ((x - p[CX]) / p[FOCAL]) + up_ * ((p[CY] - y) / p[FOCAL]));
                c = mix(horizon, zenith, sat(ray.z * 1.8));
            } else if (pass == WIRE) c = {11, 16, 21};
            color[size_t(j) * W + x] = pack(c);
            depth[size_t(j) * W + x] = -__builtin_huge_valf();
            if (pass == WIRE) object[size_t(j) * W + x] = 0;
        }
    }
}

void ground() {
    if (!(p[GROUND] > 0) || pass == WIRE || pass == IDS) return;
    const double z = p[GROUNDZ], r = radius * 40;
    // a grid, so one huge triangle never loses precision at the near plane
    const int N = 16;
    const u32 paint = u32(p[GROUNDRGB]) << 16 | u32(p[GROUNDRGB + 1]) << 8 | u32(p[GROUNDRGB + 2]);
    for (int j = 0; j < N; ++j)
        for (int i = 0; i < N; ++i) {
            const double x0 = centre.x - r + 2 * r * i / N, x1 = centre.x - r + 2 * r * (i + 1) / N;
            const double y0 = centre.y - r + 2 * r * j / N, y1 = centre.y - r + 2 * r * (j + 1) / N;
            draw({x0, y0, z}, {x1, y0, z}, {x1, y1, z}, paint, 0, 0);
            draw({x0, y0, z}, {x1, y1, z}, {x0, y1, z}, paint, 0, 0);
        }
}

// A rounded shape has no creases to draw: ink the far side wherever a nearer object begins.
void outlines() {
    const int rows = y1s - y0s, d = ss;
    const u32 ink = pack({214, 232, 244});
    for (int y = 0; y < rows; ++y)
        for (int x = 0; x < W; ++x) {
            const size_t i = size_t(y) * W + x;
            auto edge = [&](int nx, int ny) {
                if (nx < 0 || ny < 0 || nx >= W || ny >= rows) return false;
                const size_t n = size_t(ny) * W + nx;
                return object[n] != object[i] && depth[n] > depth[i];
            };
            if (edge(x - d, y) || edge(x + d, y) || edge(x, y - d) || edge(x, y + d)) color[i] = ink;
        }
}
}  // namespace

extern "C" void* alloc(size_t bytes) { return take(bytes); }

extern "C" int setup(const double* params, const Triangle* triangles, int n, int shadowSide, int bandRows) {
    p = params; tris = triangles; count = n;
    width = int(p[WIDTH]); height = int(p[HEIGHT]); ss = int(p[SS]); pass = int(p[PASS]); ortho = int(p[ORTHO]);
    W = width * ss; H = height * ss;
    eye = V3(EYE); right = V3(RIGHT); up_ = V3(UP); forward = V3(FORWARD); sun = V3(SUN);
    zenith = V3(ZENITH); horizon = V3(HORIZON);
    centre = V3(CENTRE); radius = p[RADIUS] * 1.02;
    const size_t samples = size_t(W) * size_t(bandRows + 4) * ss;   // + the outlines' margin
    depth = (float*)take(samples * sizeof(float));
    color = (u32*)take(samples * sizeof(u32));
    out = (u32*)take(size_t(width) * bandRows * sizeof(u32));
    object = pass == WIRE ? (u32*)take(samples * sizeof(u32)) : nullptr;
    if (!depth || !color || !out || (pass == WIRE && !object)) return 0;
    side = 0;
    if (shadowSide > 0 && p[SUNON] > 0) {
        shadow = (float*)take(size_t(shadowSide) * shadowSide * sizeof(float));
        if (!shadow) return 0;
        side = shadowSide;
        su = unit(cross(abs_(sun.z) < .99 ? V{0, 0, 1} : V{1, 0, 0}, sun));
        sv = cross(sun, su);
        for (size_t i = 0; i < size_t(side) * side; ++i) shadow[i] = -__builtin_huge_valf();
        for (int i = 0; i < count; ++i) castTriangle(tris[i]);
    }
    return 1;
}

// Rows [y, y + rows) of the picture as RGBA.
extern "C" const u32* band(int y, int rows) {
    // two rows more on each side, so an outline is not lost at a band's edge
    y0s = y > 2 ? (y - 2) * ss : 0; y1s = y + rows + 2 < height ? (y + rows + 2) * ss : H;
    background();
    ground();
    // solid faces first, then glass over them (tested against depth, not writing it)
    for (int glass = 0; glass < (pass == SHADED ? 2 : 1); ++glass)
        for (int i = 0; i < count; ++i) {
            const Triangle& t = tris[i];
            if (pass == SHADED && int(t.color >> 24 != 0) != glass) continue;
            draw(vec(t.a), vec(t.b), vec(t.c), t.color, t.group & 0xffffff, t.group >> 24);
        }
    if (pass == WIRE) outlines();
    const int n = ss * ss, skip = y * ss - y0s;
    for (int j = 0; j < rows; ++j)
        for (int x = 0; x < width; ++x) {
            unsigned r = 0, g = 0, b = 0;
            for (int sy = 0; sy < ss; ++sy)
                for (int sx = 0; sx < ss; ++sx) {
                    const u32 c = color[size_t(skip + j * ss + sy) * W + x * ss + sx];
                    r += c & 255; g += (c >> 8) & 255; b += (c >> 16) & 255;
                }
            out[size_t(j) * width + x] = (r + n / 2) / n | (g + n / 2) / n << 8 | (b + n / 2) / n << 16 | 0xff000000u;
        }
    return out;
}
