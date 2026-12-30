use std::sync::atomic::AtomicBool;

use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};

use crate::{
    database::MetadataDatabase,
    fingerprint::{analyze_image_fingerprint, PERCEPTUAL_HASH_ALGORITHM_VERSION},
    metadata::{extract_image_metadata, METADATA_EXTRACTOR_VERSION},
};

// Keep the cursor in the client so pausing never leaves a worker waiting.
// A failed image advances the cursor too; only an explicit retry revisits it.
const BATCH_SIZE: usize = 4;

#[derive(Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AnalysisKind {
    Metadata,
    Fingerprint,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Coverage {
    library_id: String,
    total: u64,
    metadata: u64,
    fingerprint: u64,
    exact_groups: u64,
}

#[derive(Serialize)]
pub struct Batch {
    cursor: Option<String>,
    completed: usize,
    failed: usize,
}

fn coverage(connection: &Connection) -> rusqlite::Result<Vec<Coverage>> {
    let mut query = connection.prepare(
        "WITH current_hashes AS (
            SELECT a.library_id, f.content_hash
            FROM image_assets a JOIN image_fingerprints f ON f.image_id=a.id
            WHERE f.source_modified_at=a.modified_at AND f.algorithm_version=?2
            GROUP BY a.library_id, f.content_hash HAVING COUNT(*) > 1
         ), duplicates AS (
            SELECT library_id, COUNT(*) AS groups_found FROM current_hashes GROUP BY library_id
         )
         SELECT a.library_id, COUNT(*), COUNT(m.image_id), COUNT(f.image_id),
                COALESCE(MAX(d.groups_found),0)
         FROM image_assets a
         LEFT JOIN image_metadata m ON m.image_id=a.id AND m.status='ready'
              AND m.extraction_version=?1 AND m.source_modified_at=a.modified_at
         LEFT JOIN image_fingerprints f ON f.image_id=a.id AND f.algorithm_version=?2
              AND f.source_modified_at=a.modified_at
         LEFT JOIN duplicates d ON d.library_id=a.library_id
         GROUP BY a.library_id",
    )?;
    let rows = query.query_map(
        params![
            METADATA_EXTRACTOR_VERSION,
            PERCEPTUAL_HASH_ALGORITHM_VERSION
        ],
        |row| {
            Ok(Coverage {
                library_id: row.get(0)?,
                total: row.get(1)?,
                metadata: row.get(2)?,
                fingerprint: row.get(3)?,
                exact_groups: row.get(4)?,
            })
        },
    )?;
    rows.collect()
}

fn pending(
    connection: &Connection,
    library: &str,
    kind: AnalysisKind,
    after: &str,
) -> rusqlite::Result<Vec<String>> {
    let (valid, version) = match kind {
        AnalysisKind::Metadata => (
            "SELECT 1 FROM image_metadata m WHERE m.image_id=a.id AND m.status='ready'
             AND m.source_modified_at=a.modified_at AND m.extraction_version=?3",
            METADATA_EXTRACTOR_VERSION,
        ),
        AnalysisKind::Fingerprint => (
            "SELECT 1 FROM image_fingerprints f WHERE f.image_id=a.id
             AND f.source_modified_at=a.modified_at AND f.algorithm_version=?3",
            PERCEPTUAL_HASH_ALGORITHM_VERSION,
        ),
    };
    let mut statement = connection.prepare(&format!(
        "SELECT a.id FROM image_assets a WHERE a.library_id=?1 AND a.id>?2
         AND NOT EXISTS ({valid}) ORDER BY a.id LIMIT ?4"
    ))?;
    let rows = statement.query_map(params![library, after, version, BATCH_SIZE], |row| {
        row.get(0)
    })?;
    rows.collect()
}

#[tauri::command]
pub async fn library_analysis_status(
    database: State<'_, MetadataDatabase>,
) -> Result<Vec<Coverage>, String> {
    let db = database.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let connection = db.connection().map_err(|e| e.message)?;
        coverage(&connection).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn analyze_library_batch(
    app: AppHandle,
    database: State<'_, MetadataDatabase>,
    library_id: String,
    kind: AnalysisKind,
    after: String,
) -> Result<Batch, String> {
    let db = database.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let ids = pending(
            &db.connection().map_err(|e| e.message)?,
            &library_id,
            kind,
            &after,
        )
        .map_err(|e| e.to_string())?;
        let mut completed = 0;
        for id in &ids {
            let ok = match kind {
                AnalysisKind::Metadata => {
                    extract_image_metadata(&app, &db, id, &AtomicBool::new(false)).is_ok()
                }
                AnalysisKind::Fingerprint => analyze_image_fingerprint(&app, &db, id).is_ok(),
            };
            if ok {
                completed += 1;
            }
        }
        Ok(Batch {
            cursor: if ids.len() == BATCH_SIZE {
                ids.last().cloned()
            } else {
                None
            },
            completed,
            failed: ids.len() - completed,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn analysis_is_bounded_scoped_and_skips_only_current_results() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(
            "CREATE TABLE image_assets(id TEXT PRIMARY KEY, library_id TEXT, modified_at INTEGER);
             CREATE TABLE image_metadata(image_id TEXT, status TEXT, extraction_version INTEGER, source_modified_at INTEGER);
             CREATE TABLE image_fingerprints(image_id TEXT, content_hash TEXT, algorithm_version INTEGER, source_modified_at INTEGER);
             INSERT INTO image_assets VALUES ('a','lib',1),('b','lib',1),('c','lib',1),('d','lib',1),
                 ('e','lib',1),('f','lib',1),('g','other',1);"
        ).unwrap();
        conn.execute("INSERT INTO image_metadata VALUES ('a','ready',?1,1),('b','failed',?1,1),('c','ready',?1,0)",[METADATA_EXTRACTOR_VERSION]).unwrap();
        conn.execute("INSERT INTO image_fingerprints VALUES ('a','x',?1,1),('b','x',?1,1),('c','y',?1,0),('d','y',?1,1)",[PERCEPTUAL_HASH_ALGORITHM_VERSION]).unwrap();
        assert_eq!(
            pending(&conn, "lib", AnalysisKind::Metadata, "").unwrap(),
            ["b", "c", "d", "e"]
        );
        assert_eq!(
            pending(&conn, "lib", AnalysisKind::Metadata, "e").unwrap(),
            ["f"]
        );
        assert_eq!(
            pending(&conn, "lib", AnalysisKind::Fingerprint, "").unwrap(),
            ["c", "e", "f"]
        );
        let rows = coverage(&conn).unwrap();
        let lib = rows.iter().find(|r| r.library_id == "lib").unwrap();
        assert_eq!(
            (lib.total, lib.metadata, lib.fingerprint, lib.exact_groups),
            (6, 1, 3, 1)
        );
    }
}
