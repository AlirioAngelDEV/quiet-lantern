#![windows_subsystem = "windows"]
mod agenda;
mod timer;
use base64::prelude::*;
use serde_json::{Value, json};
use std::{
    fs,
    path::PathBuf,
    time::{Duration, Instant},
};
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Fullscreen, Theme, WindowBuilder},
};
use timer::Timer;
use wry::{WebContext, WebViewBuilder, WebViewBuilderExtWindows};

fn main() -> wry::Result<()> {
    let dir = PathBuf::from(
        std::env::var_os("LOCALAPPDATA").unwrap_or_else(|| std::env::temp_dir().into_os_string()),
    )
    .join(if cfg!(feature = "preview") {
        "EmberFocus-Preview"
    } else {
        "EmberFocus"
    });
    let _ = fs::create_dir_all(&dir);
    let path = dir.join("preferences.json");
    let book_path = dir.join("daybook.json");
    let mut book_warning = false;
    let language_path = dir.join("language.txt");
    let language = fs::read_to_string(&language_path).unwrap_or_default();
    let language = if language.trim() == "en" { "en" } else { "es" };
    let prefs: Value = fs::read(&path)
        .ok()
        .and_then(|v| serde_json::from_slice(&v).ok())
        .unwrap_or_default();
    let mut tasks = [String::new(), String::new()];
    let mut volume = prefs["volume"].as_u64().unwrap_or(55).min(100);
    let mut timer = Timer::default();
    for (i, s) in tasks.iter_mut().enumerate() {
        *s = prefs["tasks"][i]
            .as_str()
            .unwrap_or("")
            .chars()
            .take(80)
            .collect();
    }
    timer.command(
        &format!("break{}", prefs["rest"].as_u64().unwrap_or(5)),
        Duration::ZERO,
    );
    timer.command(
        &format!(
            "focus{}",
            prefs["focus"]
                .as_u64()
                .filter(|n| [10, 15, 25, 45].contains(n))
                .unwrap_or(25)
        ),
        Duration::ZERO,
    );
    let ev = EventLoopBuilder::<String>::with_user_event().build();
    let proxy = ev.create_proxy();
    let screen = ev.primary_monitor().unwrap();
    let size = screen.size().to_logical::<f64>(screen.scale_factor());
    let window = WindowBuilder::new()
        .with_title(if cfg!(feature = "preview") {
            "Quiet Lantern 0.4.0  ·  Preview 60x"
        } else {
            "Quiet Lantern 0.4.0"
        })
        .with_inner_size(LogicalSize::new(
            (size.width * 0.88).min(1160.),
            (size.height * 0.82).min(850.),
        ))
        .with_min_inner_size(LogicalSize::new(520., 525.))
        .with_theme(Some(Theme::Dark))
        .build(&ev)
        .unwrap();
    let html = include_str!("../ui/index.html")
        .replace("@LANG@", language)
        .replace("/*LOCALE*/", include_str!("../ui/locale.js"))
        .replace("/*LANGSTYLE*/", include_str!("../ui/locale.css"))
        .replace("<!--BOOK-->", include_str!("../ui/book.html"))
        .replace("/*BOOKSTYLE*/", include_str!("../ui/book.css"))
        .replace("/*AGENDA*/", include_str!("../ui/agenda.js"))
        .replace("/*BOOK*/", include_str!("../ui/book.js"))
        .replace(
            "@DESK@",
            &BASE64_STANDARD.encode(include_bytes!("../ui/desk.webp")),
        )
        .replace("/*STYLES*/", include_str!("../ui/style.css"))
        .replace("/*FOREST*/", include_str!("../ui/forest.js"))
        .replace("/*SOUND*/", include_str!("../../web/public/sound.js"))
        .replace("/*APP*/", include_str!("../ui/app.js"))
        .replace("/*MOTION*/", include_str!("../ui/motion.js"))
        .replace("/*PERFORMER*/", include_str!("../ui/performer.js"))
        .replace("/*DIRECTOR*/", include_str!("../ui/director.js"))
        .replace(
            "@LANTERN@",
            &BASE64_STANDARD.encode(include_bytes!("../ui/lantern.webp")),
        )
        .replace(
            "@AWAKE@",
            &BASE64_STANDARD.encode(include_bytes!("../ui/awake.webp")),
        )
        .replace(
            "@ASLEEP@",
            &BASE64_STANDARD.encode(include_bytes!("../ui/asleep.webp")),
        )
        .replace(
            "@PIANO@",
            &BASE64_STANDARD.encode(include_bytes!(concat!(env!("OUT_DIR"), "/piano.wav"))),
        );
    let mut ctx = WebContext::new(Some(dir.join("WebView")));
    let view = WebViewBuilder::new_with_web_context(&mut ctx)
        .with_background_color((16, 16, 33, 255))
        .with_autoplay(true)
        .with_browser_accelerator_keys(false)
        .with_hotkeys_zoom(false)
        .with_devtools(false)
        .with_default_context_menus(false)
        .with_general_autofill_enabled(false)
        .with_navigation_handler(|url| url == "about:blank" || url.starts_with("data:text/html"))
        .with_ipc_handler(move |req| {
            let _ = proxy.send_event(req.into_body());
        })
        .with_html(html)
        .build(&window)?;
    let start = Instant::now();
    let mut last = u64::MAX;
    let mut warning = false;
    ev.run(move|e,_,flow|{
        let _keep=&ctx;
        let now = start.elapsed() * if cfg!(feature="preview") { 60 } else { 1 };
        let done=timer.tick(now);
        let mut refresh=done;
        let mut init=false;
        let mut persist=false;
        let mut language_warning=false;
        match e {
            Event::WindowEvent{event:WindowEvent::CloseRequested,..}=>{*flow=ControlFlow::Exit;return;},
            Event::UserEvent(msg)=>{
                refresh=true;
                match msg.as_str(){
                    "init"=>init=true,
                    "lang:es" | "lang:en"=>{
                        language_warning=fs::write(&language_path,&msg[5..]).is_err();
                    },
                    s if s.starts_with("agenda:")=>{
                        book_warning=agenda::save(&book_path,&s[7..]).is_err();
                    },
                    "full" => {
                        let mode = if window.fullscreen().is_some() {
                            None
                        } else {
                            Some(Fullscreen::Borderless(None))
                        };
                        window.set_fullscreen(mode);
                    }
                    "exitFull"=>window.set_fullscreen(None),
                    "audio:rain" | "audio:fire" | "audio:forest" => {
                        let kind=&msg[6..];
                        let clip: &[u8]=match kind {
                            "rain"=>include_bytes!("../../web/public/rain.ogg"),
                            "fire"=>include_bytes!("../../web/public/fire.ogg"),
                            "forest"=>include_bytes!("../../web/public/forest.ogg"),
                            _=>unreachable!(),
                        };
                        let encoded=BASE64_STANDARD.encode(clip);
                        let script=format!(
                            "window.resolveDesktopClip?.({},{})",
                            json!(kind),json!(encoded)
                        );
                        let _=view.evaluate_script(&script);
                    },
                    s if s.starts_with("vol:")=>{
                        if let Ok(n)=s[4..].parse::<u64>(){volume=n.min(100);persist=true;}
                    },
                    s if s.starts_with("tasks:")=>{
                        if let Ok(pair)=serde_json::from_str::<[String;2]>(&s[6..]){
                            tasks=pair.map(|s|s.chars().take(80).collect());
                            persist=true;
                        }
                    },
                    cmd if !done=>{
                        let old=(timer.focus,timer.pause);
                        timer.command(cmd,now);
                        persist=old!=(timer.focus,timer.pause);
                    },
                    _=>()
                }
            },
            _=>()
        }
        if persist{
            let value=json!({"tasks":tasks,"focus":timer.focus,"rest":timer.pause,"volume":volume});
            warning=fs::write(&path,value.to_string()).is_err();
        }
        let seconds=timer.seconds(now);
        if refresh || seconds!=last {
            last=seconds;
            let book=if init {agenda::load(&book_path)} else {Ok(Value::Null)};
            let model=json!({"seconds":seconds,"progress":timer.progress(now),"rest":timer.rest,"phase":timer.phase,
                "languageWarning":language_warning,
                "agenda":book.as_ref().ok(),"agendaError":book.is_err(),"agendaWarning":book_warning,
                "count":timer.count,"focus":timer.focus,"pause":timer.pause,"alarm":done,
                "full":window.fullscreen().is_some(),"volume":volume,"warning":warning,
                "tasks":if init {Some(&tasks)}else{None}});
            let _=view.evaluate_script(&format!("window.paint?.({model})"));
        }
        *flow=if timer.phase=="running" {
            ControlFlow::WaitUntil(Instant::now()+Duration::from_millis(100))
        } else {
            ControlFlow::Wait
        };
    })
}
