import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || '/api';

export default function NotificationsBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function loadNotifications() {
    setLoading(true);
    try {
      const response = await fetch(`${API}/notifications/`, {
        credentials: "include",
      });
      if (!response.ok) return;
      const data = await response.json();
      setItems(data.notifications || []);
      setUnread(data.unread_count || 0);
    } catch (error) {
      console.error("Notifications loading failed:", error);
    } finally {
      setLoading(false);
    }
  }

  async function markRead(id) {
    try {
      const response = await fetch(`${API}/notifications/${id}/read/`, {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        setItems(old => old.map(item =>
          item.id === id ? { ...item, is_read: true } : item
        ));
        setUnread(old => Math.max(0, old - 1));
      }
    } catch (error) {
      console.error("Mark notification read failed:", error);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  return (
    <div style={{ position: "relative", display: "inline-block", margin: "0 8px" }}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        style={{
          position: "relative", border: "1px solid #ddd", borderRadius: 10,
          padding: "9px 13px", background: "#fff", cursor: "pointer",
          fontSize: 18
        }}
        title="الإشعارات"
      >
        🔔
        {unread > 0 && (
          <span style={{
            position: "absolute", top: -7, right: -7, background: "#e53935",
            color: "white", borderRadius: 20, minWidth: 19, height: 19,
            fontSize: 11, display: "flex", alignItems: "center",
            justifyContent: "center", padding: "0 3px"
          }}>{unread}</span>
        )}
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "115%", right: 0, width: 320,
          maxWidth: "85vw", maxHeight: 420, overflowY: "auto",
          background: "white", color: "#222", border: "1px solid #ddd",
          borderRadius: 12, boxShadow: "0 8px 25px #0002",
          zIndex: 9999, padding: 12, textAlign: "right"
        }}>
          <div style={{
            display: "flex", justifyContent: "space-between",
            alignItems: "center", marginBottom: 10
          }}>
            <strong>الإشعارات</strong>
            <button onClick={() => setOpen(false)} style={{
              border: 0, background: "transparent", cursor: "pointer", fontSize: 18
            }}>×</button>
          </div>

          {loading && <p>جاري تحميل الإشعارات...</p>}
          {!loading && items.length === 0 && <p>لا توجد إشعارات حتى الآن.</p>}

          {items.map(item => (
            <div key={item.id} style={{
              padding: 10, marginBottom: 8, borderRadius: 8,
              background: item.is_read ? "#f7f7f7" : "#eaf3ff",
              borderRight: item.is_read ? "3px solid #ccc" : "3px solid #2878d0"
            }}>
              <strong>{item.type === "lesson" ? "📚 " : "📝 "}{item.title}</strong>
              <p style={{ margin: "6px 0", fontSize: 13 }}>{item.message}</p>
              <small style={{ color: "#666" }}>{item.course_title}</small>
              {!item.is_read && (
                <div>
                  <button onClick={() => markRead(item.id)} style={{
                    marginTop: 7, border: 0, borderRadius: 6,
                    padding: "5px 9px", background: "#2878d0",
                    color: "white", cursor: "pointer"
                  }}>تحديد كمقروء</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
