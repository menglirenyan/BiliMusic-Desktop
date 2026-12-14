use tauri_plugin_store::StoreExt;

#[cfg(any(desktop, test))]
#[derive(Debug, PartialEq)]
enum CloseAction {
    Hide,
    Exit,
}
#[cfg(any(desktop, test))]
fn close_action(mac: bool, to_tray: bool) -> CloseAction {
    if mac || to_tray {
        CloseAction::Hide
    } else {
        CloseAction::Exit
    }
}

#[tauri::command]
#[cfg_attr(all(test, desktop), specta::specta)]
pub fn window_close_to_tray(app: tauri::AppHandle, enabled: Option<bool>) -> Result<bool, String> {
    let store = app.store("settings.json").map_err(|e| e.to_string())?;
    if let Some(enabled) = enabled {
        store.set("closeToTray", serde_json::json!(enabled));
        store.save().map_err(|e| e.to_string())?;
    }
    Ok(store
        .get("closeToTray")
        .and_then(|v| v.as_bool())
        .unwrap_or(true))
}

#[tauri::command]
#[cfg_attr(all(test, desktop), specta::specta)]
pub fn window_start_minimized(app: tauri::AppHandle, enabled: Option<bool>) -> Result<bool, String> {
    let store = app.store("settings.json").map_err(|e| e.to_string())?;
    if let Some(enabled) = enabled {
        store.set("startMinimizedToTray", serde_json::json!(enabled));
        store.save().map_err(|e| e.to_string())?;
    }
    Ok(store
        .get("startMinimizedToTray")
        .and_then(|v| v.as_bool())
        .unwrap_or(false))
}

#[cfg(any(desktop, test))]
fn should_start_minimized<I, S>(args: I, setting_enabled: bool) -> bool
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    setting_enabled
        || args
            .into_iter()
            .any(|arg| matches!(arg.as_ref(), "--minimized" | "--silent" | "--tray"))
}

#[cfg(desktop)]
pub fn apply_startup_visibility(app: &tauri::AppHandle) {
    use tauri::Manager;
    let setting = window_start_minimized(app.clone(), None).unwrap_or(false);
    if should_start_minimized(std::env::args().skip(1), setting) {
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.hide();
        }
    }
}

#[cfg(desktop)]
pub fn close_main(window: &tauri::Window) {
    use tauri::Manager;
    use tauri_plugin_window_state::{AppHandleExt, StateFlags};
    let app = window.app_handle();
    let _ = app.save_window_state(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED);
    let hide = close_action(
        cfg!(target_os = "macos"),
        window_close_to_tray(app.clone(), None).unwrap_or(true),
    );
    if hide == CloseAction::Hide {
        let _ = window.hide();
    } else {
        app.exit(0);
    }
}

#[cfg(target_os = "macos")]
pub fn set_corner_radius(window: &tauri::WebviewWindow, radius: Option<f64>) -> tauri::Result<()> {
    use objc2::{
        class, msg_send,
        runtime::{AnyObject, Bool},
    };
    window.set_background_color(radius.map(|_| tauri::window::Color(0, 0, 0, 0)))?;
    window.with_webview(move |webview| unsafe {
        let native = webview.ns_window() as *mut AnyObject;
        let rounded = radius.is_some();
        let color: *mut AnyObject = if rounded {
            msg_send![class!(NSColor), clearColor]
        } else {
            msg_send![class!(NSColor), windowBackgroundColor]
        };
        let _: () = msg_send![native, setOpaque: Bool::new(!rounded)];
        let _: () = msg_send![native, setBackgroundColor: color];
        let view: *mut AnyObject = msg_send![native, contentView];
        let _: () = msg_send![view, setWantsLayer: Bool::YES];
        let layer: *mut AnyObject = msg_send![view, layer];
        if !layer.is_null() {
            let _: () = msg_send![layer, setCornerRadius: radius.unwrap_or_default()];
            let _: () = msg_send![layer, setMasksToBounds: Bool::new(rounded)];
        }
        let _: () = msg_send![native, invalidateShadow];
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn windows_quits_by_default_and_mac_close_never_means_quit() {
        assert_eq!(close_action(false, false), CloseAction::Exit);
        assert_eq!(close_action(false, true), CloseAction::Hide);
        assert_eq!(close_action(true, false), CloseAction::Hide);
        assert_eq!(close_action(true, true), CloseAction::Hide);
    }

    #[test]
    fn silent_startup_respects_setting_and_cli_flags() {
        assert!(!should_start_minimized(Vec::<&str>::new(), false));
        assert!(should_start_minimized(Vec::<&str>::new(), true));
        assert!(should_start_minimized(["--minimized"], false));
        assert!(should_start_minimized(["--silent"], false));
        assert!(should_start_minimized(["--tray"], false));
        assert!(!should_start_minimized(["--other"], false));
    }
}
