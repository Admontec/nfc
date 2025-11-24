// Register Service Worker
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(reg => console.log("SW registered:", reg))
            .catch(err => console.error("SW registration failed:", err));
    });
}

// UI Elements
const tabs = document.querySelectorAll('.tab-btn');
const contents = document.querySelectorAll('.tab-content');
const dispatchForm = document.getElementById('dispatch-form');
const readBtn = document.getElementById('read-btn');
const resetBtn = document.getElementById('reset-btn');
const nfcDataDisplay = document.getElementById('nfc-data');
const toastEl = document.getElementById('toast');
const connectionStatus = document.getElementById('connection-status');

// State
let currentData = null;

// --- Event Listeners ---

// Tab Switching
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        contents.forEach(c => c.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
    });
});

// Online/Offline Status
window.addEventListener('online', updateStatus);
window.addEventListener('offline', updateStatus);

function updateStatus() {
    if (navigator.onLine) {
        connectionStatus.textContent = "Online";
        connectionStatus.classList.remove('offline');
        connectionStatus.classList.add('online');
    } else {
        connectionStatus.textContent = "Offline";
        connectionStatus.classList.remove('online');
        connectionStatus.classList.add('offline');
    }
}
// Initial check
updateStatus();

// Write NFC (Dispatch)
dispatchForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = {
        driver: document.getElementById('driver').value,
        cargo: document.getElementById('cargo').value,
        destination: document.getElementById('destination').value,
        departure: document.getElementById('departure').value,
        timestamp: new Date().toISOString()
    };

    if (!('NDEFReader' in window)) {
        showToast("❌ Web NFC no soportado en este dispositivo");
        return;
    }

    showToast("📲 Acerca el teléfono al tag NFC...");

    try {
        const ndef = new NDEFReader();
        await ndef.write(JSON.stringify(data));
        showToast("✅ Datos guardados en NFC exitosamente");
        dispatchForm.reset();
        // Set default time to now
        document.getElementById('departure').value = new Date().toISOString().slice(0, 16);
    } catch (error) {
        console.error(error);
        showToast("❌ Error al escribir: " + error.message);
    }
});

// Read NFC (Receive)
readBtn.addEventListener('click', async () => {
    if (!('NDEFReader' in window)) {
        showToast("❌ Web NFC no soportado en este dispositivo");
        return;
    }

    showToast("📲 Acerca el teléfono al tag NFC...");

    try {
        const ndef = new NDEFReader();
        await ndef.scan();

        ndef.onreading = event => {
            const decoder = new TextDecoder();
            for (const record of event.message.records) {
                try {
                    const text = decoder.decode(record.data);
                    const json = JSON.parse(text);
                    displayData(json);
                    showToast("✅ Datos leídos correctamente");
                } catch (e) {
                    console.error("Error parsing JSON", e);
                    showToast("⚠️ Formato de datos no válido");
                }
            }
        };
    } catch (error) {
        console.error(error);
        showToast("❌ Error al iniciar lectura: " + error.message);
    }
});

// Reset NFC
resetBtn.addEventListener('click', async () => {
    if (!confirm("¿Estás seguro de borrar los datos del tag?")) return;

    showToast("📲 Acerca el teléfono para borrar...");

    try {
        const ndef = new NDEFReader();
        await ndef.write("EMPTY"); // Or write empty JSON '{}'
        showToast("🗑️ Tag reseteado");
        nfcDataDisplay.classList.add('hidden');
    } catch (error) {
        showToast("❌ Error al resetear: " + error.message);
    }
});

// --- Helpers ---

function displayData(data) {
    if (!data || data === "EMPTY") {
        showToast("ℹ️ El tag está vacío");
        nfcDataDisplay.classList.add('hidden');
        return;
    }

    document.getElementById('read-driver').textContent = data.driver || '--';
    document.getElementById('read-cargo').textContent = data.cargo || '--';
    document.getElementById('read-destination').textContent = data.destination || '--';

    const date = data.departure ? new Date(data.departure).toLocaleString() : '--';
    document.getElementById('read-departure').textContent = date;

    nfcDataDisplay.classList.remove('hidden');
}

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');

    setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 3000);
}

// Set initial date
document.getElementById('departure').value = new Date().toISOString().slice(0, 16);
