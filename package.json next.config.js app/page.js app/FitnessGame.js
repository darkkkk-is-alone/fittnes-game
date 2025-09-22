| File Name            | Code                                                                                                                                                                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`       | `json { "name": "fitness-game", "version": "1.0.0", "private": true, "scripts": { "dev": "next dev", "build": "next build", "start": "next start" }, "dependencies": { "next": "13.5.0", "react": "18.2.0", "react-dom": "18.2.0", "framer-motion": "10.12.16" } } ` |
| `next.config.js`     | `js /** @type {import('next').NextConfig} */ const nextConfig = { reactStrictMode: true, }; module.exports = nextConfig; `                                                                                                                                           |
| `app/page.js`        | `js import FitnessGame from './FitnessGame'; export default function Page() { return <FitnessGame />; } `                                                                                                                                                            |
| `app/FitnessGame.js` |  import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const categories = {
  Morning: [
    { name: "Skipping (100 jumps)", points: 10 },
    { name: "Massai Jumps (3-5 sets)", points: 10 },
    { name: "Early Wake-up (before 7AM)", points: 5 },
  ],
  Workout: [
    { name: "Warm-up (10 min)", points: 5 },
    { name: "Strength workout (good form)", points: 15 },
    { name: "Cardio (20+ min)", points: 10 },
    { name: "Mobility/Stretching", points: 5 },
  ],
  Diet: [
    { name: "3 Balanced Meals", points: 15 },
    { name: "High-Protein Snack", points: 5 },
    { name: "2-3L Water", points: 5 },
  ],
  Recovery: [
    { name: "Sleep 7-8 hrs", points: 15 },
    { name: "Sunlight 15 min", points: 5 },
    { name: "Ice/Stretch if pain", points: 5 },
  ],
};

const penalties = {
  BadHabits: [
    { name: "Junk food / soft drink", points: -10 },
    { name: "Skipping meal", points: -5 },
    { name: "Overtraining / ignoring pain", points: -10 },
    { name: "Late night phone use", points: -10 },
    { name: "Skipping morning exercise", points: -5 },
  ],
};

// LocalStorage keys
const STORAGE_KEYS = {
  COMPLETED: "fitness_game_completed_v1",
  HISTORY: "fitness_game_history_v1",
  WEEK_META: "fitness_game_week_meta_v1",
};

function todayKey() {
  const d = new Date();
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

export default function FitnessGame() {
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState({});
  const [history, setHistory] = useState([]);
  const [weekMeta, setWeekMeta] = useState({ weekStart: null, weekEnd: null });

  // Load saved state from localStorage on mount
  useEffect(() => {
    const savedCompleted = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLETED) || "{}");
    const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");
    const savedMeta = JSON.parse(localStorage.getItem(STORAGE_KEYS.WEEK_META) || "{}");
    setCompleted(savedCompleted[todayKey()] || {});
    setHistory(savedHistory);
    setWeekMeta(savedMeta);
  }, []);

  // Recalculate score whenever completed changes
  useEffect(() => {
    let s = 0;
    const allTasks = Object.values(categories).flat().concat(Object.values(penalties).flat());
    for (const task of allTasks) {
      const key = task.name;
      if (completed[key]) s += task.points;
    }
    setScore(s);
  }, [completed]);

  // Save today's completed map to localStorage automatically
  useEffect(() => {
    const savedAll = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLETED) || "{}");
    savedAll[todayKey()] = completed;
    localStorage.setItem(STORAGE_KEYS.COMPLETED, JSON.stringify(savedAll));
  }, [completed]);

  const toggleTask = (task) => {
    const key = task.name;
    setCompleted((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getLevel = (val = score) => {
    if (val < 120) return "Beginner (Needs Work ⚠️)";
    if (val < 180) return "Consistent (Nice Progress 🔥)";
    if (val < 240) return "Advanced (Strong Discipline 💪)";
    return "Beast Mode (Unstoppable 🚀)";
  };

  // Save today's score into history as a daily entry
  const saveDay = () => {
    const date = todayKey();
    const newEntry = { date, score };
    // store in 'completed' local map already saved; append to a temp week store if needed
    const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");
    // replace if same date exists
    const filtered = savedHistory.filter((h) => h.date !== date);
    filtered.push(newEntry);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(filtered));
    setHistory(filtered);
    alert(`Saved today's score (${score}) for ${date}`);
  };

  // End week: aggregate last 7 days (or from weekMeta.weekStart) and save as a weekly entry
  const endWeek = () => {
    const savedAll = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLETED) || "{}");
    const dates = Object.keys(savedAll).sort();
    if (dates.length === 0) {
      alert("No days tracked yet.");
      return;
    }

    // take last 7 days including today
    const last7 = dates.slice(-7);
    let weeklyTotal = 0;
    const daily = [];
    for (const d of last7) {
      const dayMap = savedAll[d] || {};
      const allTasks = Object.values(categories).flat().concat(Object.values(penalties).flat());
      let dayScore = 0;
      for (const task of allTasks) {
        if (dayMap[task.name]) dayScore += task.points;
      }
      weeklyTotal += dayScore;
      daily.push({ date: d, score: dayScore });
    }

    const weekEntry = {
      id: Date.now(),
      weekStart: last7[0],
      weekEnd: last7[last7.length - 1],
      total: weeklyTotal,
      daily,
    };

    const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");
    savedHistory.push(weekEntry);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(savedHistory));
    setHistory(savedHistory);
    // update week meta
    const meta = { weekStart: weekEntry.weekStart, weekEnd: weekEntry.weekEnd };
    localStorage.setItem(STORAGE_KEYS.WEEK_META, JSON.stringify(meta));
    setWeekMeta(meta);

    alert(`Week saved: ${weekEntry.weekStart} → ${weekEntry.weekEnd} (Total ${weeklyTotal})`);
  };

  const resetWeek = () => {
    if (!confirm("Reset this week's daily selections? This will uncheck all tasks for today only.")) return;
    setCompleted({});
    // save empty today in storage (effect will handle)
    alert("Today's selections reset. Score is now 0 for today.");
  };

  const exportCSV = () => {
    // Export history (both daily and weekly objects) to CSV
    const savedAll = JSON.parse(localStorage.getItem(STORAGE_KEYS.COMPLETED) || "{}");
    const dailyRows = Object.keys(savedAll).map((d) => {
      const map = savedAll[d];
      // compute score
      const allTasks = Object.values(categories).flat().concat(Object.values(penalties).flat());
      let s = 0;
      for (const task of allTasks) if (map[task.name]) s += task.points;
      return { type: "daily", date: d, score: s };
    });
    const savedHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || "[]");

    const rows = [];
    for (const r of dailyRows) rows.push(`${r.type},${r.date},${r.score}`);
    for (const w of savedHistory) rows.push(`weekly,${w.weekStart}~${w.weekEnd},${w.total}`);

    const csv = "type,date_or_week,total\n" + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fitness_history_${todayKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Small helper to display history entries nicely
  const renderHistory = () => {
    if (!history || history.length === 0) return <p>No history yet. Save a day or end a week to create history.</p>;
    return (
      <div className="space-y-3">
        {history.slice().reverse().map((h) => (
          <Card key={h.id || h.date}>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-semibold">{h.weekStart ? `Week ${h.weekStart} → ${h.weekEnd}` : `Day ${h.date}`}</div>
                  <div className="text-sm text-muted-foreground">Total: {h.total ?? h.score}</div>
                </div>
                <div className="text-right">
                  {h.daily && (
                    <div className="text-sm">Daily breakdown:</div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <motion.h1
        className="text-3xl font-bold mb-4 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Fitness Game Tracker 🎮
      </motion.h1>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          {Object.entries(categories).map(([category, tasks]) => (
            <Card className="mb-3" key={category}>
              <CardContent className="p-4">
                <h2 className="text-xl font-semibold mb-2">{category}</h2>
                <div className="grid gap-2">
                  {tasks.map((task) => {
                    const key = task.name;
                    const done = completed[key];
                    return (
                      <Button
                        key={key}
                        onClick={() => toggleTask(task)}
                        variant={done ? "secondary" : "default"}
                        className="justify-between"
                      >
                        {task.name}
                        <span>{done ? `✔️ (+${task.points})` : `+${task.points}`}</span>
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardContent className="p-4">
              <h2 className="text-xl font-semibold mb-2">Penalties 🚫</h2>
              <div className="grid gap-2">
                {Object.values(penalties).flat().map((task) => {
                  const key = task.name;
                  const done = completed[key];
                  return (
                    <Button
                      key={key}
                      onClick={() => toggleTask(task)}
                      variant={done ? "destructive" : "default"}
                      className="justify-between"
                    >
                      {task.name}
                      <span>{done ? `❌ (${task.points})` : `${task.points}`}</span>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <motion.div
            className="p-4 bg-gray-100 rounded-2xl shadow-md text-center mb-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <h2 className="text-2xl font-bold">Today's Score: {score}</h2>
            <p className="text-lg mt-2">Level: {getLevel()}</p>
            <div className="mt-4 flex gap-2 justify-center">
              <Button onClick={saveDay}>Save Day</Button>
              <Button onClick={endWeek}>End Week (Save Week)</Button>
              <Button onClick={resetWeek} variant="destructive">
                Reset Today
              </Button>
            </div>
            <div className="mt-3 flex gap-2 justify-center">
              <Button onClick={exportCSV}>Export CSV</Button>
            </div>
            {weekMeta.weekStart && (
              <div className="mt-3 text-sm text-muted-foreground">Last saved week: {weekMeta.weekStart} → {weekMeta.weekEnd}</div>
            )}
          </motion.div>

          <Card>
            <CardContent>
              <h3 className="text-lg font-semibold mb-2">History</h3>
              {renderHistory()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
                                                                                                                        |
