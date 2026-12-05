import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || '/api';

export default function StudentAssignments({ courseId }) {
  const [items, setItems] = useState([]);
  const [answers, setAnswers] = useState({});
  const [selectedFiles, setSelectedFiles] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState({});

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

  async function submit(id) {
    const answer = answers[id] || "";
    const file = selectedFiles[id];

    if (!answer.trim() && !file) {
      setMessage("اكتب إجابتك أو اختر ملفاً للتسليم.");
      return;
    }

    if (file && file.size > 10 * 1024 * 1024) {
      setMessage("حجم الملف يجب ألا يتجاوز 10 ميجابايت.");
      return;
    }

    const form = new FormData();
    form.append("answer", answer);
    if (file) form.append("file", file);

    setBusy(old => ({ ...old, [id]: true }));
    try {
      const r = await fetch(`${API}/assignments/${id}/submit/`, {
        method: "POST",
        credentials: "include",
        body: form
      });
      const data = await r.json();
      setMessage(data.message || "تم.");
      if (r.ok) {
        setAnswers(old => ({ ...old, [id]: "" }));
        setSelectedFiles(old => ({ ...old, [id]: null }));
        await load();
      }
    } catch {
      setMessage("تعذر الاتصال بالسيرفر.");
    } finally {
      setBusy(old => ({ ...old, [id]: false }));
    }
  }

  return (
    <section style={{ marginTop: 25, padding: 18, borderRadius: 12, background: "#fff" }}>
      <h2>📝 الواجبات</h2>
      {message && <p>{message}</p>}
      {!items.length && <p>لا توجد واجبات لهذا الكورس حالياً.</p>}

      {items.map(item => (
        <article key={item.id} style={{ border: "1px solid #ddd", padding: 15, marginTop: 12, borderRadius: 10 }}>
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <p>الدرجة النهائية: {item.max_score}</p>
          {item.due_date && <p>الموعد النهائي: {new Date(item.due_date).toLocaleString()}</p>}

          {item.submission ? (
            <div style={{ background: "#f4f7fb", padding: 12, borderRadius: 8 }}>
              <strong>تم تسليم الواجب</strong>
              {item.submission.graded ? (
                <>
                  <p>درجتك: {item.submission.score} / {item.max_score}</p>
                  <p>ملاحظات المدرّس: {item.submission.feedback || "لا توجد ملاحظات."}</p>
                </>
              ) : <p>في انتظار التصحيح.</p>}
            </div>
          ) : (
            <>
              <textarea
                value={answers[item.id] || ""}
                onChange={e => setAnswers(old => ({ ...old, [item.id]: e.target.value }))}
                placeholder="اكتب إجابتك هنا (اختياري إذا رفعت ملفاً)..."
                rows={5}
                style={{ width: "100%", padding: 10, boxSizing: "border-box" }}
              />
              <div style={{ marginTop: 12 }}>
                <label>إرفاق ملف (PDF / Word / PowerPoint / JPG / PNG / ZIP — حتى 10 MB)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.zip"
                  onChange={e => setSelectedFiles(old => ({ ...old, [item.id]: e.target.files[0] || null }))}
                  style={{ display: "block", marginTop: 8 }}
                />
                {selectedFiles[item.id] && <p>الملف المختار: {selectedFiles[item.id].name}</p>}
              </div>
              <button disabled={!!busy[item.id]} onClick={() => submit(item.id)} style={{ marginTop: 10, padding: "9px 18px" }}>
                {busy[item.id] ? "جارٍ التسليم..." : "تسليم الواجب"}
              </button>
            </>
          )}
        </article>
      ))}
    </section>
  );
}
