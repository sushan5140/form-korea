# FORM / KOREA

Architecture intelligence for Korean architecture education, design studios, projects, researchers and graduate pathways.

## Development status

P0.1 is frozen (CONDITIONAL GO). P1 product development is not yet started. Preserve the previously approved cable-based design reference; do not substitute a generic dashboard. The reference image will be supplied separately.

## Local data setup (Windows, Python 3.10+)

The original P0.1 release is deliberately kept outside Git because this repository is public and redistribution clearance has not been established for all source material.

```powershell
python scripts/import_p01.py "D:\FORM_KOREA\FORM_KOREA_P01.zip"
python release/scripts/check_release.py
python release/scripts/match.py "How do architectural colours, room dimensions and spatial configurations affect human psychology and comfort?"
```

The import checks the frozen ZIP SHA-256, validates every manifest entry, runs the original eight regression tests and extracts the complete release into the ignored `release/` directory. No network acquisition is required. The original ZIP is unchanged.

See [P0.1 feature scope](docs/P01_FEASIBILITY.md), [data contract](docs/DATA_CONTRACT.md) and [development brief](docs/P1_BRIEF.md).

## Rights and evidence

No project artwork is cleared for republication. Use outbound source links and original analytical visualizations only. Preserve missing fields, provenance and status; no admissions predictions, university rankings or unverified live opportunities. Do not commit the local release, archives, private data or credentials. Public deployment requires a separate redistribution-safe data export review.
