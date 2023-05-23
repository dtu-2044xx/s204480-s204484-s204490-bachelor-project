cargo test
cd venom_toolkit/bindings
type *.ts > tmp1
findstr /v import tmp1 > rustTypes.ts
move rustTypes.ts ..\\..\\src\\
cd ..\\..
rmdir /s /q venom_toolkit\\bindings
eslint --fix src\\rustTypes.ts