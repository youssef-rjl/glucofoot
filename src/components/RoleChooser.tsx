export default function RoleChooser({ onPick }: { onPick: (r: 'patient' | 'doctor') => void }) {
  return (
    <div className="chooser">
      <div className="brand big"><span className="logo">GF</span> GlucoFoot</div>
      <p className="muted">Diabetes meals, glucose and foot care, connected to your doctor.</p>
      <button className="role-card" onClick={() => onPick('patient')}>
        <span className="role-icon">🧑</span>
        <b>I am a patient</b>
        <span className="small muted">Log meals and glucose, Meal AI, daily foot check</span>
      </button>
      <button className="role-card doc" onClick={() => onPick('doctor')}>
        <span className="role-icon">🩺</span>
        <b>I am a doctor</b>
        <span className="small muted">Alerts from the risk agent, shared cases, replies</span>
      </button>
      <p className="muted small">Prototype · synthetic data · patient and doctor are connected on this device</p>
    </div>
  );
}
