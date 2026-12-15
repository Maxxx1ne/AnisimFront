const ICONS = {
  error: "⛔",
  warning: "⚠️",
  info: "ℹ️",
};

export default function Notification({ notice, onClose }) {
  if (!notice) {
    return null;
  }

  return (
    <div className={`notice notice-${notice.type}`}>
      <div className="notice-body">
        <span className="notice-icon">{ICONS[notice.type]}</span>
        <div>
          <strong>{notice.title}</strong>
          <div>{notice.message}</div>
        </div>
      </div>
      <button type="button" className="btn" onClick={onClose}>
        Закрыть
      </button>
    </div>
  );
}
