import type { RawDriver } from './database';

/**
 * Şema sürümleri. Yayınlanmış bir maddeyi ASLA değiştirme; sona yenisini ekle.
 * PRAGMA user_version = uygulanan madde sayısı.
 *
 * Kurallar: tarih = 'YYYY-MM-DD' (yerel gün), an = epoch ms, ağırlık = kg, boolean = 0/1.
 */
import { t } from '@/i18n';

export const MIGRATIONS: string[] = [
  /* 1 */ `
  CREATE TABLE setting (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL                       -- JSON
  );

  -- ── Egzersiz kütüphanesi ────────────────────────────────────────────────
  CREATE TABLE exercise (
    id                TEXT PRIMARY KEY,       -- free-exercise-db id'si veya 'custom:…'
    source            TEXT NOT NULL CHECK (source IN ('library','custom')),
    name              TEXT NOT NULL,
    name_tr           TEXT,
    category          TEXT NOT NULL,
    equipment         TEXT,
    level             TEXT,
    mechanic          TEXT,
    force             TEXT,
    primary_muscles   TEXT NOT NULL DEFAULT '[]',  -- JSON dizi
    secondary_muscles TEXT NOT NULL DEFAULT '[]',
    instructions      TEXT NOT NULL DEFAULT '[]',
    search_text       TEXT NOT NULL,
    at_home           INTEGER NOT NULL DEFAULT 0,
    at_gym            INTEGER NOT NULL DEFAULT 0,
    tags_customized   INTEGER NOT NULL DEFAULT 0,  -- 1 ise eşitleme Ev/Salon etiketine dokunmaz
    is_favorite       INTEGER NOT NULL DEFAULT 0,
    external_url      TEXT                         -- kullanıcının sabitlediği MuscleWiki sayfası
  );
  CREATE INDEX exercise_category ON exercise(category);

  -- ── Program: program → gün → blok ───────────────────────────────────────
  CREATE TABLE program (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    type       TEXT NOT NULL CHECK (type IN ('full_body','split','custom')),
    is_active  INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX program_single_active ON program(is_active) WHERE is_active = 1;

  CREATE TABLE program_day (
    id         INTEGER PRIMARY KEY,
    program_id INTEGER NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    position   INTEGER NOT NULL
  );
  CREATE INDEX program_day_program ON program_day(program_id, position);

  CREATE TABLE program_block (
    id            INTEGER PRIMARY KEY,
    day_id        INTEGER NOT NULL REFERENCES program_day(id) ON DELETE CASCADE,
    exercise_id   TEXT NOT NULL REFERENCES exercise(id) ON DELETE CASCADE,
    kind          TEXT NOT NULL CHECK (kind IN ('strength','cardio')),
    phase         TEXT NOT NULL DEFAULT 'main' CHECK (phase IN ('warmup','main','cooldown')),
    position      INTEGER NOT NULL,
    sets          INTEGER NOT NULL DEFAULT 3,
    rep_min       INTEGER,
    rep_max       INTEGER,
    target_rir    INTEGER,
    target_weight REAL,
    rest_seconds  INTEGER NOT NULL DEFAULT 90,
    duration_min  REAL,
    pace          TEXT,
    notes         TEXT
  );
  CREATE INDEX program_block_day ON program_block(day_id, position);

  -- ── Yapılan antrenman: programdan kopyalanır, program değişse de geçmiş bozulmaz ──
  CREATE TABLE workout (
    id             INTEGER PRIMARY KEY,
    program_id     INTEGER REFERENCES program(id) ON DELETE SET NULL,
    program_day_id INTEGER REFERENCES program_day(id) ON DELETE SET NULL,
    name           TEXT NOT NULL,
    date           TEXT NOT NULL,
    started_at     INTEGER NOT NULL,
    finished_at    INTEGER,                   -- NULL = devam ediyor
    notes          TEXT
  );
  CREATE UNIQUE INDEX workout_single_active ON workout((finished_at IS NULL)) WHERE finished_at IS NULL;
  CREATE INDEX workout_date ON workout(date);

  CREATE TABLE workout_item (
    id           INTEGER PRIMARY KEY,
    workout_id   INTEGER NOT NULL REFERENCES workout(id) ON DELETE CASCADE,
    exercise_id  TEXT NOT NULL REFERENCES exercise(id),
    kind         TEXT NOT NULL CHECK (kind IN ('strength','cardio')),
    phase        TEXT NOT NULL DEFAULT 'main' CHECK (phase IN ('warmup','main','cooldown')),
    position     INTEGER NOT NULL,
    rep_min      INTEGER,
    rep_max      INTEGER,
    target_rir   INTEGER,
    rest_seconds INTEGER NOT NULL DEFAULT 90,
    notes        TEXT
  );
  CREATE INDEX workout_item_workout ON workout_item(workout_id, position);
  CREATE INDEX workout_item_exercise ON workout_item(exercise_id);

  CREATE TABLE workout_set (
    id           INTEGER PRIMARY KEY,
    item_id      INTEGER NOT NULL REFERENCES workout_item(id) ON DELETE CASCADE,
    position     INTEGER NOT NULL,
    weight       REAL,
    reps         INTEGER,
    rir          INTEGER,
    duration_min REAL,
    distance_km  REAL,
    pace         TEXT,
    done         INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX workout_set_item ON workout_set(item_id, position);

  -- ── Beslenme ────────────────────────────────────────────────────────────
  CREATE TABLE nutrition_target (             -- hedef değişince eski günlerin hedefi korunur
    valid_from   TEXT PRIMARY KEY,
    pattern      TEXT NOT NULL CHECK (pattern IN ('regular','if','omad','custom')),
    kcal         REAL,
    protein      REAL,
    carbs        REAL,
    fat          REAL,
    window_start TEXT,                        -- 'HH:MM'
    window_end   TEXT
  );

  CREATE TABLE meal_template (
    id      INTEGER PRIMARY KEY,
    name    TEXT NOT NULL,
    kcal    REAL NOT NULL DEFAULT 0,
    protein REAL NOT NULL DEFAULT 0,
    carbs   REAL NOT NULL DEFAULT 0,
    fat     REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE meal_log (                     -- değerler kopyadır; şablon değişince geçmiş değişmez
    id          INTEGER PRIMARY KEY,
    template_id INTEGER REFERENCES meal_template(id) ON DELETE SET NULL,
    date        TEXT NOT NULL,
    time        TEXT NOT NULL,
    name        TEXT NOT NULL,
    kcal        REAL NOT NULL DEFAULT 0,
    protein     REAL NOT NULL DEFAULT 0,
    carbs       REAL NOT NULL DEFAULT 0,
    fat         REAL NOT NULL DEFAULT 0
  );
  CREATE INDEX meal_log_date ON meal_log(date);

  -- ── Supplement ──────────────────────────────────────────────────────────
  CREATE TABLE supplement (
    id        INTEGER PRIMARY KEY,
    name      TEXT NOT NULL,
    dose      TEXT,
    intake    TEXT NOT NULL DEFAULT 'any' CHECK (intake IN ('any','with_food','empty_stomach')),
    note      TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE supplement_timing (
    supplement_id INTEGER NOT NULL REFERENCES supplement(id) ON DELETE CASCADE,
    timing        TEXT NOT NULL CHECK (timing IN ('main_meal','pre_workout','post_workout','bedtime')),
    PRIMARY KEY (supplement_id, timing)
  );
  CREATE TABLE supplement_ingredient (        -- örtüşme uyarısı bu etiketlerden hesaplanır
    supplement_id INTEGER NOT NULL REFERENCES supplement(id) ON DELETE CASCADE,
    ingredient    TEXT NOT NULL,
    PRIMARY KEY (supplement_id, ingredient)
  );
  CREATE TABLE supplement_log (
    supplement_id INTEGER NOT NULL REFERENCES supplement(id) ON DELETE CASCADE,
    timing        TEXT NOT NULL,
    date          TEXT NOT NULL,
    taken_at      INTEGER NOT NULL,
    PRIMARY KEY (supplement_id, timing, date)
  );
  CREATE TABLE overlap_note (                 -- kullanıcının düzenlediği / gizlediği uyarılar
    ingredient TEXT PRIMARY KEY,
    text       TEXT,
    is_hidden  INTEGER NOT NULL DEFAULT 0
  );

  -- ── İlerleme ────────────────────────────────────────────────────────────
  CREATE TABLE body_entry (
    date     TEXT PRIMARY KEY,
    weight   REAL,
    body_fat REAL,
    neck     REAL,
    chest    REAL,
    waist    REAL,
    hip      REAL,
    arm      REAL,
    thigh    REAL,
    notes    TEXT
  );

  -- ── Kan testi arşivi: test × değer ──────────────────────────────────────
  CREATE TABLE lab_marker (
    id       INTEGER PRIMARY KEY,
    name     TEXT NOT NULL UNIQUE,
    unit     TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL
  );
  CREATE TABLE lab_test (
    id    INTEGER PRIMARY KEY,
    date  TEXT NOT NULL,
    lab   TEXT,
    notes TEXT
  );
  CREATE INDEX lab_test_date ON lab_test(date);
  CREATE TABLE lab_result (
    test_id   INTEGER NOT NULL REFERENCES lab_test(id) ON DELETE CASCADE,
    marker_id INTEGER NOT NULL REFERENCES lab_marker(id) ON DELETE CASCADE,
    value     REAL NOT NULL,
    unit      TEXT NOT NULL DEFAULT '',       -- birim laboratuvara göre değişebilir
    PRIMARY KEY (test_id, marker_id)
  );

  INSERT INTO lab_marker (name, unit, position) VALUES
    ('Ferritin','ng/mL',1), ('D Vitamini (25-OH)','ng/mL',2), ('B12','pg/mL',3),
    ('Çinko','µg/dL',4), ('Magnezyum','mg/dL',5), ('TSH','mIU/L',6),
    ('HbA1c','%',7), ('AST','U/L',8), ('ALT','U/L',9);
  `,
  /* 2 */ `
  ALTER TABLE exercise ADD COLUMN instructions_tr TEXT;                 -- JSON dizi
  ALTER TABLE exercise ADD COLUMN instructions_auto INTEGER NOT NULL DEFAULT 0;  -- 1 = makine çevirisi

  -- Güne bağlı programlar: '0,2,4' = Pzt, Çar, Cum. NULL = günler sırayla döner.
  ALTER TABLE program_day ADD COLUMN weekdays TEXT;

  -- Öğünün besinleri: JSON [{id,name,g,n:[kcal,protein,karb,yağ]}]; NULL = değerler elle girildi
  ALTER TABLE meal_log ADD COLUMN items TEXT;
  ALTER TABLE meal_template ADD COLUMN items TEXT;

  CREATE TABLE food (                         -- kullanıcının eklediği besinler, 100 g için
    id      INTEGER PRIMARY KEY,
    name    TEXT NOT NULL,
    kcal    REAL NOT NULL,
    protein REAL NOT NULL DEFAULT 0,
    carbs   REAL NOT NULL DEFAULT 0,
    fat     REAL NOT NULL DEFAULT 0,
    piece_g REAL                              -- 1 adet kaç gram
  );

  -- ── Beslenme listesi: plan → öğün ───────────────────────────────────────
  CREATE TABLE meal_plan (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    is_active  INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX meal_plan_single_active ON meal_plan(is_active) WHERE is_active = 1;
  CREATE TABLE meal_plan_item (
    id       INTEGER PRIMARY KEY,
    plan_id  INTEGER NOT NULL REFERENCES meal_plan(id) ON DELETE CASCADE,
    weekday  INTEGER,                         -- 0 = Pzt … 6 = Paz, NULL = her gün
    position INTEGER NOT NULL,
    name     TEXT NOT NULL,
    time     TEXT,
    text     TEXT NOT NULL DEFAULT '',        -- listede yazdığı gibi
    items    TEXT NOT NULL DEFAULT '[]',
    kcal     REAL NOT NULL DEFAULT 0,
    protein  REAL NOT NULL DEFAULT 0,
    carbs    REAL NOT NULL DEFAULT 0,
    fat      REAL NOT NULL DEFAULT 0
  );
  CREATE INDEX meal_plan_item_plan ON meal_plan_item(plan_id, position);
  ALTER TABLE meal_log ADD COLUMN plan_item_id INTEGER REFERENCES meal_plan_item(id) ON DELETE SET NULL;

  ALTER TABLE lab_result ADD COLUMN ref TEXT; -- raporda yazan referans aralığı, aynen

  CREATE TABLE import_doc (                   -- içe aktarılan belgenin okunan metni
    id         INTEGER PRIMARY KEY,
    kind       TEXT NOT NULL CHECK (kind IN ('workout','nutrition','lab')),
    title      TEXT NOT NULL,
    text       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  /* 3 */ `
  -- Yaygın hareketlerin öteki dillerdeki adı; NULL = İngilizcesi gösterilir
  ALTER TABLE exercise ADD COLUMN name_de TEXT;
  ALTER TABLE exercise ADD COLUMN name_fr TEXT;
  ALTER TABLE exercise ADD COLUMN name_es TEXT;
  ALTER TABLE exercise ADD COLUMN name_it TEXT;
  ALTER TABLE exercise ADD COLUMN name_pt TEXT;
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(raw: RawDriver) {
  await raw.execAsync('PRAGMA foreign_keys = ON');
  const row = await raw.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error(t('Veritabanı bu uygulama sürümünden daha yeni. Lütfen uygulamayı güncelle.'));
  }
  for (let v = current; v < SCHEMA_VERSION; v++) {
    await raw.execAsync('BEGIN IMMEDIATE');
    try {
      await raw.execAsync(MIGRATIONS[v]);
      await raw.execAsync(`PRAGMA user_version = ${v + 1}`);
      await raw.execAsync('COMMIT');
    } catch (error) {
      await raw.execAsync('ROLLBACK').catch(() => {});
      throw error;
    }
  }
}
