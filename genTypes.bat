cd src-tauri
cargo test
cd bindings
type *.ts > tmp1
findstr /v import tmp1 > RustTypes.tsx
move RustTypes.tsx ..\\..\\src\\
cd ..\\..
rmdir /s /q src-tauri\\bindings
eslint --fix src\\RustTypes.tsx