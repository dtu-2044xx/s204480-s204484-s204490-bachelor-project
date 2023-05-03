#!/usr/bin/env sh
cd src-tauri
cargo test
cd bindings
cat *.ts > tmp1
grep -v "import" tmp1 > rustTypes.ts
mv rustTypes.ts ../../src
cd ../..
rm -rf src-tauri/bindings
eslint --fix src/rustTypes.ts