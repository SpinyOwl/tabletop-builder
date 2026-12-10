//! Files and folders the OS asks the app to open: launch arguments, a second
//! launch (forwarded by the single-instance plugin) and, on macOS, opened
//! documents. Paths are queued for the webview, which takes them with
//! `take_open_requests` after the `open-requests` event.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_fs::FsExt;

const EVENT: &str = "open-requests";

#[derive(Default)]
pub struct OpenRequests(Mutex<Vec<String>>);

/// Arguments after the program name that name an existing file or folder.
pub fn paths_from_args(args: &[String], cwd: &Path) -> Vec<PathBuf> {
    args.iter()
        .skip(1)
        .filter(|arg| !arg.starts_with('-'))
        .map(|arg| cwd.join(arg))
        .filter(|path| path.exists())
        .collect()
}

/// Lets the webview reach each path, queues it and tells the webview.
pub fn request_open(app: &AppHandle, paths: Vec<PathBuf>) {
    if paths.is_empty() {
        return;
    }
    let state = app.state::<OpenRequests>();
    let mut queue = state.0.lock().expect("open requests lock");
    for path in paths {
        allow(app, &path);
        queue.push(path.to_string_lossy().into_owned());
    }
    drop(queue);
    // No listener yet at start-up: the webview takes the queue when it subscribes.
    let _ = app.emit(EVENT, ());
}

/// A folder is reachable as a whole; a project file, plus the folder next
/// to it named after it, where the app offers to unpack it.
fn allow(app: &AppHandle, path: &Path) {
    let scope = app.fs_scope();
    if path.is_dir() {
        let _ = scope.allow_directory(path, true);
        return;
    }
    let _ = scope.allow_file(path);
    if let (Some(parent), Some(stem)) = (path.parent(), path.file_stem()) {
        let _ = scope.allow_directory(parent.join(stem), true);
    }
}

#[tauri::command]
pub fn take_open_requests(state: State<'_, OpenRequests>) -> Vec<String> {
    std::mem::take(&mut *state.0.lock().expect("open requests lock"))
}

/// Brings the main window to the front, e.g. when a second launch hands over a file.
pub fn focus_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_existing_paths_and_skips_flags() {
        let dir = std::env::temp_dir();
        let args = vec![
            "tabletop-builder".to_string(),
            "--flag".to_string(),
            ".".to_string(),
            "no-such-file.ttb".to_string(),
        ];
        assert_eq!(paths_from_args(&args, &dir), vec![dir.join(".")]);
    }
}
