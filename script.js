const STORAGE_KEY = "Reserva_de_Mesas_Premium";
const TOTAL_MESAS = 12;

// 1. CARGAR Y GUARDAR (PERSISTENCIA)
function cargarReservas() {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return [];
    try {
        return JSON.parse(s);
    } catch (e) {
        return [];
    }
}

function guardarReservas(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let reservas = cargarReservas();

// 2. UTILIDADES
function idCorto() {
    return Date.now().toString(36).slice(-6).toUpperCase();
}

function formatearFechaHora(iso) {
    const opciones = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(iso).toLocaleString('es-ES', opciones);
}

// 3. RENDERIZAR MESAS CON TU IMAGEN
function renderMesas() {
    const cont = document.getElementById('tables');
    if (!cont) return;
    cont.innerHTML = '';

    for (let i = 1; i <= TOTAL_MESAS; i++) {
        const card = document.createElement('div');
        card.className = 'tableCard';

        const ahora = new Date().getTime();
        // Buscamos si la mesa está ocupada en este momento exacto o futuro próximo
        const proxima = reservas
            .filter(r => r.table === i && new Date(r.datetime).getTime() >= ahora && r.status !== 'cancelada')
            .sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];

        card.innerHTML = `
            <img src="reserva_imagen2.jpeg" alt="Mesa ${i}">
            <div class="tableName">Mesa ${i}</div>
            <div class="tableDesc">${proxima ? 'Ocupada: ' + formatearFechaHora(proxima.datetime) : 'Disponible'}</div>
            <button class="btn table-btn" data-table="${i}">${proxima ? 'Liberar' : 'Reservar'}</button>
        `;
        cont.appendChild(card);
    }

    // Eventos de botones
    document.querySelectorAll('.table-btn').forEach(b => {
        b.onclick = () => {
            const mesaId = parseInt(b.getAttribute('data-table'));
            const proxima = reservas
                .filter(r => r.table === mesaId && r.status !== 'cancelada')
                .sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];

            if (proxima) {
                cancelarReserva(proxima.id);
            } else {
                // Abrir formulario o scroll al formulario
                document.getElementById('table').value = mesaId;
                document.getElementById('name').focus();
            }
        };
    });
}

// 4. CREAR RESERVA (CON VALIDACIÓN DE DUPLICADOS Y PERSONAS)
function crearReservaDesdeFormulario(ev) {
    if (ev) ev.preventDefault();

    const name = document.getElementById('name').value.trim();
    const contact = document.getElementById('contact').value.trim();
    const datetime = document.getElementById('datetime').value;
    const table = parseInt(document.getElementById('table').value, 10);
    const personas = document.getElementById('numPersonas')?.value || 1;

    if (!name || !datetime || !table) {
        return alert('Por favor, complete los campos principales.');
    }

    // VALIDACIÓN: No permitir reservas encima de otras (misma mesa, misma fecha/hora)
    const conflicto = reservas.some(r => 
        r.table === table && 
        r.datetime === datetime && 
        r.status !== 'cancelada'
    );

    if (conflicto) {
        return alert('¡Error! Esta mesa ya tiene una reserva para la fecha y hora seleccionada.');
    }

    const nueva = {
        id: idCorto(),
        name,
        contact,
        datetime,
        table,
        personas, // Se agregan personas por mesa
        status: 'reservada',
        createdAt: new Date().toISOString()
    };

    reservas.push(nueva);
    guardarReservas(reservas);
    
    // MENSAJE DE ÉXITO PERSONALIZADO
    alert(`Su reserva ha sido realizada con éxito. Te esperamos\nFecha y Hora: ${formatearFechaHora(datetime)}`);

    if (document.getElementById('formReservation')) {
        document.getElementById('formReservation').reset();
    }
    
    actualizarTodo();
}

// 5. MOSTRAR REPORTE Y CANCELAR
function mostrarReporte() {
    const area = document.getElementById('reportArea');
    if (!area) return;
    area.innerHTML = '';

    const activas = reservas.filter(r => r.status !== 'cancelada');

    if (activas.length === 0) {
        area.innerHTML = '<p style="color:var(--muted)">No hay reservas activas.</p>';
        return;
    }

    activas.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    activas.forEach(r => {
        const card = document.createElement('div');
        card.className = 'report-card';
        card.innerHTML = `
            <h4>Mesa ${r.table} - Ref: ${r.id}</h4>
            <p><strong>Cliente:</strong> ${r.name}</p>
            <p><strong>Personas:</strong> ${r.personas}</p>
            <p><strong>Fecha:</strong> ${formatearFechaHora(r.datetime)}</p>
            <button class="btn" style="border-color:#ff4d4d; color:#ff4d4d; margin-top:10px" 
                onclick="cancelarReserva('${r.id}')">Cancelar Reserva</button>
        `;
        area.appendChild(card);
    });
}

function cancelarReserva(id) {
    if (!confirm('¿Deseas cancelar esta reserva de forma permanente?')) return;
    
    reservas = reservas.map(r => r.id === id ? { ...r, status: 'cancelada' } : r);
    guardarReservas(reservas);
    actualizarTodo();
    alert('Reserva cancelada con éxito.');
}

function actualizarTodo() {
    renderMesas();
    mostrarReporte();
}

// Inicializar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    // Vincular el formulario si existe
    const form = document.getElementById('formReservation');
    if (form) form.onsubmit = crearReservaDesdeFormulario;
    
    actualizarTodo();
});
