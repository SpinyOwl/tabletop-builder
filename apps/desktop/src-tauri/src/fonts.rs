//! Fonts installed on the system, through `fontdb`: the editor lists their
//! families, and export reads the file of a face to draw text as curves.

use std::sync::OnceLock;

use fontdb::{Database, Family, Query, Stretch, Style, Weight};
use tauri::ipc::Response;

/// Scanning the system takes a moment, so it happens once, on first use.
fn database() -> &'static Database {
    static DATABASE: OnceLock<Database> = OnceLock::new();
    DATABASE.get_or_init(|| {
        let mut db = Database::new();
        db.load_system_fonts();
        db
    })
}

/// Family names, sorted case-insensitively, each once.
fn families(db: &Database) -> Vec<String> {
    let mut names: Vec<String> = db
        .faces()
        .filter_map(|face| face.families.first().map(|(name, _)| name.clone()))
        .collect();
    names.sort_by_key(|name| name.to_lowercase());
    names.dedup();
    names
}

/// PostScript name of the installed face nearest to the request.
fn nearest_face(db: &Database, family: &str, weight: u16, italic: bool) -> Option<String> {
    let query = Query {
        families: &[Family::Name(family)],
        weight: Weight(weight),
        stretch: Stretch::Normal,
        style: if italic { Style::Italic } else { Style::Normal },
    };
    let id = db.query(&query)?;
    db.face(id).map(|face| face.post_script_name.clone())
}

#[tauri::command]
pub async fn system_font_families() -> Vec<String> {
    families(database())
}

#[tauri::command]
pub async fn system_font_face(family: String, weight: u16, italic: bool) -> Option<String> {
    nearest_face(database(), &family, weight, italic)
}

/// Bytes of the file that holds the face; a collection (.ttc) comes whole.
#[tauri::command]
pub async fn system_font_file(postscript_name: String) -> Result<Response, String> {
    let db = database();
    let face = db
        .faces()
        .find(|face| face.post_script_name == postscript_name)
        .ok_or_else(|| format!("No installed font {postscript_name}"))?;
    db.with_face_data(face.id, |data, _index| Response::new(data.to_vec()))
        .ok_or_else(|| format!("Cannot read font {postscript_name}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_families_once_in_order() {
        let mut db = Database::new();
        db.load_system_fonts();
        let names = families(&db);
        let mut sorted = names.clone();
        sorted.sort_by_key(|name| name.to_lowercase());
        sorted.dedup();
        assert_eq!(names, sorted);
    }

    #[test]
    fn finds_no_face_for_an_unknown_family() {
        let db = Database::new();
        assert_eq!(nearest_face(&db, "No Such Family", 400, false), None);
    }
}
