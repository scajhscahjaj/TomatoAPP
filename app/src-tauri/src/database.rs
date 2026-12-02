use chrono::{NaiveDateTime, Utc};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tauri::State;
use uuid::Uuid;

const MAX_AMOUNT_CENTS: i64 = 999_999_999;

const DEFAULT_CATEGORIES: &[(&str, Option<&str>, &str, &str, i64)] = &[
    ("food", None, "餐饮", "utensils", 10),
    ("food.breakfast", Some("food"), "早餐", "utensils", 11),
    ("food.lunch", Some("food"), "午餐", "utensils", 12),
    ("food.dinner", Some("food"), "晚餐", "utensils", 13),
    ("food.delivery", Some("food"), "外卖", "utensils", 14),
    ("food.snack", Some("food"), "零食饮料", "cup", 15),
    ("food.gathering", Some("food"), "聚餐", "utensils", 16),
    ("transport", None, "交通", "car", 20),
    (
        "transport.transit",
        Some("transport"),
        "公交地铁",
        "train",
        21,
    ),
    ("transport.taxi", Some("transport"), "打车", "car", 22),
    ("transport.rail", Some("transport"), "火车高铁", "train", 23),
    ("transport.flight", Some("transport"), "飞机", "plane", 24),
    ("transport.fuel", Some("transport"), "加油", "fuel", 25),
    ("transport.parking", Some("transport"), "停车", "car", 26),
    (
        "transport.maintenance",
        Some("transport"),
        "车辆保养",
        "wrench",
        27,
    ),
    ("housing", None, "居住", "home", 30),
    ("housing.rent", Some("housing"), "房租", "home", 31),
    ("housing.mortgage", Some("housing"), "房贷", "home", 32),
    ("housing.management", Some("housing"), "物业", "home", 33),
    ("housing.utilities", Some("housing"), "水电燃气", "bolt", 34),
    ("housing.internet", Some("housing"), "宽带", "wifi", 35),
    ("housing.supplies", Some("housing"), "家居用品", "sofa", 36),
    ("housing.repair", Some("housing"), "房屋维修", "wrench", 37),
    ("shopping", None, "购物", "bag", 40),
    ("shopping.daily", Some("shopping"), "日用百货", "basket", 41),
    (
        "shopping.clothes",
        Some("shopping"),
        "服饰鞋包",
        "shirt",
        42,
    ),
    (
        "shopping.digital",
        Some("shopping"),
        "数码电器",
        "device",
        43,
    ),
    (
        "shopping.beauty",
        Some("shopping"),
        "美妆个护",
        "sparkles",
        44,
    ),
    ("shopping.baby", Some("shopping"), "母婴用品", "heart", 45),
    ("services", None, "生活服务", "sparkles", 50),
    ("services.phone", Some("services"), "通信", "phone", 51),
    (
        "services.housekeeping",
        Some("services"),
        "家政",
        "home",
        52,
    ),
    ("services.haircut", Some("services"), "理发", "scissors", 53),
    ("services.pet", Some("services"), "宠物", "paw", 54),
    ("services.delivery", Some("services"), "快递", "package", 55),
    ("services.laundry", Some("services"), "洗衣", "shirt", 56),
    ("leisure", None, "娱乐旅行", "gamepad", 60),
    ("leisure.movie", Some("leisure"), "电影演出", "ticket", 61),
    ("leisure.game", Some("leisure"), "游戏", "gamepad", 62),
    (
        "leisure.subscription",
        Some("leisure"),
        "会员订阅",
        "play",
        63,
    ),
    (
        "leisure.sports",
        Some("leisure"),
        "运动休闲",
        "activity",
        64,
    ),
    ("leisure.travel", Some("leisure"), "旅游度假", "plane", 65),
    (
        "leisure.attraction",
        Some("leisure"),
        "景点门票",
        "ticket",
        66,
    ),
    ("health", None, "医疗健康", "heart", 70),
    ("health.clinic", Some("health"), "门诊", "medical", 71),
    ("health.medicine", Some("health"), "药品", "pill", 72),
    ("health.checkup", Some("health"), "体检", "medical", 73),
    ("health.dental", Some("health"), "牙科", "medical", 74),
    ("health.fitness", Some("health"), "健身", "activity", 75),
    ("health.device", Some("health"), "医疗器械", "device", 76),
    ("education", None, "教育学习", "book", 80),
    ("education.books", Some("education"), "书籍", "book", 81),
    (
        "education.course",
        Some("education"),
        "课程培训",
        "school",
        82,
    ),
    ("education.exam", Some("education"), "考试认证", "award", 83),
    (
        "education.stationery",
        Some("education"),
        "文具工具",
        "edit",
        84,
    ),
    ("family", None, "人情与家庭", "gift", 90),
    ("family.redpacket", Some("family"), "红包礼金", "gift", 91),
    ("family.gift", Some("family"), "礼物", "gift", 92),
    ("family.treat", Some("family"), "请客", "utensils", 93),
    ("family.parents", Some("family"), "孝亲", "heart", 94),
    ("family.children", Some("family"), "子女养育", "baby", 95),
    ("family.shared", Some("family"), "家庭共同支出", "home", 96),
    ("finance", None, "金融保险", "wallet", 100),
    ("finance.insurance", Some("finance"), "保险", "shield", 101),
    ("finance.fee", Some("finance"), "手续费", "receipt", 102),
    ("finance.interest", Some("finance"), "利息", "trend", 103),
    ("finance.tax", Some("finance"), "税费", "receipt", 104),
    ("finance.other", Some("finance"), "其他金融", "wallet", 105),
    ("other", None, "其他", "more", 110),
    ("other.expense", Some("other"), "其他支出", "more", 111),
    (
        "other.uncategorized",
        Some("other"),
        "未分类",
        "question",
        112,
    ),
];

#[derive(Debug, Clone)]
pub struct AppState {
    pub db_path: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Category {
    pub id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub icon: String,
    pub sort_order: i64,
    pub is_system: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Expense {
    pub id: String,
    pub amount_cents: i64,
    pub currency_code: String,
    pub occurred_at: String,
    pub primary_category_id: String,
    pub secondary_category_id: String,
    pub primary_category_name: String,
    pub secondary_category_name: String,
    pub primary_icon: String,
    pub secondary_icon: String,
    pub note: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExpenseInput {
    pub amount_cents: i64,
    pub occurred_at: String,
    pub primary_category_id: String,
    pub secondary_category_id: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CategoryCreateInput {
    pub name: String,
    pub parent_id: Option<String>,
    #[serde(default)]
    pub child_name: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataInfo {
    pub data_dir: String,
    pub database_path: String,
    pub expense_count: i64,
    pub category_count: i64,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BackupFile {
    version: u32,
    exported_at: String,
    categories: Vec<Category>,
    expenses: Vec<Expense>,
}

fn open_connection(path: &Path) -> Result<Connection, String> {
    let connection =
        Connection::open(path).map_err(|error| format!("无法打开本地账本：{error}"))?;
    connection
        .execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")
        .map_err(|error| format!("无法启用账本保护：{error}"))?;
    Ok(connection)
}

pub fn initialize(path: &Path) -> Result<(), String> {
    let mut connection = open_connection(path)?;
    initialize_connection(&mut connection)
}

fn initialize_connection(connection: &mut Connection) -> Result<(), String> {
    let transaction = connection
        .transaction()
        .map_err(|error| format!("无法开始初始化账本：{error}"))?;

    transaction
        .execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY,
                parent_id TEXT,
                name TEXT NOT NULL,
                icon TEXT NOT NULL,
                sort_order INTEGER NOT NULL,
                is_system INTEGER NOT NULL DEFAULT 1,
                FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE RESTRICT
            );

            CREATE TABLE IF NOT EXISTS expenses (
                id TEXT PRIMARY KEY,
                amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
                currency_code TEXT NOT NULL DEFAULT 'CNY',
                occurred_at TEXT NOT NULL,
                primary_category_id TEXT NOT NULL,
                secondary_category_id TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (primary_category_id) REFERENCES categories(id) ON DELETE RESTRICT,
                FOREIGN KEY (secondary_category_id) REFERENCES categories(id) ON DELETE RESTRICT
            );

            CREATE INDEX IF NOT EXISTS idx_expenses_occurred_at
                ON expenses(occurred_at);
            CREATE INDEX IF NOT EXISTS idx_expenses_primary_category
                ON expenses(primary_category_id);
            CREATE INDEX IF NOT EXISTS idx_expenses_secondary_category
                ON expenses(secondary_category_id);
            PRAGMA user_version = 1;
            "#,
        )
        .map_err(|error| format!("无法创建账本数据表：{error}"))?;

    for (id, parent_id, name, icon, sort_order) in DEFAULT_CATEGORIES {
        transaction
            .execute(
                "INSERT OR IGNORE INTO categories
                 (id, parent_id, name, icon, sort_order, is_system)
                 VALUES (?1, ?2, ?3, ?4, ?5, 1)",
                params![id, parent_id, name, icon, sort_order],
            )
            .map_err(|error| format!("无法准备默认分类：{error}"))?;
    }

    transaction
        .commit()
        .map_err(|error| format!("无法保存账本初始化结果：{error}"))
}

fn query_categories(connection: &Connection) -> Result<Vec<Category>, String> {
    let mut statement = connection
        .prepare(
            "SELECT id, parent_id, name, icon, sort_order, is_system
             FROM categories
             ORDER BY sort_order ASC, name ASC",
        )
        .map_err(|error| format!("无法读取分类：{error}"))?;
    let rows = statement
        .query_map([], |row| {
            Ok(Category {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                icon: row.get(3)?,
                sort_order: row.get(4)?,
                is_system: row.get::<_, i64>(5)? == 1,
            })
        })
        .map_err(|error| format!("无法读取分类：{error}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| format!("分类数据格式有误：{error}"))
}

fn query_category_by_id(connection: &Connection, id: &str) -> Result<Option<Category>, String> {
    connection
        .query_row(
            "SELECT id, parent_id, name, icon, sort_order, is_system
             FROM categories
             WHERE id = ?1",
            params![id],
            |row| {
                Ok(Category {
                    id: row.get(0)?,
                    parent_id: row.get(1)?,
                    name: row.get(2)?,
                    icon: row.get(3)?,
                    sort_order: row.get(4)?,
                    is_system: row.get::<_, i64>(5)? == 1,
                })
            },
        )
        .optional()
        .map_err(|error| format!("无法读取分类：{error}"))
}

fn normalized_category_name(value: &str) -> Result<String, String> {
    let name = value.trim();
    if name.is_empty() {
        return Err("分类名称不能为空".to_string());
    }
    if name.chars().count() > 20 {
        return Err("分类名称不能超过 20 个字".to_string());
    }
    if name.chars().any(char::is_control) {
        return Err("分类名称不能包含换行等控制字符".to_string());
    }
    Ok(name.to_string())
}

fn category_name_exists(
    connection: &Connection,
    parent_id: Option<&str>,
    name: &str,
    excluded_id: Option<&str>,
) -> Result<bool, String> {
    connection
        .query_row(
            "SELECT EXISTS(
                SELECT 1
                FROM categories
                WHERE parent_id IS ?1
                  AND name = ?2
                  AND (?3 IS NULL OR id <> ?3)
             )",
            params![parent_id, name, excluded_id],
            |row| row.get(0),
        )
        .map_err(|error| format!("无法检查分类名称：{error}"))
}

fn create_category_in_connection(
    connection: &mut Connection,
    input: &CategoryCreateInput,
) -> Result<Category, String> {
    let transaction = connection
        .transaction()
        .map_err(|error| format!("无法开始新增分类：{error}"))?;

    let category = if let Some(parent_id) = input.parent_id.as_deref() {
        let parent_parent: Option<Option<String>> = transaction
            .query_row(
                "SELECT parent_id FROM categories WHERE id = ?1",
                params![parent_id],
                |row| row.get(0),
            )
            .optional()
            .map_err(|error| format!("无法检查一级分类：{error}"))?;

        match parent_parent {
            None => return Err("所选一级分类不存在".to_string()),
            Some(Some(_)) => return Err("只能在所选一级分类下新增二级分类".to_string()),
            Some(None) => {}
        }

        let name = normalized_category_name(&input.name)?;
        if category_name_exists(&transaction, Some(parent_id), &name, None)? {
            return Err("同一上级分类下已存在同名分类".to_string());
        }

        let sort_order: i64 = transaction
            .query_row(
                "SELECT COALESCE(MAX(sort_order), 0) + 1
                 FROM categories
                 WHERE parent_id = ?1",
                params![parent_id],
                |row| row.get(0),
            )
            .map_err(|error| format!("无法确定分类顺序：{error}"))?;
        let id = format!("user.{}", Uuid::new_v4());
        transaction
            .execute(
                "INSERT INTO categories
                 (id, parent_id, name, icon, sort_order, is_system)
                 VALUES (?1, ?2, ?3, 'more', ?4, 0)",
                params![id, parent_id, name, sort_order],
            )
            .map_err(|error| format!("无法新增二级分类：{error}"))?;

        Category {
            id,
            parent_id: Some(parent_id.to_string()),
            name,
            icon: "more".to_string(),
            sort_order,
            is_system: false,
        }
    } else {
        let name = normalized_category_name(&input.name)?;
        let child_name = match input.child_name.as_deref() {
            Some(value) => normalized_category_name(value)?,
            None => return Err("新增一级大类时必须同时创建第一个二级小类".to_string()),
        };
        if category_name_exists(&transaction, None, &name, None)? {
            return Err("已存在同名一级分类".to_string());
        }

        let sort_order: i64 = transaction
            .query_row(
                "SELECT COALESCE(MAX(sort_order), 0) + 10
                 FROM categories
                 WHERE parent_id IS NULL",
                [],
                |row| row.get(0),
            )
            .map_err(|error| format!("无法确定一级分类顺序：{error}"))?;
        let id = format!("user.{}", Uuid::new_v4());
        let child_id = format!("user.{}", Uuid::new_v4());
        transaction
            .execute(
                "INSERT INTO categories
                 (id, parent_id, name, icon, sort_order, is_system)
                 VALUES (?1, NULL, ?2, 'more', ?3, 0)",
                params![id, name, sort_order],
            )
            .map_err(|error| format!("无法新增一级分类：{error}"))?;
        transaction
            .execute(
                "INSERT INTO categories
                 (id, parent_id, name, icon, sort_order, is_system)
                 VALUES (?1, ?2, ?3, 'more', ?4, 0)",
                params![child_id, id, child_name, sort_order + 1],
            )
            .map_err(|error| format!("无法新增第一个二级分类：{error}"))?;

        Category {
            id,
            parent_id: None,
            name,
            icon: "more".to_string(),
            sort_order,
            is_system: false,
        }
    };

    transaction
        .commit()
        .map_err(|error| format!("无法保存新增分类：{error}"))?;
    Ok(category)
}

fn rename_category_in_connection(
    connection: &Connection,
    id: &str,
    value: &str,
) -> Result<Category, String> {
    let mut category =
        query_category_by_id(connection, id)?.ok_or_else(|| "要修改的分类不存在".to_string())?;
    if category.is_system {
        return Err("预置分类不能修改".to_string());
    }

    let name = normalized_category_name(value)?;
    if category_name_exists(connection, category.parent_id.as_deref(), &name, Some(id))? {
        return Err("同一上级分类下已存在同名分类".to_string());
    }

    connection
        .execute(
            "UPDATE categories SET name = ?1 WHERE id = ?2",
            params![name, id],
        )
        .map_err(|error| format!("无法修改分类名称：{error}"))?;
    category.name = name;
    Ok(category)
}

fn delete_category_in_connection(connection: &mut Connection, id: &str) -> Result<(), String> {
    let transaction = connection
        .transaction()
        .map_err(|error| format!("无法开始删除分类：{error}"))?;
    let category =
        query_category_by_id(&transaction, id)?.ok_or_else(|| "要删除的分类不存在".to_string())?;
    if category.is_system {
        return Err("预置分类不能删除".to_string());
    }

    let usage_count: i64 = transaction
        .query_row(
            "SELECT COUNT(*)
             FROM expenses
             WHERE primary_category_id = ?1 OR secondary_category_id = ?1",
            params![id],
            |row| row.get(0),
        )
        .map_err(|error| format!("无法检查分类使用情况：{error}"))?;
    if usage_count > 0 {
        return Err(format!(
            "该分类正在被 {usage_count} 笔支出使用，请先修改这些支出的分类"
        ));
    }

    if category.parent_id.is_none() {
        let system_child_count: i64 = transaction
            .query_row(
                "SELECT COUNT(*) FROM categories WHERE parent_id = ?1 AND is_system = 1",
                params![id],
                |row| row.get(0),
            )
            .map_err(|error| format!("无法检查下级分类：{error}"))?;
        if system_child_count > 0 {
            return Err("该分类包含预置二级分类，不能删除".to_string());
        }
        transaction
            .execute("DELETE FROM categories WHERE parent_id = ?1", params![id])
            .map_err(|error| format!("无法删除下级分类：{error}"))?;
    }

    transaction
        .execute("DELETE FROM categories WHERE id = ?1", params![id])
        .map_err(|error| format!("无法删除分类：{error}"))?;
    transaction
        .commit()
        .map_err(|error| format!("无法保存删除结果：{error}"))
}

fn query_expenses(connection: &Connection, month: Option<&str>) -> Result<Vec<Expense>, String> {
    let mut statement = connection
        .prepare(
            "SELECT
                e.id,
                e.amount_cents,
                e.currency_code,
                e.occurred_at,
                e.primary_category_id,
                e.secondary_category_id,
                p.name,
                s.name,
                p.icon,
                s.icon,
                e.note,
                e.created_at,
                e.updated_at
             FROM expenses e
             JOIN categories p ON p.id = e.primary_category_id
             JOIN categories s ON s.id = e.secondary_category_id
             WHERE (?1 IS NULL OR substr(e.occurred_at, 1, 7) = ?1)
             ORDER BY e.occurred_at DESC, e.created_at DESC",
        )
        .map_err(|error| format!("无法读取支出记录：{error}"))?;

    let rows = statement
        .query_map(params![month], |row| {
            Ok(Expense {
                id: row.get(0)?,
                amount_cents: row.get(1)?,
                currency_code: row.get(2)?,
                occurred_at: row.get(3)?,
                primary_category_id: row.get(4)?,
                secondary_category_id: row.get(5)?,
                primary_category_name: row.get(6)?,
                secondary_category_name: row.get(7)?,
                primary_icon: row.get(8)?,
                secondary_icon: row.get(9)?,
                note: row.get(10)?,
                created_at: row.get(11)?,
                updated_at: row.get(12)?,
            })
        })
        .map_err(|error| format!("无法读取支出记录：{error}"))?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|error| format!("支出记录格式有误：{error}"))
}

fn validate_expense(connection: &Connection, input: &ExpenseInput) -> Result<(), String> {
    if input.amount_cents <= 0 {
        return Err("金额必须大于 0".to_string());
    }
    if input.amount_cents > MAX_AMOUNT_CENTS {
        return Err("单笔金额不能超过 9,999,999.99 元".to_string());
    }
    if NaiveDateTime::parse_from_str(&input.occurred_at, "%Y-%m-%dT%H:%M").is_err() {
        return Err("请选择有效的支出日期和时间".to_string());
    }
    if input.note.chars().count() > 200 {
        return Err("备注不能超过 200 个字".to_string());
    }

    let primary_parent: Option<Option<String>> = connection
        .query_row(
            "SELECT parent_id FROM categories WHERE id = ?1",
            params![input.primary_category_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| format!("无法检查一级分类：{error}"))?;

    match primary_parent {
        None => return Err("一级分类不存在".to_string()),
        Some(Some(_)) => return Err("所选分类不是一级分类".to_string()),
        Some(None) => {}
    }

    let secondary_parent: Option<String> = connection
        .query_row(
            "SELECT parent_id FROM categories WHERE id = ?1",
            params![input.secondary_category_id],
            |row| row.get(0),
        )
        .optional()
        .map_err(|error| format!("无法检查二级分类：{error}"))?
        .flatten();

    if secondary_parent.as_deref() != Some(input.primary_category_id.as_str()) {
        return Err("二级分类与一级分类不匹配".to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn get_categories(state: State<'_, AppState>) -> Result<Vec<Category>, String> {
    let connection = open_connection(&state.db_path)?;
    query_categories(&connection)
}

#[tauri::command]
pub fn create_category(
    input: CategoryCreateInput,
    state: State<'_, AppState>,
) -> Result<Category, String> {
    let mut connection = open_connection(&state.db_path)?;
    create_category_in_connection(&mut connection, &input)
}

#[tauri::command]
pub fn rename_category(
    id: String,
    name: String,
    state: State<'_, AppState>,
) -> Result<Category, String> {
    let connection = open_connection(&state.db_path)?;
    rename_category_in_connection(&connection, &id, &name)
}

#[tauri::command]
pub fn delete_category(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let mut connection = open_connection(&state.db_path)?;
    delete_category_in_connection(&mut connection, &id)
}

#[tauri::command]
pub fn list_expenses(
    month: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<Expense>, String> {
    let connection = open_connection(&state.db_path)?;
    query_expenses(&connection, month.as_deref())
}

#[tauri::command]
pub fn create_expense(input: ExpenseInput, state: State<'_, AppState>) -> Result<Expense, String> {
    let connection = open_connection(&state.db_path)?;
    validate_expense(&connection, &input)?;

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let note = input.note.trim().to_string();
    connection
        .execute(
            "INSERT INTO expenses
             (id, amount_cents, currency_code, occurred_at,
              primary_category_id, secondary_category_id, note, created_at, updated_at)
             VALUES (?1, ?2, 'CNY', ?3, ?4, ?5, ?6, ?7, ?7)",
            params![
                id,
                input.amount_cents,
                input.occurred_at,
                input.primary_category_id,
                input.secondary_category_id,
                note,
                now
            ],
        )
        .map_err(|error| format!("保存支出失败：{error}"))?;

    query_expenses(&connection, Some(&input.occurred_at[..7]))?
        .into_iter()
        .find(|expense| expense.id == id)
        .ok_or_else(|| "支出已保存，但无法重新读取记录".to_string())
}

#[tauri::command]
pub fn update_expense(
    id: String,
    input: ExpenseInput,
    state: State<'_, AppState>,
) -> Result<Expense, String> {
    let connection = open_connection(&state.db_path)?;
    validate_expense(&connection, &input)?;

    let changed = connection
        .execute(
            "UPDATE expenses
             SET amount_cents = ?1,
                 occurred_at = ?2,
                 primary_category_id = ?3,
                 secondary_category_id = ?4,
                 note = ?5,
                 updated_at = ?6
             WHERE id = ?7",
            params![
                input.amount_cents,
                input.occurred_at,
                input.primary_category_id,
                input.secondary_category_id,
                input.note.trim(),
                Utc::now().to_rfc3339(),
                id
            ],
        )
        .map_err(|error| format!("更新支出失败：{error}"))?;

    if changed == 0 {
        return Err("要修改的支出不存在".to_string());
    }

    query_expenses(&connection, Some(&input.occurred_at[..7]))?
        .into_iter()
        .find(|expense| expense.id == id)
        .ok_or_else(|| "支出已更新，但无法重新读取记录".to_string())
}

#[tauri::command]
pub fn delete_expense(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let connection = open_connection(&state.db_path)?;
    let changed = connection
        .execute("DELETE FROM expenses WHERE id = ?1", params![id])
        .map_err(|error| format!("删除支出失败：{error}"))?;
    if changed == 0 {
        return Err("要删除的支出不存在".to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn get_data_info(state: State<'_, AppState>) -> Result<DataInfo, String> {
    let connection = open_connection(&state.db_path)?;
    let expense_count = connection
        .query_row("SELECT COUNT(*) FROM expenses", [], |row| row.get(0))
        .map_err(|error| format!("无法统计支出：{error}"))?;
    let category_count = connection
        .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
        .map_err(|error| format!("无法统计分类：{error}"))?;
    let data_dir = state
        .db_path
        .parent()
        .unwrap_or_else(|| Path::new(""))
        .to_string_lossy()
        .to_string();
    Ok(DataInfo {
        data_dir,
        database_path: state.db_path.to_string_lossy().to_string(),
        expense_count,
        category_count,
    })
}

fn csv_cell(value: &str) -> String {
    if value.contains(',') || value.contains('"') || value.contains('\n') || value.contains('\r') {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value.to_string()
    }
}

#[tauri::command]
pub fn export_csv(
    path: String,
    month: Option<String>,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let connection = open_connection(&state.db_path)?;
    let expenses = query_expenses(&connection, month.as_deref())?;
    let mut csv = String::from("\u{feff}日期,时间,金额（元）,一级分类,二级分类,备注\n");
    for expense in expenses {
        let (date, time) = expense
            .occurred_at
            .split_once('T')
            .unwrap_or((&expense.occurred_at, ""));
        let amount = format!("{:.2}", expense.amount_cents as f64 / 100.0);
        csv.push_str(&format!(
            "{},{},{},{},{},{}\n",
            csv_cell(date),
            csv_cell(time),
            amount,
            csv_cell(&expense.primary_category_name),
            csv_cell(&expense.secondary_category_name),
            csv_cell(&expense.note)
        ));
    }
    fs::write(&path, csv).map_err(|error| format!("无法写入 CSV 文件：{error}"))?;
    Ok(path)
}

#[tauri::command]
pub fn export_backup(path: String, state: State<'_, AppState>) -> Result<String, String> {
    let connection = open_connection(&state.db_path)?;
    let backup = BackupFile {
        version: 1,
        exported_at: Utc::now().to_rfc3339(),
        categories: query_categories(&connection)?,
        expenses: query_expenses(&connection, None)?,
    };
    let json = serde_json::to_string_pretty(&backup)
        .map_err(|error| format!("无法生成备份内容：{error}"))?;
    fs::write(&path, json).map_err(|error| format!("无法写入备份文件：{error}"))?;
    Ok(path)
}

#[tauri::command]
pub fn import_backup(path: String, state: State<'_, AppState>) -> Result<(), String> {
    let content =
        fs::read_to_string(&path).map_err(|error| format!("无法读取备份文件：{error}"))?;
    let backup: BackupFile =
        serde_json::from_str(&content).map_err(|_| "备份文件格式不正确或已损坏".to_string())?;
    if backup.version != 1 {
        return Err("该备份版本暂不受支持".to_string());
    }

    let mut connection = open_connection(&state.db_path)?;
    let transaction = connection
        .transaction()
        .map_err(|error| format!("无法开始恢复备份：{error}"))?;
    transaction
        .execute("DELETE FROM expenses", [])
        .map_err(|error| format!("无法清理旧支出：{error}"))?;
    transaction
        .execute("DELETE FROM categories", [])
        .map_err(|error| format!("无法清理旧分类：{error}"))?;

    for category in &backup.categories {
        transaction
            .execute(
                "INSERT INTO categories
                 (id, parent_id, name, icon, sort_order, is_system)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    category.id,
                    category.parent_id,
                    category.name,
                    category.icon,
                    category.sort_order,
                    if category.is_system { 1 } else { 0 }
                ],
            )
            .map_err(|error| format!("恢复分类失败：{error}"))?;
    }

    for expense in &backup.expenses {
        let input = ExpenseInput {
            amount_cents: expense.amount_cents,
            occurred_at: expense.occurred_at.clone(),
            primary_category_id: expense.primary_category_id.clone(),
            secondary_category_id: expense.secondary_category_id.clone(),
            note: expense.note.clone(),
        };
        validate_expense(&transaction, &input)?;
        transaction
            .execute(
                "INSERT INTO expenses
                 (id, amount_cents, currency_code, occurred_at,
                  primary_category_id, secondary_category_id, note, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    expense.id,
                    expense.amount_cents,
                    expense.currency_code,
                    expense.occurred_at,
                    expense.primary_category_id,
                    expense.secondary_category_id,
                    expense.note,
                    expense.created_at,
                    expense.updated_at
                ],
            )
            .map_err(|error| format!("恢复支出失败：{error}"))?;
    }

    transaction
        .commit()
        .map_err(|error| format!("无法保存恢复结果：{error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_connection() -> Connection {
        let mut connection = open_connection(Path::new(":memory:")).unwrap();
        initialize_connection(&mut connection).unwrap();
        connection
    }

    fn custom_category_input() -> CategoryCreateInput {
        CategoryCreateInput {
            name: "运动".to_string(),
            parent_id: None,
            child_name: Some("球类".to_string()),
        }
    }

    fn expense_input(primary: &str, secondary: &str) -> ExpenseInput {
        ExpenseInput {
            amount_cents: 1_250,
            occurred_at: "2026-12-01T12:30".to_string(),
            primary_category_id: primary.to_string(),
            secondary_category_id: secondary.to_string(),
            note: "工作日午餐".to_string(),
        }
    }

    #[test]
    fn preset_categories_cannot_be_renamed_or_deleted() {
        let mut connection = test_connection();

        let rename_error =
            rename_category_in_connection(&connection, "food", "餐饮改名").unwrap_err();
        assert!(rename_error.contains("预置分类不能修改"));

        let delete_error = delete_category_in_connection(&mut connection, "food").unwrap_err();
        assert!(delete_error.contains("预置分类不能删除"));
    }

    #[test]
    fn custom_primary_and_child_can_be_created_and_renamed() {
        let mut connection = test_connection();
        let primary =
            create_category_in_connection(&mut connection, &custom_category_input()).unwrap();

        assert!(!primary.is_system);
        assert_eq!(primary.name, "运动");

        let child = query_categories(&connection)
            .unwrap()
            .into_iter()
            .find(|category| category.parent_id.as_deref() == Some(primary.id.as_str()))
            .unwrap();
        assert_eq!(child.name, "球类");
        assert!(!child.is_system);

        let renamed = rename_category_in_connection(&connection, &child.id, " 羽毛球 ").unwrap();
        assert_eq!(renamed.name, "羽毛球");

        let duplicate = create_category_in_connection(
            &mut connection,
            &CategoryCreateInput {
                name: "羽毛球".to_string(),
                parent_id: Some(primary.id),
                child_name: None,
            },
        )
        .unwrap_err();
        assert!(duplicate.contains("同名分类"));
    }

    #[test]
    fn valid_expense_input_passes_validation() {
        let connection = test_connection();
        validate_expense(&connection, &expense_input("food", "food.lunch")).unwrap();
    }

    #[test]
    fn expense_validation_rejects_invalid_amounts() {
        let connection = test_connection();

        for amount in [0, -1] {
            let mut input = expense_input("food", "food.lunch");
            input.amount_cents = amount;
            let error = validate_expense(&connection, &input).unwrap_err();
            assert_eq!(error, "金额必须大于 0");
        }

        let mut input = expense_input("food", "food.lunch");
        input.amount_cents = MAX_AMOUNT_CENTS + 1;
        let error = validate_expense(&connection, &input).unwrap_err();
        assert_eq!(error, "单笔金额不能超过 9,999,999.99 元");
    }

    #[test]
    fn expense_validation_rejects_invalid_time_and_long_note() {
        let connection = test_connection();

        let mut input = expense_input("food", "food.lunch");
        input.occurred_at = "2026-02-30T12:30".to_string();
        let error = validate_expense(&connection, &input).unwrap_err();
        assert_eq!(error, "请选择有效的支出日期和时间");

        let mut input = expense_input("food", "food.lunch");
        input.note = "备".repeat(201);
        let error = validate_expense(&connection, &input).unwrap_err();
        assert_eq!(error, "备注不能超过 200 个字");
    }

    #[test]
    fn expense_validation_requires_a_matching_primary_and_secondary_category() {
        let connection = test_connection();

        let input = expense_input("missing", "food.lunch");
        let error = validate_expense(&connection, &input).unwrap_err();
        assert_eq!(error, "一级分类不存在");

        let input = expense_input("food", "transport.taxi");
        let error = validate_expense(&connection, &input).unwrap_err();
        assert_eq!(error, "二级分类与一级分类不匹配");
    }

    #[test]
    fn csv_cell_escapes_delimiters_quotes_and_line_breaks() {
        assert_eq!(csv_cell("午餐"), "午餐");
        assert_eq!(csv_cell("午餐,饮料"), "\"午餐,饮料\"");
        assert_eq!(csv_cell("他说\"好吃\""), "\"他说\"\"好吃\"\"\"");
        assert_eq!(csv_cell("第一行\n第二行"), "\"第一行\n第二行\"");
    }

    #[test]
    fn used_custom_category_cannot_be_deleted() {
        let mut connection = test_connection();
        let primary =
            create_category_in_connection(&mut connection, &custom_category_input()).unwrap();
        let child = query_categories(&connection)
            .unwrap()
            .into_iter()
            .find(|category| category.parent_id.as_deref() == Some(primary.id.as_str()))
            .unwrap();

        connection
            .execute(
                "INSERT INTO expenses
                 (id, amount_cents, currency_code, occurred_at,
                  primary_category_id, secondary_category_id, note, created_at, updated_at)
                 VALUES ('expense-1', 100, 'CNY', '2026-12-01T12:00',
                         ?1, ?2, '', '2026-12-01T12:00:00Z', '2026-12-01T12:00:00Z')",
                params![primary.id, child.id],
            )
            .unwrap();

        let error = delete_category_in_connection(&mut connection, &child.id).unwrap_err();
        assert!(error.contains("1 笔支出"));
        assert!(
            query_category_by_id(&connection, &child.id)
                .unwrap()
                .is_some()
        );
    }

    #[test]
    fn deleting_empty_custom_primary_removes_its_children() {
        let mut connection = test_connection();
        let primary =
            create_category_in_connection(&mut connection, &custom_category_input()).unwrap();

        delete_category_in_connection(&mut connection, &primary.id).unwrap();

        assert!(
            query_category_by_id(&connection, &primary.id)
                .unwrap()
                .is_none()
        );
        assert!(
            !query_categories(&connection)
                .unwrap()
                .iter()
                .any(|category| category.parent_id.as_deref() == Some(primary.id.as_str()))
        );
    }
}
