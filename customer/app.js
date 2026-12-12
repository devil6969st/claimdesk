const API = "http://localhost:8000";

async function checkHealth() {
  const el = document.getElementById("health");
  try {
    const res = await fetch(`${API}/api/health`);
    const data = await res.json();
    el.textContent =
      `Connected ✓ backend=${API} · database exists=${data.database.exists} · ` +
      `claims rows=${data.database.claims_rows}`;
  } catch (err) {
    el.textContent = `Cannot reach backend at ${API} — is it running? (${err.message})`;
  }
}

checkHealth();
