"""Local verification for the three source loops. Requires FFmpeg, NumPy."""
import subprocess
from pathlib import Path
import numpy as np

assets = Path(__file__).resolve().parents[1] / "web/public"
for name in ("rain", "fire", "forest"):
    path = assets / f"{name}.ogg"
    assert path.is_file(), f"Missing audio: {path.name}"
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-"])
    data = np.frombuffer(raw, "<f4").reshape((-1, 2))
    peak = 20 * np.log10(np.max(np.abs(data)))
    seam = np.max(np.abs(data[-1]-data[0]))
    rms = 20 * np.log10(np.sqrt(np.mean(data**2)))
    print(f"{name}: {len(data)/48000:.1f}s stereo, peak {peak:.1f} dBFS, RMS {rms:.1f}, seam {seam:.6f}")
    assert len(data) >= 48000*45
    assert -50 < rms < -29 and -36 < peak < -12
    assert seam < 0.006 and abs(np.corrcoef(data.T)[0,1]) < 0.995
