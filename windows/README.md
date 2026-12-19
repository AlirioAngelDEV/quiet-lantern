# Build a Windows release

Build from the repository root on x64 Windows with Rust stable (MSVC), Visual Studio C++ Build Tools, the Windows SDK and NSIS 3.13 on PATH. The pre-rendered artwork and audio are included. No media downloads are needed.

```powershell
cargo test --manifest-path desktop/Cargo.toml --release --locked
cargo build --manifest-path desktop/Cargo.toml --release --locked
makensis.exe windows/quiet-lantern.nsi
```

Publish the installer as `QuietLantern-Setup.exe` and the compiled `desktop/target/release/quiet-lantern.exe` as `QuietLantern.exe`. The latter runs without installation. Do not build releases with the preview feature. This package is not code-signed.

The installer targets the current Windows user, creates desktop and Start menu shortcuts and registers an uninstaller. It never removes or migrates the local journal. Close the app before upgrading or uninstalling.

Optional sound generation: with Python, NumPy, SciPy and FFmpeg with libopus installed, run `python tools/render_sounds.py` and `python tools/check_sounds.py`. The checked-in mixes are 64-second stereo loops.
