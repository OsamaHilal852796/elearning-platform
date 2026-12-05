from pathlib import Path
import re

root = Path.cwd()
models = root / "backend/api/models.py"
views = root / "backend/api/views.py"
settings = root / "backend/config/settings.py"
urls = root / "backend/config/urls.py"
student = root / "frontend/src/StudentAssignments.jsx"
instructor = root / "frontend/src/InstructorAssignments.jsx"

files = [models, views, settings, urls, student, instructor]
for p in files:
    if not p.exists():
        raise SystemExit(f"File not found: {p}")

stamp = __import__("datetime").datetime.now().strftime("%Y%m%d-%H%M%S")
for p in files:
    backup = p.with_name(p.name + ".backup-file-upload-" + stamp)
    backup.write_bytes(p.read_bytes())
    print("Backup:", backup)

def read(p):
    return p.read_text(encoding="utf-8")

def write(p, content):
    p.write_text(content, encoding="utf-8", newline="")

# 1. Add uploaded file field to the submission model.
m = read(models)
if "file = models.FileField(upload_to=" not in m:
    anchor = '    answer = models.TextField()\n'
    if anchor not in m:
        raise SystemExit("Could not locate AssignmentSubmission.answer field.")
    m = m.replace(
        anchor,
        anchor + '    file = models.FileField(upload_to="assignment_submissions/", blank=True, null=True)\n',
        1
    )
    write(models, m)
    print("Added submission file field.")
else:
    print("Submission file field already exists.")

# 2. Replace submit API while keeping its existing decorators.
v = read(views)
start = v.find("def submit_assignment(request, assignment_id):")
end_marker = "\n\n@login_required\n@require_http_methods([\"GET\"])\ndef instructor_assignment_submissions"
end = v.find(end_marker, start)
if start < 0 or end < 0:
    raise SystemExit("Could not safely locate submit_assignment function boundaries.")

new_submit = '''def submit_assignment(request, assignment_id):
    if not hasattr(request.user, "profile") or request.user.profile.role != "student":
        return JsonResponse({"message": "Students only."}, status=403)

    assignment = get_object_or_404(Assignment, id=assignment_id)

    enrolled = Enrollment.objects.filter(
        student=request.user,
        course=assignment.course
    ).exists()

    if not enrolled:
        return JsonResponse({"message": "Enrollment required."}, status=403)

    if assignment.due_date and timezone.now() > assignment.due_date:
        return JsonResponse({"message": "Assignment deadline has passed."}, status=400)

    uploaded = request.FILES.get("file")
    allowed_extensions = {".pdf", ".doc", ".docx", ".ppt", ".pptx",
                          ".jpg", ".jpeg", ".png", ".zip"}

    if uploaded:
        extension = __import__("os").path.splitext(uploaded.name)[1].lower()
        if extension not in allowed_extensions:
            return JsonResponse({"message": "نوع الملف غير مسموح."}, status=400)
        if uploaded.size > 10 * 1024 * 1024:
            return JsonResponse({"message": "حجم الملف يجب ألا يتجاوز 10 ميجابايت."}, status=400)

    if request.content_type and "multipart/form-data" in request.content_type:
        answer = request.POST.get("answer", "").strip()
    else:
        try:
            data = json.loads(request.body or "{}")
            answer = str(data.get("answer", "")).strip()
        except (ValueError, TypeError, json.JSONDecodeError):
            return JsonResponse({"message": "Invalid submission data."}, status=400)

    existing = AssignmentSubmission.objects.filter(
        assignment=assignment,
        student=request.user
    ).first()

    if not answer and not uploaded and not (existing and existing.file):
        return JsonResponse({"message": "اكتب إجابة أو ارفع ملفاً قبل التسليم."}, status=400)

    submission, created = AssignmentSubmission.objects.get_or_create(
        assignment=assignment,
        student=request.user,
        defaults={"answer": answer}
    )

    submission.answer = answer
    if uploaded:
        submission.file = uploaded

    submission.score = None
    submission.feedback = ""
    submission.graded_at = None
    submission.save()

    return JsonResponse({
        "status": "success",
        "message": "تم تسليم الواجب بنجاح.",
        "submission_id": submission.id,
        "file_url": request.build_absolute_uri(submission.file.url) if submission.file else None
    }, status=201 if created else 200)
'''
v = v[:start] + new_submit + v[end:]

# Include downloadable file information in instructor submissions.
if '"file_url": request.build_absolute_uri(item.file.url)' not in v:
    anchor = '            "answer": item.answer,\n'
    if anchor not in v:
        raise SystemExit("Could not locate instructor submission serializer.")
    v = v.replace(
        anchor,
        anchor +
        '            "file_url": request.build_absolute_uri(item.file.url) if item.file else None,\n'
        '            "file_name": item.file.name.split("/")[-1] if item.file else None,\n',
        1
    )
write(views, v)
print("Updated submission API.")

# 3. Configure media storage and local media serving.
s = read(settings)
if "MEDIA_URL" not in s:
    s += '\n\nMEDIA_URL = "/media/"\nMEDIA_ROOT = BASE_DIR / "media"\n'
elif "MEDIA_ROOT" not in s:
    s += '\nMEDIA_ROOT = BASE_DIR / "media"\n'
write(settings, s)

u = read(urls)
if "static(settings.MEDIA_URL" not in u:
    if "from django.conf import settings" not in u:
        u = "from django.conf import settings\n" + u
    if "from django.conf.urls.static import static" not in u:
        u = "from django.conf.urls.static import static\n" + u
    u += '\n\nif settings.DEBUG:\n    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)\n'
write(urls, u)
print("Configured media storage and URL serving.")

# 4. Replace student component with text + file submission UI.
student_code = r'''import { useEffect, useState } from "react";

const API = "http://localhost:8000/api";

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
'''
write(student, student_code)
print("Updated student assignment component.")

# 5. Replace instructor component and add file download links.
instructor_code = r'''import { useEffect, useState } from "react";

const API = "http://localhost:8000/api";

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
'''
write(instructor, instructor_code)
print("Updated instructor assignment component.")
print("All source edits completed.")
