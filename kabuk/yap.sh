#!/bin/bash
# yap.sh <html> <title> <id> <ico> <rgba> <out.exe>
set -e
cd "$(dirname "$0")"
export OYUN_HTML=$1 OYUN_AD=$2 OYUN_ID=$3 OYUN_ICO=$4 OYUN_RGBA=$5
export RUSTC=/usr/lib/rust-1.97/bin/rustc RUSTC_BOOTSTRAP=1
/usr/lib/rust-1.97/bin/cargo build --release -Zbuild-std=std,panic_abort --target x86_64-pc-windows-gnu
cp target/x86_64-pc-windows-gnu/release/oyun.exe "$6"
