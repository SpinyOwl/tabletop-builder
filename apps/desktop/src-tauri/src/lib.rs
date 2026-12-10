mod fonts;
mod opens;

use std::path::Path;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // First: a second launch hands its files to this one and exits.
        .plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            opens::request_open(app, opens::paths_from_args(&args, Path::new(&cwd)));
            opens::focus_main(app);
        }))
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        // After fs: keeps folders picked in a dialog reachable after a restart.
        .plugin(tauri_plugin_persisted_scope::init())
        // Reopens the window where and as large as it was left.
        .plugin(tauri_plugin_window_state::Builder::default().build())
        // Updates from GitHub Releases (latest.json), signed with the release key.
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(opens::OpenRequests::default())
        .invoke_handler(tauri::generate_handler![
            opens::take_open_requests,
            fonts::system_font_families,
            fonts::system_font_face,
            fonts::system_font_file,
        ])
        .setup(|app| {
            let args: Vec<String> = std::env::args().collect();
            let paths = opens::paths_from_args(&args, &std::env::current_dir()?);
            opens::request_open(app.handle(), paths);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building Tabletop Builder")
        .run(|_app, _event| {
            // macOS hands double-clicked documents over as an event, not as arguments.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = _event {
                let paths = urls
                    .iter()
                    .filter_map(|url| url.to_file_path().ok())
                    .collect();
                opens::request_open(_app, paths);
            }
        });
}
