use serde_json::Value;
use std::{fs, io, path::Path};

fn valid(value: &Value) -> bool {
    value["days"].is_object()
        && value["next"].as_u64().is_some()
        && value["names"].as_array().is_some_and(|v| v.len() == 2)
        && value["colors"].as_array().is_some_and(|v| v.len() == 2)
}

pub fn load(path: &Path) -> io::Result<Value> {
    match fs::read(path) {
        Ok(bytes) => {
            let value: Value = serde_json::from_slice(&bytes)?;
            if valid(&value) {
                Ok(value)
            } else {
                Err(io::Error::from(io::ErrorKind::InvalidData))
            }
        }
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(Value::Null),
        Err(e) => Err(e),
    }
}

pub fn save(path: &Path, text: &str) -> io::Result<()> {
    let value: Value = serde_json::from_str(text)?;
    if !valid(&value) {
        return Err(io::Error::from(io::ErrorKind::InvalidData));
    }
    let pending = path.with_extension(format!("{}.tmp", std::process::id()));
    fs::write(&pending, text.as_bytes())?;
    fs::rename(pending, path)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn planner_is_separate_and_rejects_bad_snapshots() {
        let path = std::env::temp_dir().join(format!(
            "ember-test-{}-{}.json",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        assert!(load(&path).unwrap().is_null());
        let mut sample = serde_json::json!({"next":1,"names":["A","B"],"colors":[0,1],"days":{}});
        save(&path, &sample.to_string()).unwrap();
        sample["names"][0] = Value::from("Óscar");
        save(&path, &sample.to_string()).unwrap();
        assert!(save(&path, "{}").is_err());
        assert_eq!(load(&path).unwrap(), sample);
        fs::remove_file(path).unwrap();
    }
}
