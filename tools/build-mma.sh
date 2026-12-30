#!/bin/sh
# src/mma-web.c -> src/mma.wasm.js (base64로 담은 WebAssembly). clang과 lld 필요
set -e
cd "$(dirname "$0")/.."
OUT=$(mktemp)
clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-math-errno -nostdlib -ffreestanding -fno-builtin-memset -fno-builtin-memcpy -Wall -Wno-unused-function -Wl,--no-entry -Wl,--strip-all -o "$OUT" src/mma-web.c
printf '// tools/build-mma.sh 가 mma-web.c 에서 만든 파일입니다. 직접 고치지 마세요.\n(typeof globalThis !== "undefined" ? globalThis : self).MMA_WASM = "%s";\n' "$(base64 -w0 "$OUT")" > src/mma.wasm.js
wc -c "$OUT" src/mma.wasm.js; rm "$OUT"
