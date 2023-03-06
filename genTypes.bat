cd src-tauri
cargo test
cd bindings
type *.ts > types
ren types RustTypes.tsx
move RustTypes.tsx ..\\..\\src\\
cd ..\\..
rmdir /s /q src-tauri\\bindings
eslint --fix src\\RustTypes.tsx