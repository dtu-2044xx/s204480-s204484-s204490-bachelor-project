#!/usr/bin/env sh
cargo test
cd venom_toolkit/bindings
cat *.ts > tmp1
grep -v "import" tmp1 > rustTypes.ts
mv rustTypes.ts ../../src
cd ../..
rm -rf venom_toolkit/bindings
eslint --fix src/rustTypes.ts