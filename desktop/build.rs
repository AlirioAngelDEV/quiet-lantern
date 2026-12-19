use std::{env, f64::consts::TAU, fs, path::PathBuf};
fn main() {
    println!("cargo:rerun-if-changed=ui/ember.ico");
    tauri_winres::WindowsResource::new()
        .set_icon("ui/ember.ico")
        .set("FileDescription", "Quiet Lantern • Focus timer")
        .set("ProductName", "Quiet Lantern")
        .compile()
        .unwrap();
    // A soft broken Fmaj9 chord. Model paired strings, decaying partials,
    // a short felt attack and delayed reflections, without external samples.
    let rate = 32000u32;
    let mut pcm = Vec::new();
    for frame in 0..rate * 5 {
        let t = frame as f64 / rate as f64;
        let mut sample = 0.;
        for (start, f, gain) in [
            (0., 174.614, 0.10),
            (0.06, 261.626, 0.10),
            (0.41, 329.628, 0.113),
            (0.83, 392.0, 0.115),
            (1.39, 523.251, 0.093),
            (1.49, 440., 0.071),
        ] {
            for (lag, volume) in [(0., 1.), (0.071, 0.083), (0.127, 0.055), (0.24, 0.038)] {
                let x = t - start - lag;
                if x < 0. {
                    continue;
                }
                let mut key = 0.;
                for (i, strength) in [1., 0.53, 0.23, 0.142, 0.081, 0.058, 0.027, 0.019, 0.009]
                    .iter()
                    .enumerate()
                {
                    let n = (i + 1) as f64;
                    let a = TAU * f * x * n * (1. + 0.00009 * n * n).sqrt();
                    key += strength
                        * (a.sin() * 0.58 + (a * 1.00175).sin() * 0.42)
                        * (-x * (0.78 + n * 0.36 + f / 1500.)).exp();
                }
                sample += key * volume * gain * (1. - (-x * 165.).exp());
            }
        }
        let envelope = ((5. - t) * 2.).min(1.);
        pcm.extend_from_slice(&((sample * envelope * 29500.) as i16).to_le_bytes());
    }
    let size = pcm.len() as u32;
    let mut wav = b"RIFF".to_vec();
    wav.extend((36 + size).to_le_bytes());
    wav.extend(b"WAVEfmt \x10\0\0\0\x01\0\x01\0");
    wav.extend(rate.to_le_bytes());
    wav.extend((rate * 2).to_le_bytes());
    wav.extend(b"\x02\0\x10\0data");
    wav.extend(size.to_le_bytes());
    wav.extend(pcm);
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("piano.wav"),
        wav,
    )
    .unwrap();
}
