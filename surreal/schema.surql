-- SurrealDB schema for nuxt-mymind-clone-web
-- Single source of truth: card/space documents + `related` graph edges + vector/FTS indexes.
-- Apply once per database (idempotent: uses OVERWRITE). Works identically on Surreal Cloud
-- and self-hosted — only the connection (see .env.example) differs.
--   surreal import --conn $SURREAL_URL --ns $SURREAL_NS --db $SURREAL_DB \
--     --user $SURREAL_USER --pass $SURREAL_PASS surreal/schema.surql

-- ---------------------------------------------------------------------------
-- card document
-- ---------------------------------------------------------------------------
DEFINE TABLE OVERWRITE card SCHEMAFULL;
DEFINE FIELD OVERWRITE type        ON card TYPE string;
DEFINE FIELD OVERWRITE title       ON card TYPE option<string>;
DEFINE FIELD OVERWRITE content     ON card TYPE option<string>;
DEFINE FIELD OVERWRITE url         ON card TYPE option<string>;
DEFINE FIELD OVERWRITE image_url   ON card TYPE option<string>;
DEFINE FIELD OVERWRITE tags        ON card TYPE array<string> DEFAULT [];
DEFINE FIELD OVERWRITE metadata    ON card FLEXIBLE TYPE object DEFAULT {};
DEFINE FIELD OVERWRITE embedding   ON card TYPE option<array<float>>;
DEFINE FIELD OVERWRITE owner       ON card TYPE option<string>;
DEFINE FIELD OVERWRITE created_at  ON card TYPE datetime DEFAULT time::now();
DEFINE FIELD OVERWRITE updated_at  ON card TYPE datetime DEFAULT time::now();
DEFINE FIELD OVERWRITE deleted_at  ON card TYPE option<datetime>;
DEFINE FIELD OVERWRITE archived_at ON card TYPE option<datetime>;

-- ---------------------------------------------------------------------------
-- space document (collections / smart queries)
-- ---------------------------------------------------------------------------
DEFINE TABLE OVERWRITE space SCHEMAFULL;
DEFINE FIELD OVERWRITE name     ON space TYPE string;
DEFINE FIELD OVERWRITE query    ON space TYPE option<string>;
DEFINE FIELD OVERWRITE is_smart ON space TYPE bool DEFAULT false;
DEFINE FIELD OVERWRITE owner    ON space TYPE option<string>;

-- ---------------------------------------------------------------------------
-- related: native graph edge between cards
-- ---------------------------------------------------------------------------
DEFINE TABLE OVERWRITE related SCHEMAFULL TYPE RELATION IN card OUT card;
DEFINE FIELD OVERWRITE weight ON related TYPE float DEFAULT 0.0;
DEFINE FIELD OVERWRITE kind   ON related TYPE string
  ASSERT $value IN ['semantic', 'tag', 'manual', 'temporal'];

-- ---------------------------------------------------------------------------
-- Full-text search (keyword fallback + zero-embedding cards)
-- ---------------------------------------------------------------------------
DEFINE ANALYZER OVERWRITE card_text TOKENIZERS class FILTERS lowercase, ascii, snowball(english);
DEFINE INDEX OVERWRITE card_fts ON card FIELDS title, content
  SEARCH ANALYZER card_text BM25 HIGHLIGHTS;

-- ---------------------------------------------------------------------------
-- Vector index (HNSW, cosine) — applied in Phase 2 once the NIM embedding
-- model's dimension `d` is frozen. DIMENSION must match the model exactly.
-- DEFINE INDEX OVERWRITE card_vec ON card FIELDS embedding
--   HNSW DIMENSION <d> DIST COSINE;
-- ---------------------------------------------------------------------------
