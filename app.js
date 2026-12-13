// Datos iniciales del MVP (se guardan en localStorage para persistencia)
const RUTAS_INICIALES = [
    {
        id: 1,
        nombre: "Ruta Portal Norte",
        placa: "Bus HJK-123",
        salida: "06:15 AM",
        llegada: "07:05 AM",
        paradas: ["Portal Norte", "Calle 142", "Calle 100", "Campus Universitario"],
        estado: "operativo",
        nota: "Recorrido operando con normalidad.",
        alertaActiva: false
    },
    {
        id: 2,
        nombre: "Ruta Calle 80",
        placa: "Bus MNO-456",
        salida: "06:30 AM",
        llegada: "07:25 AM",
        paradas: ["Portal 80", "Av. Boyacá", "Av. 68", "Campus Universitario"],
        estado: "retrasado",
        nota: "Retraso aproximado de 10 minutos por tráfico denso en la Calle 80.",
        alertaActiva: false
    },
    {
        id: 3,
        nombre: "Ruta Américas / Fontibón",
        placa: "Bus PQR-789",
        salida: "06:45 AM",
        llegada: "07:40 AM",
        paradas: ["Portal Américas", "Av. Cali", "Fontibón Centro", "Campus Universitario"],
        estado: "operativo",
        nota: "Vehículo alistado y listo para despacho.",
        alertaActiva: false
    }
];

const NOTIFS_INICIALES = [
    {
        titulo: "Retraso en Ruta Calle 80",
        mensaje: "El móvil MNO-456 reporta congestión vehicular (+10 min).",
        tipo: "retrasado",
        hora: "06:22 AM"
    },
    {
        titulo: "Inicio de operación",
        mensaje: "Todas las rutas de la franja matutina están habilitadas.",
        tipo: "operativo",
        hora: "05:50 AM"
    }
];

// Estado de la aplicación
let rutas = JSON.parse(localStorage.getItem("movicampus_rutas")) || structuredClone(RUTAS_INICIALES);
let notificaciones = JSON.parse(localStorage.getItem("movicampus_notifs")) || structuredClone(NOTIFS_INICIALES);
let rolActual = "estudiante";
let filtroActual = "todas";
let rutaSeleccionadaId = null;

function guardarDatos() {
    localStorage.setItem("movicampus_rutas", JSON.stringify(rutas));
    localStorage.setItem("movicampus_notifs", JSON.stringify(notificaciones));
}

function etiquetaEstado(estado) {
    if (estado === "operativo") return "Móvil operativo";
    if (estado === "retrasado") return "Móvil retrasado";
    return "Novedad en vía";
}

function mostrarToast(mensaje) {
    const toast = document.getElementById("toast");
    toast.textContent = mensaje;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 2800);
}

function cambiarSubVista(vistaId) {
    document.querySelectorAll(".sub-view").forEach(v => v.classList.add("hidden"));
    document.getElementById(vistaId).classList.remove("hidden");
}

// LOGIN
document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    rolActual = document.getElementById("role-select").value;

    document.getElementById("view-login").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    document.getElementById("role-badge").textContent = rolActual === "estudiante" ? "Estudiante" : "Operador";

    actualizarBadgeNotifs();

    if (rolActual === "estudiante") {
        cambiarSubVista("view-student");
        renderRutasEstudiante();
    } else {
        cambiarSubVista("view-operator");
        renderPanelOperador();
    }
});

// CERRAR SESIÓN
document.getElementById("btn-logout").addEventListener("click", () => {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("view-login").classList.remove("hidden");
});

// RENDERIZADO ESTUDIANTE
function renderRutasEstudiante() {
    const lista = document.getElementById("routes-list");
    const textoBusqueda = document.getElementById("search-input").value.toLowerCase();

    const filtradas = rutas.filter(r => {
        const coincideTexto = r.nombre.toLowerCase().includes(textoBusqueda) ||
                              r.paradas.some(p => p.toLowerCase().includes(textoBusqueda));
        const coincideEstado = filtroActual === "todas" || r.estado === filtroActual;
        return coincideTexto && coincideEstado;
    });

    if (filtradas.length === 0) {
        lista.innerHTML = `<p style="text-align:center; color:#6B7280; padding:1rem;">No se encontraron rutas con ese criterio.</p>`;
        return;
    }

    lista.innerHTML = filtradas.map(r => `
        <article class="route-card" onclick="abrirDetalle(${r.id})">
            <div class="route-info">
                <h4>${r.nombre}</h4>
                <p>Próxima salida: ${r.salida} • ${r.placa}</p>
                ${r.alertaActiva ? `<div class="route-alert-tag">🔔 Alerta activada</div>` : ""}
            </div>
            <div class="route-status status-${r.estado}">
                <span class="indicator"></span> ${etiquetaEstado(r.estado)}
            </div>
        </article>
    `).join("");
}

document.getElementById("search-input").addEventListener("input", renderRutasEstudiante);

document.querySelectorAll(".filter-chip").forEach(chip => {
    chip.addEventListener("click", () => {
        document.querySelectorAll(".filter-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        filtroActual = chip.dataset.filter;
        renderRutasEstudiante();
    });
});

// DETALLE DE RUTA
window.abrirDetalle = function(id) {
    rutaSeleccionadaId = id;
    const ruta = rutas.find(r => r.id === id);

    document.getElementById("detail-name").textContent = ruta.nombre;
    document.getElementById("detail-bus").textContent = `Vehículo asignado: ${ruta.placa}`;
    document.getElementById("detail-schedule").textContent = `Salida: ${ruta.salida} | Llegada estimada: ${ruta.llegada}`;
    document.getElementById("detail-note-box").textContent = `Estado actual: ${ruta.nota}`;

    const pill = document.getElementById("detail-status-pill");
    pill.className = `route-status status-${ruta.estado}`;
    pill.innerHTML = `<span class="indicator"></span> ${etiquetaEstado(ruta.estado)}`;

    document.getElementById("detail-stops").innerHTML = ruta.paradas.map(p => `<li>${p}</li>`).join("");

    const btnAlerta = document.getElementById("btn-toggle-alert");
    if (ruta.alertaActiva) {
        btnAlerta.textContent = "✅ Alerta activada (clic para desactivar)";
        btnAlerta.className = "btn btn-alert-active";
    } else {
        btnAlerta.textContent = "🔔 Activar alerta de proximidad";
        btnAlerta.className = "btn btn-primary";
    }

    cambiarSubVista("view-detail");
};

document.getElementById("btn-toggle-alert").addEventListener("click", () => {
    const ruta = rutas.find(r => r.id === rutaSeleccionadaId);
    ruta.alertaActiva = !ruta.alertaActiva;
    guardarDatos();
    abrirDetalle(rutaSeleccionadaId);
    mostrarToast(ruta.alertaActiva ? `Alerta activada para ${ruta.nombre}` : "Alerta desactivada");
});

document.getElementById("btn-back-student").addEventListener("click", () => {
    cambiarSubVista("view-student");
    renderRutasEstudiante();
});

// PANEL OPERADOR
function renderPanelOperador() {
    const select = document.getElementById("operator-route-select");
    select.innerHTML = rutas.map(r => `<option value="${r.id}">${r.nombre} (${r.placa})</option>`).join("");

    const fleetList = document.getElementById("operator-fleet-list");
    fleetList.innerHTML = rutas.map(r => `
        <div class="route-card" style="cursor:default;">
            <div class="route-info">
                <h4>${r.nombre}</h4>
                <p>${r.nota}</p>
            </div>
            <div class="route-status status-${r.estado}">
                <span class="indicator"></span> ${etiquetaEstado(r.estado)}
            </div>
        </div>
    `).join("");
}

window.actualizarEstadoOperador = function(nuevoEstado) {
    const idRuta = Number(document.getElementById("operator-route-select").value);
    const notaInput = document.getElementById("operator-note").value.trim();
    const ruta = rutas.find(r => r.id === idRuta);

    const mensajesDefecto = {
        operativo: "Operando con normalidad y en horario.",
        retrasado: "Tráfico pesado en el corredor vial. Retraso estimado de 15 min.",
        novedad: "Novedad operativa en vía. Despacho alterno en coordinación."
    };

    ruta.estado = nuevoEstado;
    ruta.nota = notaInput || mensajesDefecto[nuevoEstado];

    const horaActual = new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
    notificaciones.unshift({
        titulo: `${ruta.nombre}: ${etiquetaEstado(nuevoEstado)}`,
        mensaje: ruta.nota,
        tipo: nuevoEstado,
        hora: horaActual
    });

    guardarDatos();
    document.getElementById("operator-note").value = "";
    renderPanelOperador();
    actualizarBadgeNotifs();
    mostrarToast(`Estado de ${ruta.nombre} actualizado y guardado.`);
};

document.getElementById("btn-reset-demo").addEventListener("click", () => {
    rutas = structuredClone(RUTAS_INICIALES);
    notificaciones = structuredClone(NOTIFS_INICIALES);
    guardarDatos();
    renderPanelOperador();
    actualizarBadgeNotifs();
    mostrarToast("Datos de demostración restablecidos.");
});

// NOTIFICACIONES
function actualizarBadgeNotifs() {
    document.getElementById("notif-count").textContent = notificaciones.length;
}

document.getElementById("btn-nav-notifs").addEventListener("click", () => {
    const list = document.getElementById("notifs-list");
    list.innerHTML = notificaciones.map(n => `
        <div class="notif-card ${n.tipo}">
            <h4>${n.titulo}</h4>
            <p>${n.mensaje}</p>
            <span class="notif-time">${n.hora}</span>
        </div>
    `).join("");
    cambiarSubVista("view-notifs");
});

document.getElementById("btn-back-from-notifs").addEventListener("click", () => {
    if (rolActual === "estudiante") {
        cambiarSubVista("view-student");
        renderRutasEstudiante();
    } else {
        cambiarSubVista("view-operator");
        renderPanelOperador();
    }
});