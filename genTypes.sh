#!/usr/bin/env sh
cd src-tauri
cargo test
cd bindings
cat *.ts > tmp1
grep -v "import" tmp1 > RustTypes.tsx
mv RustTypes.tsx ../../src
cd ../..
rm -rf src-tauri/bindings
eslint --fix src/RustTypes.tsx