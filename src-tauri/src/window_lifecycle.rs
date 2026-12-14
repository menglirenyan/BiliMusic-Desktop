use tauri_plugin_store::StoreExt;

#[cfg(any(target_os = "windows", test))]
const AUTOSTART_VALUE_NAME: &str = "BiliMusic";

#[cfg(any(desktop, test))]
#[derive(Debug, PartialEq)]
enum CloseAction {
    Hide,
    Exit,
}

#[cfg(any(desktop, test))]
fn close_action(mac: bool, to_tray: bool, tray_available: bool) -> CloseAction {
    if mac || (to_tray && tray_available) {
        CloseAction::Hide
    } else {
        CloseAction::Exit
    }
}

fn default_close_to_tray() -> bool {
    cfg!(target_os = "windows")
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
        .unwrap_or_else(default_close_to_tray))
}

#[tauri::command]
#[cfg_attr(all(test, desktop), specta::specta)]
pub fn window_start_minimized(
    app: tauri::AppHandle,
    enabled: Option<bool>,
) -> Result<bool, String> {
    let store = app.store("settings.json").map_err(|e| e.to_string())?;
    let previous = store
        .get("startMinimizedToTray")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    if let Some(enabled) = enabled {
        #[cfg(target_os = "windows")]
        let synced_autostart = if windows_autostart::is_enabled()? {
            windows_autostart::set_enabled(true, enabled)?;
            true
        } else {
            false
        };
        store.set("startMinimizedToTray", serde_json::json!(enabled));
        if let Err(err) = store.save() {
            store.set("startMinimizedToTray", serde_json::json!(previous));
            #[cfg(target_os = "windows")]
            if synced_autostart {
                if let Err(rollback_err) = windows_autostart::set_enabled(true, previous) {
                    return Err(format!(
                        "保存静默启动设置失败：{err}；回滚开机自启失败：{rollback_err}"
                    ));
                }
            }
            return Err(err.to_string());
        }
        return Ok(enabled);
    }
    Ok(previous)
}

#[tauri::command]
#[cfg_attr(all(test, desktop), specta::specta)]
pub fn window_autostart(app: tauri::AppHandle, enabled: Option<bool>) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(target) = enabled {
            let silent = window_start_minimized(app, None).unwrap_or(false);
            windows_autostart::set_enabled(target, silent)?;
            return Ok(target);
        }
        windows_autostart::is_enabled()
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app, enabled);
        Ok(false)
    }
}

#[cfg(any(target_os = "windows", test))]
fn format_autostart_command(exe_path: &str, silent: bool) -> String {
    let escaped = exe_path.replace('"', "");
    if silent {
        format!("\"{escaped}\" --minimized")
    } else {
        format!("\"{escaped}\"")
    }
}

#[cfg(any(target_os = "windows", test))]
fn extract_command_executable(command: &str) -> Option<&str> {
    let trimmed = command.trim();
    if trimmed.is_empty() {
        return None;
    }
    if let Some(rest) = trimmed.strip_prefix('"') {
        let end = rest.find('"')?;
        let exe = rest[..end].trim();
        return (!exe.is_empty()).then_some(exe);
    }
    let exe = trimmed.split_whitespace().next()?;
    (!exe.is_empty()).then_some(exe)
}

#[cfg(any(target_os = "windows", test))]
fn normalize_windows_exe_path(path: &str) -> String {
    let stripped = path.trim().strip_prefix(r"\\?\").unwrap_or(path.trim());
    stripped.replace('/', r"\")
}

#[cfg(any(target_os = "windows", test))]
fn autostart_matches_exe(command: &str, current_exe: &str) -> bool {
    let Some(target) = extract_command_executable(command) else {
        return false;
    };
    normalize_windows_exe_path(target)
        .eq_ignore_ascii_case(&normalize_windows_exe_path(current_exe))
}

#[cfg(target_os = "windows")]
mod windows_autostart {
    use super::{AUTOSTART_VALUE_NAME, autostart_matches_exe, format_autostart_command};
    use std::io::ErrorKind;
    use winreg::{RegKey, enums::HKEY_CURRENT_USER};

    const RUN_KEY_PATH: &str = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";

    fn current_exe_string() -> Result<String, String> {
        let exe = std::env::current_exe().map_err(|err| format!("获取应用路径失败：{err}"))?;
        exe.to_str()
            .map(ToOwned::to_owned)
            .ok_or_else(|| "应用路径包含无法编码的字符".to_owned())
    }

    pub fn is_enabled() -> Result<bool, String> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let run_key = match hkcu.open_subkey(RUN_KEY_PATH) {
            Ok(key) => key,
            Err(err) if err.kind() == ErrorKind::NotFound => return Ok(false),
            Err(err) => return Err(format!("读取开机自启注册表失败：{err}")),
        };
        let exe_str = current_exe_string()?;
        match run_key.get_value::<String, _>(AUTOSTART_VALUE_NAME) {
            Ok(value) => Ok(autostart_matches_exe(&value, &exe_str)),
            Err(err) if err.kind() == ErrorKind::NotFound => Ok(false),
            Err(err) => Err(format!("读取开机自启设置失败：{err}")),
        }
    }

    pub fn set_enabled(enabled: bool, silent: bool) -> Result<(), String> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let (run_key, _) = hkcu
            .create_subkey(RUN_KEY_PATH)
            .map_err(|err| format!("打开系统自启注册表失败：{err}"))?;
        let exe_str = current_exe_string()?;
        if enabled {
            let cmd = format_autostart_command(&exe_str, silent);
            run_key
                .set_value(AUTOSTART_VALUE_NAME, &cmd)
                .map_err(|err| format!("写入开机自启失败：{err}"))?;
        } else {
            match run_key.get_value::<String, _>(AUTOSTART_VALUE_NAME) {
                Ok(existing) if autostart_matches_exe(&existing, &exe_str) => {
                    match run_key.delete_value(AUTOSTART_VALUE_NAME) {
                        Ok(()) => {}
                        Err(err) if err.kind() == ErrorKind::NotFound => {}
                        Err(err) => return Err(format!("关闭开机自启失败：{err}")),
                    }
                }
                Ok(_) => {}
                Err(err) if err.kind() == ErrorKind::NotFound => {}
                Err(err) => return Err(format!("读取开机自启设置失败：{err}")),
            }
        }
        Ok(())
    }
}

#[cfg(any(desktop, test))]
pub fn is_silent_launch_args<I, S>(args: I) -> bool
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    args.into_iter()
        .any(|arg| matches!(arg.as_ref(), "--minimized" | "--silent" | "--tray"))
}

#[cfg(any(desktop, test))]
fn should_start_minimized<I, S>(args: I, setting_enabled: bool) -> bool
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    setting_enabled || is_silent_launch_args(args)
}

#[cfg(any(desktop, test))]
fn should_show_on_startup<I, S>(args: I, setting_enabled: bool, tray_available: bool) -> bool
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    !tray_available || !should_start_minimized(args, setting_enabled)
}

#[cfg(desktop)]
pub fn apply_startup_visibility(app: &tauri::AppHandle, tray_available: bool) {
    let setting = window_start_minimized(app.clone(), None).unwrap_or(false);
    if should_show_on_startup(std::env::args().skip(1), setting, tray_available) {
        crate::show_main_window(app);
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
        window_close_to_tray(app.clone(), None).unwrap_or_else(|_| default_close_to_tray()),
        crate::tray_player::is_available(),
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
    fn close_action_never_hides_to_unavailable_tray_and_mac_never_quits() {
        assert_eq!(close_action(false, false, true), CloseAction::Exit);
        assert_eq!(close_action(false, true, true), CloseAction::Hide);
        assert_eq!(close_action(false, true, false), CloseAction::Exit);
        assert_eq!(close_action(true, false, false), CloseAction::Hide);
        assert_eq!(close_action(true, true, true), CloseAction::Hide);
    }

    #[test]
    fn startup_visibility_forces_show_when_tray_unavailable_and_honors_silent_flags() {
        assert!(should_show_on_startup(Vec::<&str>::new(), false, true));
        assert!(!should_show_on_startup(Vec::<&str>::new(), true, true));
        assert!(!should_show_on_startup(["--minimized"], false, true));
        assert!(!should_show_on_startup(["--silent"], false, true));
        assert!(!should_show_on_startup(["--tray"], false, true));
        assert!(should_show_on_startup(["--other"], false, true));
        // When tray fails to initialize, always show main window even if silent requested.
        assert!(should_show_on_startup(["--minimized"], true, false));
        assert!(should_show_on_startup(Vec::<&str>::new(), true, false));
    }

    #[test]
    fn autostart_command_quotes_paths_and_appends_minimized_when_silent() {
        assert_eq!(
            format_autostart_command(r"C:\Program Files\BiliMusic\bilimusic-desktop.exe", false),
            r#""C:\Program Files\BiliMusic\bilimusic-desktop.exe""#
        );
        assert_eq!(
            format_autostart_command(r"C:\Program Files\BiliMusic\bilimusic-desktop.exe", true),
            r#""C:\Program Files\BiliMusic\bilimusic-desktop.exe" --minimized"#
        );
    }

    #[test]
    fn autostart_matcher_validates_current_executable_and_ignores_other_instances() {
        let current = r"E:\Download\BiliMusic\bilimusic-desktop.exe";
        assert!(autostart_matches_exe(
            r#""E:\Download\BiliMusic\bilimusic-desktop.exe""#,
            current
        ));
        assert!(autostart_matches_exe(
            r#""e:\download\bilimusic\bilimusic-desktop.exe" --minimized"#,
            current
        ));
        assert!(autostart_matches_exe(
            r#""E:/Download/BiliMusic/bilimusic-desktop.exe" --minimized"#,
            r"\\?\E:\Download\BiliMusic\bilimusic-desktop.exe"
        ));
        assert!(!autostart_matches_exe(
            r#""D:\Other\BiliMusic\bilimusic-desktop.exe" --minimized"#,
            current
        ));
        assert!(!autostart_matches_exe("", current));
        assert!(!autostart_matches_exe(r#""unclosed"#, current));
    }
}
