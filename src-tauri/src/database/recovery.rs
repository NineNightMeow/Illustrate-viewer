//! SQLite snapshots include committed WAL frames. Recovery only publishes a
//! checked copy when the original database and all its journals are absent.
use std::{
    fs, io,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

use rusqlite::{Connection, DatabaseName, OpenFlags};
use uuid::Uuid;

use super::{
    database_operation_error, migrate, schema_version, Library, MetadataDatabaseError as Error,
    SCHEMA_VERSION,
};

const BACKUPS: &str = "metadata-backups";
const DAY: u64 = 86_400;
const KEEP: usize = 3;

pub(super) fn io_error(error: io::Error) -> Error {
    Error::initialization(format!("Metadata recovery file error: {error}"))
}

pub(super) fn library_records(connection: &Connection) -> Result<Vec<Library>, Error> {
    let mut statement = connection
        .prepare(
            "SELECT id, name, path, created_at, updated_at FROM libraries ORDER BY updated_at DESC",
        )
        .map_err(database_operation_error)?;
    let rows = statement
        .query_map([], |row| {
            Ok(Library {
                id: row.get(0)?,
                name: row.get(1)?,
                path: row.get(2)?,
                created_at: row.get(3)?,
                updated_at: row.get(4)?,
                image_count: None,
                cover: None,
            })
        })
        .map_err(database_operation_error)?;
    rows.collect::<rusqlite::Result<_>>()
        .map_err(database_operation_error)
}

struct Snapshot {
    time: u64,
    migration: bool,
    path: PathBuf,
}

fn snapshots(path: &Path) -> Result<Vec<Snapshot>, Error> {
    let dir = path.with_file_name(BACKUPS);
    if !dir.try_exists().map_err(io_error)? {
        return Ok(Vec::new());
    }
    let mut entries = Vec::new();
    for entry in fs::read_dir(dir).map_err(io_error)? {
        let entry = entry.map_err(io_error)?;
        if !entry.file_type().map_err(io_error)?.is_file() {
            continue;
        }
        let filename = entry.file_name();
        let Some((stamp, kind)) = filename
            .to_str()
            .and_then(|s| s.strip_prefix("metadata-"))
            .and_then(|s| s.strip_suffix(".sqlite3"))
            .and_then(|s| s.split_once('-'))
        else {
            continue;
        };
        let Ok(time) = stamp.parse::<u64>() else {
            continue;
        };
        let migration = match kind {
            "daily" => false,
            "migration" => true,
            _ => continue,
        };
        entries.push(Snapshot {
            time,
            migration,
            path: entry.path(),
        });
    }
    entries.sort_by_key(|entry| std::cmp::Reverse((entry.time, !entry.migration)));
    Ok(entries)
}

fn require_empty_destination(path: &Path) -> Result<(), Error> {
    for suffix in ["", "-wal", "-shm", "-journal"] {
        let mut name = path.as_os_str().to_os_string();
        name.push(suffix);
        if Path::new(&name).try_exists().map_err(io_error)? {
            return Err(Error::initialization(
                "Move the existing database and its journals aside before recovery.",
            ));
        }
    }
    Ok(())
}

pub(super) fn check_startup_path(path: &Path) -> Result<(), Error> {
    if path.try_exists().map_err(io_error)? {
        if fs::metadata(path).map_err(io_error)?.len() == 0 {
            return Err(Error::initialization(
                "Metadata database is empty. Move it aside before recovery.",
            ));
        }
    } else {
        require_empty_destination(path)?;
        if !snapshots(path)?.is_empty() {
            return Err(Error::initialization(
                "Metadata database missing. Use --restore-metadata to recover a snapshot.",
            ));
        }
    }
    Ok(())
}

// A fresh, private destination prevents a failed copy or migration from
// replacing either a known good backup or a user's running database.
fn copy_checked(source: &Connection, target: &Path, restoring: bool) -> Result<(), Error> {
    let temp = target.with_file_name(format!(".metadata-{}.tmp", Uuid::new_v4()));
    let result = (|| {
        source
            .backup(DatabaseName::Main, &temp, None)
            .map_err(database_operation_error)?;
        let mut copy = Connection::open_with_flags(&temp, OpenFlags::SQLITE_OPEN_READ_WRITE)
            .map_err(database_operation_error)?;
        copy.execute_batch("PRAGMA journal_mode=DELETE; PRAGMA foreign_keys=ON;")
            .map_err(database_operation_error)?;
        let check: String = copy
            .query_row("PRAGMA quick_check(1)", [], |row| row.get(0))
            .map_err(database_operation_error)?;
        if check != "ok" || !(1..=SCHEMA_VERSION).contains(&schema_version(&copy)?) {
            return Err(Error::initialization("Snapshot validation failed."));
        }
        if restoring {
            migrate(&mut copy)?;
            copy.prepare("SELECT id, name, path, created_at, updated_at FROM libraries")
                .map_err(database_operation_error)?;
        }
        copy.close()
            .map_err(|(_, err)| database_operation_error(err))?;
        // Unlike rename, hard_link fails if another instance created target.
        fs::hard_link(&temp, target).map_err(io_error)
    })();
    let _ = fs::remove_file(temp);
    result
}

pub(super) fn snapshot(
    path: &Path,
    connection: &Connection,
    version: i64,
    now: SystemTime,
) -> Result<(), Error> {
    let time = now
        .duration_since(UNIX_EPOCH)
        .map_err(|e| Error::initialization(e.to_string()))?
        .as_secs();
    let migration = version < SCHEMA_VERSION;
    let previous = snapshots(path)?;
    if !migration
        && previous
            .iter()
            .any(|s| !s.migration && s.time / DAY == time / DAY)
    {
        return Ok(());
    }
    let dir = path.with_file_name(BACKUPS);
    fs::create_dir_all(&dir).map_err(io_error)?;
    let kind = if migration { "migration" } else { "daily" };
    let target = dir.join(format!("metadata-{time}-{kind}.sqlite3"));
    copy_checked(connection, &target, false)?;
    // Retain migration snapshots separately from daily copies.
    for obsolete in previous
        .iter()
        .filter(|s| s.migration == migration)
        .skip(KEEP - 1)
    {
        if let Err(err) = fs::remove_file(&obsolete.path) {
            eprintln!("Failed to rotate metadata snapshot: {err}");
        }
    }
    Ok(())
}

pub(super) fn restore(path: &Path) -> Result<(), Error> {
    require_empty_destination(path)?;
    for snapshot in snapshots(path)? {
        let source = Connection::open_with_flags(&snapshot.path, OpenFlags::SQLITE_OPEN_READ_ONLY);
        let result = source
            .map_err(database_operation_error)
            .and_then(|db| copy_checked(&db, path, true));
        match result {
            Ok(()) => return Ok(()),
            Err(err) => eprintln!(
                "Could not restore {}: {}",
                snapshot.path.display(),
                err.message
            ),
        }
    }
    Err(Error::initialization(
        "No usable metadata snapshot was found.",
    ))
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;
    use crate::database::{MetadataDatabase, DATABASE_FILE_NAME};

    fn sandbox() -> PathBuf {
        let directory = std::env::temp_dir().join(format!("iv-recovery-{}", Uuid::new_v4()));
        fs::create_dir_all(&directory).unwrap();
        directory
    }

    #[test]
    fn daily_snapshots_include_wal_and_recovery_never_overwrites_files() {
        let dir = sandbox();
        let path = dir.join(DATABASE_FILE_NAME);
        let db = MetadataDatabase::open_at(path.clone()).unwrap();
        let conn = db.connection().unwrap();
        conn.execute_batch(
            "PRAGMA wal_autocheckpoint=0;
             INSERT INTO libraries VALUES ('id','library','name',1,2);
             INSERT INTO image_assets VALUES ('a','id','pic.png','pic.png','png',12,1);
             INSERT INTO favorites VALUES ('f','a',1);",
        )
        .unwrap();
        assert!(path.with_extension("sqlite3-wal").exists());
        for day in [1, 2, 3, 4, 4] {
            snapshot(
                &path,
                &conn,
                SCHEMA_VERSION,
                UNIX_EPOCH + Duration::from_secs(day * DAY),
            )
            .unwrap();
        }
        drop(conn);
        let files = snapshots(&path).unwrap();
        assert_eq!(files.len(), KEEP);
        assert_eq!(files[2].time, 2 * DAY);
        fs::write(&files[0].path, b"damaged snapshot").unwrap();
        fs::write(&path, b"damaged original").unwrap();
        assert!(MetadataDatabase::open_at(path.clone()).is_err());
        assert!(restore(&path).is_err());
        assert_eq!(fs::read(&path).unwrap(), b"damaged original");
        fs::rename(&path, dir.join("saved-original")).unwrap();
        assert!(MetadataDatabase::open_at(path.clone()).is_err());
        let journal = path.with_extension("sqlite3-wal");
        fs::write(&journal, b"unrecovered WAL").unwrap();
        assert!(restore(&path).is_err());
        fs::rename(&journal, dir.join("saved-wal")).unwrap();
        restore(&path).unwrap();
        assert!(db.is_favorite("a").unwrap());
        let libraries = library_records(&db.connection().unwrap()).unwrap();
        assert_eq!(libraries[0].id, "id");
        assert_eq!(libraries[0].path, "library");
        assert_eq!(libraries[0].created_at, 1);
        assert_eq!(libraries[0].updated_at, 2);
        assert!(restore(&path).is_err());
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn failed_migration_keeps_old_data_and_pre_migration_snapshot() {
        let dir = sandbox();
        let path = dir.join(DATABASE_FILE_NAME);
        let db = MetadataDatabase::open_at(path.clone()).unwrap();
        db.connection()
            .unwrap()
            .execute_batch(
                "INSERT INTO libraries VALUES ('lib','path','name',1,2);
             DROP TABLE image_metadata;
             CREATE TABLE image_metadata (image_id TEXT PRIMARY KEY);
             PRAGMA user_version = 8;",
            )
            .unwrap();
        assert!(MetadataDatabase::open_at(path.clone()).is_err());
        let files = snapshots(&path).unwrap();
        assert_eq!(files.len(), 1);
        assert!(files[0].migration);
        for file in [&path, &files[0].path] {
            let copy = Connection::open(file).unwrap();
            assert_eq!(schema_version(&copy).unwrap(), 8);
            assert_eq!(library_records(&copy).unwrap()[0].id, "lib");
            let columns: u32 = copy
                .query_row(
                    "SELECT COUNT(*) FROM pragma_table_info('image_metadata')",
                    [],
                    |row| row.get(0),
                )
                .unwrap();
            assert_eq!(columns, 1);
        }
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn migration_requires_a_writable_snapshot_destination() {
        let dir = sandbox();
        let path = dir.join(DATABASE_FILE_NAME);
        let db = MetadataDatabase::open_at(path.clone()).unwrap();
        db.connection()
            .unwrap()
            .execute_batch("PRAGMA user_version = 8;")
            .unwrap();
        fs::write(dir.join(BACKUPS), b"not a directory").unwrap();
        assert!(MetadataDatabase::open_at(path).is_err());
        assert_eq!(db.status().unwrap().schema_version, 8);
        fs::remove_dir_all(dir).unwrap();
    }
}
