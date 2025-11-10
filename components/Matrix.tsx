"use client";

import React from "react";
import { safeLocalStorageGet, safeLocalStorageSet } from "../lib/storage";

export type Task = {
  id: string;
  title: string;
  urgent: boolean;
  important: boolean;
  done: boolean;
  createdAt: string;
};

function uuid(): string {
  if (typeof crypto !== "undefined" && (crypto as any).randomUUID) return (crypto as any).randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function autoClassify(text: string): { urgent: boolean; important: boolean } {
  const t = text.toLowerCase();
  const urgentWords = ["urgent", "asap", "now", "today", "eod", "deadline", "immediately", "soon", "tonight", "tmrw", "tomorrow", "by eod"];
  const importantWords = ["important", "key", "critical", "strategy", "strategic", "impact", "okr", "kpi", "revenue", "security", "customer", "privacy", "p0", "p1"];
  const urgent = urgentWords.some(w => t.includes(w));
  const important = importantWords.some(w => t.includes(w)) || /\b(vision|roadmap|milestone|launch)\b/.test(t);
  return { urgent, important };
}

export default function Matrix() {
  const [tasks, setTasks] = React.useState<Task[]>(() => safeLocalStorageGet<Task[]>("tasks", []));
  const [input, setInput] = React.useState("");

  React.useEffect(() => {
    safeLocalStorageSet("tasks", tasks);
  }, [tasks]);

  function addTask() {
    const title = input.trim();
    if (!title) return;
    const { urgent, important } = autoClassify(title);
    const task: Task = { id: uuid(), title, urgent, important, done: false, createdAt: new Date().toISOString() };
    setTasks(prev => [task, ...prev]);
    setInput("");
  }

  function toggle(taskId: string, key: "urgent" | "important" | "done") {
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, [key]: !t[key] } : t)));
  }

  function remove(taskId: string) {
    setTasks(prev => prev.filter(t => t.id !== taskId));
  }

  const quads = {
    do: tasks.filter(t => t.urgent && t.important && !t.done),
    schedule: tasks.filter(t => !t.urgent && t.important && !t.done),
    delegate: tasks.filter(t => t.urgent && !t.important && !t.done),
    eliminate: tasks.filter(t => !t.urgent && !t.important && !t.done),
    done: tasks.filter(t => t.done),
  };

  const InputRow = (
    <div className="stack" style={{ marginBottom: 12 }}>
      <div className="row">
        <input
          type="text"
          placeholder="Type a task (e.g., 'Finish report by EOD') and press Add"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") addTask();
          }}
        />
        <button className="button" onClick={addTask}>Add</button>
      </div>
      <div className="helper">Outside input auto-places by urgency. Adjust importance/urgency on each task if needed.</div>
    </div>
  );

  return (
    <div className="stack">
      {InputRow}
      <div className="matrix">
        <Quadrant title="Do (Urgent + Important)" count={quads.do.length}>
          <TaskList items={quads.do} onToggle={toggle} onRemove={remove} />
        </Quadrant>
        <Quadrant title="Schedule (Not Urgent + Important)" count={quads.schedule.length}>
          <TaskList items={quads.schedule} onToggle={toggle} onRemove={remove} />
        </Quadrant>
        <Quadrant title="Delegate (Urgent + Not Important)" count={quads.delegate.length}>
          <TaskList items={quads.delegate} onToggle={toggle} onRemove={remove} />
        </Quadrant>
        <Quadrant title="Eliminate (Not Urgent + Not Important)" count={quads.eliminate.length}>
          <TaskList items={quads.eliminate} onToggle={toggle} onRemove={remove} />
        </Quadrant>
      </div>
      {quads.done.length > 0 && (
        <div className="card" style={{ padding: 10 }}>
          <div className="section-title">Completed</div>
          <TaskList items={quads.done} onToggle={toggle} onRemove={remove} />
        </div>
      )}
    </div>
  );
}

function Quadrant({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div className="quad">
      <h3>
        <span>{title}</span>
        <span className="badge">{count}</span>
      </h3>
      <div className="task-list">{children}</div>
    </div>
  );
}

function TaskList({ items, onToggle, onRemove }: { items: Task[]; onToggle: (id: string, key: "urgent" | "important" | "done") => void; onRemove: (id: string) => void; }) {
  if (items.length === 0) return <div className="helper">No tasks.</div>;
  return (
    <>
      {items.map(t => (
        <div className="task" key={t.id}>
          <header>
            <div className="task-title">{t.title}</div>
            <div className="task-actions">
              <button className="button ghost" title="Toggle Urgent" onClick={() => onToggle(t.id, "urgent")}>
                {t.urgent ? "Urgent" : "Not Urgent"}
              </button>
              <button className="button ghost" title="Toggle Important" onClick={() => onToggle(t.id, "important")}>
                {t.important ? "Important" : "Not Important"}
              </button>
              <button className="button secondary" title="Mark Done" onClick={() => onToggle(t.id, "done")}>
                {t.done ? "Undone" : "Done"}
              </button>
              <button className="button warn" title="Delete" onClick={() => onRemove(t.id)}>
                Delete
              </button>
            </div>
          </header>
        </div>
      ))}
    </>
  );
}
