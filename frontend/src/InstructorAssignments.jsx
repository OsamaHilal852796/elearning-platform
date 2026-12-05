import { useEffect, useState } from "react";

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api');

export default function InstructorAssignments({ courseId }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [selected, setSelected] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [scores, setScores] = useState({});
  const [feedback, setFeedback] = useState({});
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const r = await fetch(`${API}/courses/${courseId}/assignments/`, {
        credentials: "include"
      });
      const data = await r.json();
      if (r.ok) setItems(data.assignments || []);
      else setMessage(data.message || "تعذر تحميل الواجبات.");
    } catch {
      setMessage("تعذر الاتصال بالسيرفر.");
    }
  }

  useEffect(() => { load(); }, [courseId]);

  async function createAssignment(e) {
    e.preventDefault();
    const r = await fetch(`${API}/courses/${courseId}/assignments/`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title, description,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        max_score: Number(maxScore)
      })
    });
    const data = await r.json();
    setMessage(data.message || (r.ok ? "تم إنشاء الواجب." : "تعذر إنشاء الواجب."));
    if (r.ok) {
      setTitle("");
      setDescription("");
      setDueDate("");
      load();
    }
  }

  async function showSubmissions(id) {
    setSelected(id);
    const r = await fetch(`${API}/assignments/${id}/submissions/`, {
      credentials: "include"
    });
    const data = await r.json();
    if (r.ok) setSubmissions(data.submissions || []);
    else setMessage(data.message || "تعذر تحميل التسليمات.");
  }

  async function grade(id) {
    const r = await fetch(`${API}/assignment-submissions/${id}/grade/`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        score: scores[id],
        feedback: feedback[id] || ""
      })
    });
    const data = await r.json();
    setMessage(data.message || "تم.");
    if (r.ok) showSubmissions(selected);
  }

  return (
    <section style={{ marginTop: 25, padding: 18, background: "#fff", borderRadius: 12 }}>
      <h2>📝 إدارة الواجبات</h2>
      {message && <p>{message}</p>}

      <form onSubmit={createAssignment} style={{ display: "grid", gap: 10 }}>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="عنوان الواجب" />
        <textarea required rows={4} value={description} onChange={e => setDescription(e.target.value)} placeholder="وصف الواجب والتعليمات" />
        <label>الموعد النهائي</label>
        <input type="datetime-local" value={dueDate} onChange={e => setDueDate(e.target.value)} />
        <label>الدرجة النهائية</label>
        <input type="number" min="1" value={maxScore} onChange={e => setMaxScore(e.target.value)} />
        <button type="submit">إنشاء الواجب</button>
      </form>

      <hr />
      <h3>الواجبات المنشأة</h3>
      {!items.length && <p>لم يتم إنشاء واجبات بعد.</p>}

      {items.map(item => (
        <article key={item.id} style={{ padding: 12, border: "1px solid #ddd", marginTop: 10, borderRadius: 8 }}>
          <strong>{item.title}</strong>
          <p>{item.description}</p>
          <p>الدرجة: {item.max_score}</p>
          <button onClick={() => showSubmissions(item.id)}>عرض تسليمات الطلاب</button>
        </article>
      ))}

      {selected && (
        <div style={{ marginTop: 20 }}>
          <h3>تسليمات الطلاب</h3>
          {!submissions.length && <p>لا توجد تسليمات لهذا الواجب.</p>}

          {submissions.map(item => (
            <article key={item.id} style={{ padding: 12, border: "1px solid #ddd", marginTop: 10, borderRadius: 8 }}>
              <strong>{item.student}</strong>
              <p style={{ whiteSpace: "pre-wrap" }}>{item.answer || "لم يكتب الطالب إجابة نصية."}</p>

              {item.file_url && (
                <p>
                  📎 ملف الطالب:{" "}
                  <a href={item.file_url} target="_blank" rel="noreferrer">
                    {item.file_name || "فتح / تحميل الملف"}
                  </a>
                </p>
              )}

              {item.graded && <p>الدرجة الحالية: {item.score}</p>}
              <input
                type="number"
                min="0"
                max={items.find(x => x.id === selected)?.max_score || 100}
                placeholder="الدرجة"
                value={scores[item.id] ?? item.score ?? ""}
                onChange={e => setScores(old => ({ ...old, [item.id]: e.target.value }))}
              />
              <textarea
                placeholder="ملاحظات المدرّس"
                value={feedback[item.id] ?? item.feedback ?? ""}
                onChange={e => setFeedback(old => ({ ...old, [item.id]: e.target.value }))}
                rows={2}
                style={{ width: "100%", marginTop: 8 }}
              />
              <button onClick={() => grade(item.id)} style={{ marginTop: 8 }}>حفظ التصحيح</button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
