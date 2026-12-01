mod database;

use database::AppState;
use std::fs;
use std::path::Path;
use tauri::Manager;

const DATABASE_FILE: &str = "fanqie-ledger.db";
const LEGACY_DATA_DIRECTORY: &str = "com.blackhorse.ledger";
const LEGACY_DATABASE_FILE: &str = "black-horse-ledger.db";

fn migrate_legacy_database(data_dir: &Path, db_path: &Path) -> Result<bool, String> {
    if db_path.exists() {
        return Ok(false);
    }

    let parent = data_dir
        .parent()
        .ok_or_else(|| "无法确定旧账本所在目录".to_string())?;
    let legacy_dir = parent.join(LEGACY_DATA_DIRECTORY);
    let legacy_db = legacy_dir.join(LEGACY_DATABASE_FILE);
    if !legacy_db.is_file() {
        return Ok(false);
    }

    fs::create_dir_all(data_dir).map_err(|error| format!("无法创建新账本目录：{error}"))?;

    let files = [
        (
            legacy_dir.join(format!("{LEGACY_DATABASE_FILE}-wal")),
            data_dir.join(format!("{DATABASE_FILE}-wal")),
        ),
        (
            legacy_dir.join(format!("{LEGACY_DATABASE_FILE}-shm")),
            data_dir.join(format!("{DATABASE_FILE}-shm")),
        ),
        (legacy_db, db_path.to_path_buf()),
    ];
    let mut staged_files = Vec::new();

    for (source, destination) in files {
        if !source.is_file() {
            continue;
        }
        let temporary = destination.with_extension(format!(
            "{}.migration-tmp",
            destination
                .extension()
                .and_then(|extension| extension.to_str())
                .unwrap_or("db")
        ));
        let _ = fs::remove_file(&temporary);
        if let Err(error) = fs::copy(&source, &temporary) {
            for (temporary, _) in &staged_files {
                let _ = fs::remove_file(temporary);
            }
            return Err(format!("无法准备旧账本迁移：{error}"));
        }
        staged_files.push((temporary, destination));
    }

    // The main database is renamed last. If migration is interrupted, a missing
    // main database ensures the next launch retries the migration.
    for (temporary, destination) in staged_files {
        fs::rename(&temporary, &destination)
            .map_err(|error| format!("无法完成旧账本迁移：{error}"))?;
    }

    Ok(true)
}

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
            let db_path = data_dir.join(DATABASE_FILE);
            migrate_legacy_database(&data_dir, &db_path)?;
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

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temporary_root() -> std::path::PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system time should be valid")
            .as_nanos();
        std::env::temp_dir().join(format!("fanqie-ledger-migration-{nonce}"))
    }

    #[test]
    fn migrates_legacy_database_without_removing_it() {
        let root = temporary_root();
        let data_dir = root.join("com.fanqie.ledger");
        let legacy_dir = root.join(LEGACY_DATA_DIRECTORY);
        fs::create_dir_all(&legacy_dir).unwrap();
        let legacy_db = legacy_dir.join(LEGACY_DATABASE_FILE);
        let legacy_wal = legacy_dir.join(format!("{LEGACY_DATABASE_FILE}-wal"));
        fs::write(&legacy_db, b"legacy database").unwrap();
        fs::write(&legacy_wal, b"legacy wal").unwrap();

        let db_path = data_dir.join(DATABASE_FILE);
        assert!(migrate_legacy_database(&data_dir, &db_path).unwrap());
        assert_eq!(fs::read(&db_path).unwrap(), b"legacy database");
        assert_eq!(
            fs::read(data_dir.join(format!("{DATABASE_FILE}-wal"))).unwrap(),
            b"legacy wal"
        );
        assert!(legacy_db.exists());

        fs::write(&db_path, b"new database").unwrap();
        assert!(!migrate_legacy_database(&data_dir, &db_path).unwrap());
        assert_eq!(fs::read(&db_path).unwrap(), b"new database");

        fs::remove_dir_all(root).unwrap();
    }
}
