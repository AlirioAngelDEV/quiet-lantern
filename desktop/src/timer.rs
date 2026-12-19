use std::time::Duration;

pub struct Timer {
    pub focus: u64,
    pub pause: u64,
    pub rest: bool,
    pub phase: &'static str,
    pub count: u32,
    left: Duration,
    started: Duration,
}
impl Default for Timer {
    fn default() -> Self {
        Self {
            focus: 25,
            pause: 5,
            rest: false,
            phase: "ready",
            count: 0,
            left: Duration::from_secs(1500),
            started: Duration::ZERO,
        }
    }
}
impl Timer {
    pub fn total(&self) -> u64 {
        60 * if self.rest { self.pause } else { self.focus }
    }
    fn remaining(&self, now: Duration) -> Duration {
        if self.phase == "running" {
            self.left.saturating_sub(now.saturating_sub(self.started))
        } else {
            self.left
        }
    }
    pub fn seconds(&self, now: Duration) -> u64 {
        self.remaining(now).as_secs_f64().ceil() as u64
    }
    pub fn progress(&self, now: Duration) -> f64 {
        1. - self.remaining(now).as_secs_f64() / self.total() as f64
    }
    fn reset(&mut self) {
        self.phase = "ready";
        self.left = Duration::from_secs(self.total());
    }
    pub fn tick(&mut self, now: Duration) -> bool {
        if self.phase != "running" || !self.remaining(now).is_zero() {
            return false;
        }
        self.left = Duration::ZERO;
        self.phase = "finished";
        if !self.rest {
            self.count += 1;
        }
        true
    }
    pub fn command(&mut self, cmd: &str, now: Duration) {
        match cmd {
            "toggle" if self.phase == "running" => {
                self.left = self.remaining(now);
                self.phase = "paused";
            }
            "toggle" => {
                if self.phase == "finished" {
                    self.rest = !self.rest;
                    self.reset();
                }
                self.started = now;
                self.phase = "running";
            }
            "reset" => self.reset(),
            "switch" => {
                self.rest = !self.rest;
                self.reset();
            }
            _ if self.phase == "ready" => {
                match cmd {
                    "break5" | "break10" => {
                        self.pause = if cmd == "break5" { 5 } else { 10 };
                        self.rest = true;
                    }
                    "focus10" | "focus15" | "focus25" | "focus45" => {
                        self.focus = cmd[5..].parse().unwrap();
                        self.rest = false;
                    }
                    _ => return,
                }
                self.reset();
            }
            _ => (),
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    fn sec(n: u64) -> Duration {
        Duration::from_secs(n)
    }
    #[test]
    fn short_focus_and_long_break() {
        let mut t = Timer::default();
        t.command("focus15", sec(0));
        t.command("break10", sec(0));
        t.command("switch", sec(0));
        assert_eq!(t.total(), 900);
        t.command("toggle", sec(0));
        assert!(t.tick(sec(900)));
        assert_eq!(t.count, 1);
        assert!(!t.tick(sec(903)));
        t.command("toggle", sec(910));
        assert!(t.rest);
        assert_eq!(t.seconds(sec(910)), 600);
        assert!(t.tick(sec(1510)));
        assert_eq!(t.count, 1);
        assert_eq!(t.phase, "finished");
        t.command("toggle", sec(1700));
        assert!(!t.rest);
        assert_eq!(t.seconds(sec(1700)), 900);
    }
    #[test]
    fn pause_preserves_fractional_time_and_deadlines_do_not_drift() {
        let mut t = Timer::default();
        t.command("toggle", sec(3));
        t.command("toggle", Duration::from_millis(4400));
        assert_eq!(t.seconds(sec(53)), 1499);
        t.command("toggle", sec(55));
        assert!(!t.tick(Duration::from_millis(1553599)));
        assert!(t.tick(Duration::from_millis(1553600)));
        assert_eq!(t.seconds(sec(1700)), 0);
        assert!(!t.tick(sec(1800)));
    }
    #[test]
    fn reset_and_skip_never_count_and_do_not_change_settings() {
        let mut t = Timer::default();
        t.command("focus10", sec(0));
        t.command("toggle", sec(1));
        t.command("focus45", sec(2));
        assert_eq!(t.total(), 600);
        t.command("reset", sec(3));
        assert_eq!(t.seconds(sec(4)), 600);
        t.command("switch", sec(5));
        assert_eq!(t.total(), 300);
        assert_eq!(t.phase, "ready");
        assert_eq!(t.count, 0);
    }
    #[test]
    fn motion_progress_reaches_one_only_at_deadline() {
        let mut t = Timer::default();
        t.command("toggle", sec(0));
        assert_eq!(t.progress(sec(0)), 0.);
        assert_eq!(t.progress(sec(750)), 0.5);
        assert!(t.tick(sec(1700)));
        assert_eq!(t.progress(sec(1700)), 1.);
    }
}
