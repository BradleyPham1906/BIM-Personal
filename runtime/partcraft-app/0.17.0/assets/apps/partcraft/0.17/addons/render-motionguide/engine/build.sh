#!/bin/sh
# Builds guide.wasm from guide.cpp with clang + wasm-ld (no Emscripten, no C++ library). Built here with clang 14.
set -e
cd "$(dirname "$0")"
"${CLANG:-clang++}" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-exceptions -fno-rtti -mbulk-memory -nostdlib \
  -Wall -Wextra -Wl,--no-entry -Wl,--export=alloc -Wl,--export=setup -Wl,--export=band \
  -Wl,--strip-all -o guide.wasm guide.cpp
ls -l guide.wasm
