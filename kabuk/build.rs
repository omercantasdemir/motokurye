use std::{env, path::PathBuf, process::Command};
fn main() {
    for k in ["OYUN_HTML", "OYUN_AD", "OYUN_ID", "OYUN_ICO", "OYUN_RGBA"] {
        println!("cargo:rerun-if-env-changed={k}");
    }
    for k in ["OYUN_HTML", "OYUN_ICO", "OYUN_RGBA"] {
        println!("cargo:rerun-if-changed={}", env::var(k).expect(k));
    }
    let out = PathBuf::from(env::var("OUT_DIR").unwrap());
    let rc = out.join("i.rc");
    std::fs::write(&rc, format!("1 ICON \"{}\"\n", env::var("OYUN_ICO").unwrap())).unwrap();
    let o = out.join("i.o");
    assert!(Command::new("x86_64-w64-mingw32-windres").arg(&rc).arg(&o).status().unwrap().success());
    println!("cargo:rustc-link-arg-bins={}", o.display());
}
