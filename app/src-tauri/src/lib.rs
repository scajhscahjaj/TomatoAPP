mod database;

use database::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|error| format!("无法找到应用数据目录：{error}"))?;
            std::fs::create_dir_all(&data_dir)?;
            let db_path = data_dir.join("black-horse-ledger.db");
            database::initialize(&db_path)
                .map_err(|error| format!("无法初始化本地账本：{error}"))?;
            app.manage(AppState { db_path });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            database::get_categories,
            database::create_category,
            database::rename_category,
            database::delete_category,
            database::list_expenses,
            database::create_expense,
            database::update_expense,
            database::delete_expense,
            database::get_data_info,
            database::export_csv,
            database::export_backup,
            database::import_backup,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
