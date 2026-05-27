export default function AlertArea({ alert, onClear }) {
  if (!alert) return null

  return (
    <div className={`alert alert-${alert.type || 'info'}`} role="status">
      <span>{alert.message}</span>
      <button type="button" className="icon-button" aria-label="Dismiss message" onClick={onClear}>
        x
      </button>
    </div>
  )
}
