use super::{ImageSearchQuery, MetadataDatabase};
use crate::{library::Library, scanner::scan_folder, thumbnail::generate_or_reuse_thumbnail};
use image::{DynamicImage, ImageFormat, Rgb, RgbImage};
use std::{fs, io::Cursor, path::PathBuf, time::Instant};

struct Fixture(PathBuf);

impl Drop for Fixture {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

#[test]
#[ignore = "writes 10,002 temporary encoded images and a separate SQLite database"]
fn mixed_library_10k() {
    const COUNT: usize = 10_002;
    let fixture = Fixture(std::env::temp_dir().join(format!("iv-mixed-{}", uuid::Uuid::new_v4())));
    let root = fixture.0.join("images");
    let cache = fixture.0.join("cache");
    fs::create_dir_all(&root).unwrap();
    fs::create_dir(&cache).unwrap();
    // Repeat encoded samples to measure disk enumeration, not encoder speed.
    let formats = [
        ("jpg", ImageFormat::Jpeg, 1920, 1080),
        ("png", ImageFormat::Png, 480, 720),
        ("webp", ImageFormat::WebP, 512, 512),
    ];
    for (index, (ext, format, w, h)) in formats.into_iter().enumerate() {
        let image = DynamicImage::ImageRgb8(RgbImage::from_fn(w, h, |x, y| {
            Rgb([(x / 12) as u8, (y / 9) as u8, ((x + y) / 16) as u8])
        }));
        let mut bytes = Cursor::new(Vec::new());
        image.write_to(&mut bytes, format).unwrap();
        let folder = root.join(format!("样本-{index}"));
        fs::create_dir(&folder).unwrap();
        for i in (index..COUNT).step_by(3) {
            fs::write(folder.join(format!("art-{i:05}.{ext}")), bytes.get_ref()).unwrap();
        }
    }
    let t = Instant::now();
    let (assets, skipped) = scan_folder(&root, "bench").unwrap();
    let scan = t.elapsed();
    assert_eq!((assets.len(), skipped), (COUNT, 0));
    let db = MetadataDatabase::open_at(fixture.0.join("metadata.sqlite3")).unwrap();
    db.sync_library(&Library {
        id: "bench".into(),
        path: root.to_string_lossy().into_owned(),
        name: "Benchmark".into(),
        created_at: 1,
        updated_at: 1,
        image_count: None,
        cover: None,
    })
    .unwrap();
    let t = Instant::now();
    db.sync_scan("bench", &assets, skipped).unwrap();
    let sync = t.elapsed();
    let t = Instant::now();
    let results = db
        .filter_images(&ImageSearchQuery {
            query: Some("art-".into()),
            formats: vec!["jpg".into()],
            ..Default::default()
        })
        .unwrap();
    let search = t.elapsed();
    assert_eq!(results.len(), COUNT / 3);
    let times = [false, true].map(|warm| {
        let t = Instant::now();
        for asset in assets.iter().step_by(COUNT / 12).take(12) {
            let thumbnail =
                generate_or_reuse_thumbnail(std::path::Path::new(&asset.path), &cache, &asset.id)
                    .unwrap();
            assert!(thumbnail.width > 0 && thumbnail.height > 0);
        }
        (warm, t.elapsed())
    });
    eprintln!("10k fixture: scan {scan:?}, SQLite sync {sync:?}, filter {search:?}, 12 thumbnails (warm, elapsed) {times:?}");
}
