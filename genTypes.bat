cd src-tauri
cargo test
cd bindings
type *.ts > tmp1
findstr /v import tmp1 > rustTypes.ts
move rustTypes.ts ..\\..\\src\\
cd ..\\..
rmdir /s /q src-tauri\\bindings
eslint --fix src\\rustTypes.ts