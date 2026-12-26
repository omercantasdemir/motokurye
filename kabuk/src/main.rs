#![windows_subsystem = "windows"]
// One exe: the game (a single html file) and WebView2Loader.dll are embedded.
use std::{borrow::Cow, ffi::{c_void, CString}, os::windows::ffi::OsStrExt, path::PathBuf, sync::OnceLock};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Fullscreen, Icon, WindowBuilder},
};
use wry::{http::Response, WebContext, WebViewBuilder, WebViewBuilderExtWindows};

static HTML: &[u8] = include_bytes!(env!("OYUN_HTML"));
static RGBA: &[u8] = include_bytes!(env!("OYUN_RGBA")); // 64x64 raw pixels
static LOADER: &[u8] = include_bytes!("../wv2sys/x64/WebView2Loader.dll");
const AD: &str = env!("OYUN_AD");
const ID: &str = env!("OYUN_ID");

extern "system" {
    fn LoadLibraryW(n: *const u16) -> *mut c_void;
    fn GetProcAddress(m: *mut c_void, n: *const i8) -> *mut c_void;
}
#[link(name = "user32")]
extern "system" {
    fn MessageBoxW(h: *mut c_void, t: *const u16, c: *const u16, f: u32) -> i32;
}
fn wide(s: &std::ffi::OsStr) -> Vec<u16> { s.encode_wide().chain([0]).collect() }
fn say(m: &str) { unsafe { MessageBoxW(std::ptr::null_mut(), wide(m.as_ref()).as_ptr(), wide(AD.as_ref()).as_ptr(), 0x10); } }
fn data_dir() -> PathBuf {
    let d = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_else(|| ".".into())).join(ID);
    let _ = std::fs::create_dir_all(&d);
    d
}
fn loader(name: &str) -> *mut c_void {
    static M: OnceLock<usize> = OnceLock::new();
    let m = *M.get_or_init(|| {
        let p = data_dir().join("WebView2Loader.dll");
        if std::fs::read(&p).map(|b| b != LOADER).unwrap_or(true) { let _ = std::fs::write(&p, LOADER); }
        unsafe { LoadLibraryW(wide(p.as_os_str()).as_ptr()) as usize }
    });
    if m == 0 { return std::ptr::null_mut(); }
    unsafe { GetProcAddress(m as _, CString::new(name).unwrap().as_ptr() as _) }
}
macro_rules! forward { ($($n:ident($($a:ident: $t:ty),*);)*) => { $(
    #[no_mangle] #[allow(non_snake_case)]
    pub unsafe extern "system" fn $n($($a: $t),*) -> i32 {
        let p = loader(stringify!($n));
        if p.is_null() { return 0x80004005u32 as i32; }
        let f: unsafe extern "system" fn($($t),*) -> i32 = std::mem::transmute(p);
        f($($a),*)
    } )* } }
forward! {
    CompareBrowserVersions(a: *const u16, b: *const u16, r: *mut i32);
    CreateCoreWebView2Environment(h: *mut c_void);
    CreateCoreWebView2EnvironmentWithOptions(a: *const u16, b: *const u16, o: *mut c_void, h: *mut c_void);
    GetAvailableCoreWebView2BrowserVersionString(a: *const u16, v: *mut *mut u16);
    GetAvailableCoreWebView2BrowserVersionStringWithOptions(a: *const u16, o: *mut c_void, v: *mut *mut u16);
}

enum Msg { Full, Quit }

fn main() {
    let el = EventLoopBuilder::<Msg>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title(AD)
        .with_inner_size(LogicalSize::new(1280.0, 720.0))
        .with_min_inner_size(LogicalSize::new(800.0, 500.0))
        .with_window_icon(Icon::from_rgba(RGBA.to_vec(), 64, 64).ok())
        .with_maximized(true)
        .build(&el)
        .expect("window");
    let proxy = el.create_proxy();
    let mut ctx = WebContext::new(Some(data_dir()));
    let view = WebViewBuilder::new_with_web_context(&mut ctx)
        .with_background_color((10, 12, 16, 255))
        .with_additional_browser_args("--autoplay-policy=no-user-gesture-required --force_high_performance_gpu")
        .with_browser_accelerator_keys(false)
        .with_devtools(false)
        .with_custom_protocol("oyun".into(), |_, _| {
            Response::builder()
                .header("Content-Type", "text/html; charset=utf-8")
                .header("Cache-Control", "no-store")
                .body(Cow::Borrowed(HTML))
                .unwrap()
        })
        .with_ipc_handler(move |r| match r.body().as_str() {
            "tamekran" => { let _ = proxy.send_event(Msg::Full); }
            "cikis" => { let _ = proxy.send_event(Msg::Quit); }
            _ => {}
        })
        .with_url("oyun://localhost/")
        .build(&window);
    let view = match view {
        Ok(v) => v,
        Err(e) => {
            say(&format!("Oyun penceresi açılamadı. Microsoft Edge WebView2 kurulu olmalı.\n\n{e}"));
            return;
        }
    };
    let _ = view.focus();
    el.run(move |ev, _, flow| {
        *flow = ControlFlow::Wait;
        let _keep = &view;
        match ev {
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } | Event::UserEvent(Msg::Quit) => *flow = ControlFlow::Exit,
            Event::WindowEvent { event: WindowEvent::Focused(true), .. } => { let _ = view.focus(); }
            Event::UserEvent(Msg::Full) => {
                let f = window.fullscreen().is_none().then(|| Fullscreen::Borderless(None));
                window.set_fullscreen(f);
            }
            _ => {}
        }
    });
}
