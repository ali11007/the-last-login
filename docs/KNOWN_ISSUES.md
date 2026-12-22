# Known Issues — The Last Login

Tracked throughout development. Severity: `Blocker` / `Major` / `Minor` / `Note`.

| ID | Phase | Severity | Description | Status / Mitigation |
|---|---|---|---|---|
| KI-001 | Phase 6 | Note | No external `.glb` or Mixamo character files are currently present in `public/assets/models/`. Mixamo downloads require interactive account login. | Modular procedural low-poly models (Elliot silhouette with articulated limbs, Qwerty aquarium with procedural swim, retro-realistic props) + runtime 512px Canvas textures are used via `AssetLoader` proxy/override architecture so drop-in GLB replacement works seamlessly whenever files are added. |
| KI-002 | Phase 0 | Note | Browser visual playtest should be verified interactively by the project owner for Pointer Lock feel, mouse sensitivity tuning, and lighting calibration across displays. | Session-only Mouse Sensitivity (`0.4x–2.0x`) and Brightness/Gamma (`0.8–1.4`) sliders are included in Pause Menu. |
