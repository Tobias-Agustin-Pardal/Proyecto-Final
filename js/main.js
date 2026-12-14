const contenedorIz = document.querySelector(".cont-iz");
const opcionesIzq = document.querySelectorAll(".opcion-iz");

window.addEventListener("scroll", () => {
  const pasoLimite = window.scrollY > 100;

  // 2. Recorrás la lista y le aplicás la nueva clase a cada uno
  opcionesIzq.forEach(elemento => {
    elemento.classList.toggle("achicar", pasoLimite);
  });
  contenedorIz.classList.toggle("achicar", pasoLimite)
}, { passive: true });

document.addEventListener("DOMContentLoaded", function () {
    const elCabanasLibres = document.getElementById("kpiCabanasLibres");
    const elAlquileresPend = document.getElementById("kpiAlquileresPendientes");
    const elIngresosMes = document.getElementById("kpiIngresosMes");

    // Si no estamos en index.html, salimos sin hacer nada
    if (!elCabanasLibres && !elAlquileresPend && !elIngresosMes) return;

    const API_CABANAS = "/kalua_gestion/api/cabana/cabana_lista.php";
    const API_RESERVAS = "/kalua_gestion/api/reservas/lista.php";       // Ajustá al nombre real de tu archivo PHP
    const API_MOVIMIENTOS = "/kalua_gestion/api/movimientos/movimiento_lista.php"; // Ajustá al nombre real de tu archivo PHP

    function formatearPesos(monto) {
        const num = Number(monto) || 0;
        return "$" + num.toLocaleString("es-AR", {
            minimumFractionDigits: num % 1 === 0 ? 0 : 2,
            maximumFractionDigits: 2
        });
    }

    // 1. Calcular Cabañas Libres (reutilizando tu API actual)
    async function actualizarCabanasLibres() {
        if (!elCabanasLibres) return;
        try {
            const resp = await fetch(API_CABANAS);
            const data = await resp.json();

            if (data && data.ok && Array.isArray(data.cabanas)) {
                const libres = data.cabanas.filter(function (cab) {
                    return String(cab.estado_cabana || "").toLowerCase().trim() === "disponible";
                }).length;

                elCabanasLibres.textContent = libres;
            }
        } catch (err) {
            console.error("Error al obtener cabañas libres:", err);
        }
    }

    // 2. Calcular Alquileres Pendientes
    async function actualizarAlquileresPendientes() {
        if (!elAlquileresPend) return;
        try {
            const resp = await fetch(API_RESERVAS);
            const data = await resp.json();

            if (data && data.ok && Array.isArray(data.reservas)) {
                const hoy = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

                const pendientes = data.reservas.filter(function (res) {
                    const estado = String(res.estado_reserva || "").toLowerCase().trim();
                    // Cuenta si está marcada como pendiente o si aún no finalizó
                    return estado === "pendiente" || (estado !== "cancelada" && res.fecha_inicio >= hoy);
                }).length;

                elAlquileresPend.textContent = pendientes;
            }
        } catch (err) {
            console.error("Error al obtener alquileres pendientes:", err);
        }
    }

    // 3. Calcular Ingresos del Mes Actual
    async function actualizarIngresosMes() {
        if (!elIngresosMes) return;
        try {
            const resp = await fetch(API_MOVIMIENTOS);
            const data = await resp.json();

            if (data && data.ok && Array.isArray(data.movimientos)) {
                const ahora = new Date();
                const mesActual = ahora.getMonth();     // 0 - 11
                const anioActual = ahora.getFullYear(); // ej. 2026

                const totalIngresos = data.movimientos.reduce(function (acumulado, mov) {
                    const tipo = String(mov.tipo_mov || "").toLowerCase().trim();
                    if (tipo !== "ingreso" && tipo !== "egreso") return acumulado;

                    const fechaRaw = String(mov.fecha_mov || "").replace(" ", "T");
                    const fecha = new Date(fechaRaw);
                    if (!isNaN(fecha.getTime()) && fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual) {
                        const monto = Math.abs(Number(mov.valor) || 0);
                        return tipo === "egreso" ? acumulado - monto : acumulado + monto;
                    }
                    return acumulado;
                }, 0);

                elIngresosMes.textContent = formatearPesos(totalIngresos);
            }
        } catch (err) {
            console.error("Error al obtener ingresos del mes:", err);
        }
    }

    // Ejecutar las 3 consultas en paralelo al cargar el Panel Principal
    actualizarCabanasLibres();
    actualizarAlquileresPendientes();
    actualizarIngresosMes();
});