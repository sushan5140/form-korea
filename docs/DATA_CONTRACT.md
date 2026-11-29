# Data contract

The imported frozen release is the authoritative local data source. Read release/DATA_DICTIONARY.md and release/P0_DATA_DICTIONARY.md before coding.

- UTF-8 JSONL: stable entity IDs, name, year, source URL/title, retrieval date, evidence, rights, verification and missing fields.
- FORM_KOREA.sqlite: unified records table, entity views and relationship tables; schema user_version 2.
- relationships and specialization_relationships: subject/predicate/object edges referencing stable IDs.
- metrics.json: exact snapshot table counts.
- fixtures/: 19 feature-specific test fixtures; use real data for the product, not fixtures alone.
- SOURCE_REGISTRY.csv and FAILED_SOURCES.csv: acquisition provenance and limitations.
- scripts/check_release.py: original eight regression tests.
- scripts/rebuild_sqlite.py and scripts/migration.sql: deterministic SQLite rebuild.
- scripts/match.py and research_match_evidence.jsonl: lexical research matching with source-linked explanations.

Status OPEN, CLOSED, UPCOMING and UNKNOWN refers to documented cycles at the capture date, not live availability. Unknown fees, language, eligibility and vacancies must remain unknown. Keep original Korean titles and separate glosses. Do not present inferred labels as official degrees. No unlicensed project images or private contact data.
