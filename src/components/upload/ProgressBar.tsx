const ProgressBar = ({ progress, label = 'Progress' }: { progress: number; label?: string }) => (
  <div style={{ width: '100%', maxWidth: 420 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.9375rem', marginTop: 14 }}>
      <span>{label}</span>
      <span className="tabular" style={{ color: 'var(--accent)', fontWeight: 600 }}>{progress}%</span>
    </div>
    <div
      className="converter-progress"
      style={{ marginTop: 8 }}
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span style={{ width: `${progress}%` }} />
    </div>
  </div>
)

export default ProgressBar
