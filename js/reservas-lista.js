document.addEventListener("DOMContentLoaded", function () {
    var API_RESERVAS_LISTA = "/kalua_gestion/api/reservas/lista.php";
    var contenedor = document.querySelector(".cont-alquileres");

    if (!contenedor) return;

    function obtenerIniciales(nombre, apellido) {
        var n = String(nombre || "").trim();
        var a = String(apellido || "").trim();
        var ini = (n ? n[0] : "") + (a ? a[0] : "");
        return (ini || "RS").toUpperCase();
    }

    function formatearFechaCorta(fechaStr) {
        if (!fechaStr) return "";
        var partes = String(fechaStr).slice(0, 10).split("-");
        if (partes.length !== 3) return fechaStr;
        return partes[2] + "/" + partes[1] + "/" + partes[0].slice(-2);
    }

    function calcularNoches(desdeStr, hastaStr) {
        if (!desdeStr || !hastaStr) return 0;
        var d1 = new Date(String(desdeStr).slice(0, 10) + "T00:00:00");
        var d2 = new Date(String(hastaStr).slice(0, 10) + "T00:00:00");
        var dias = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
        return dias > 0 ? dias : 0;
    }

    function formatearPesos(monto) {
        return "$" + Math.round(Number(monto) || 0).toLocaleString("es-AR");
    }

    function mapearEstadoReserva(estado) {
        var e = String(estado || "pendiente").toLowerCase().trim();
        if (e === "finalizada" || e === "finalizado") {
            return { claseExtra: " finalizada", texto: "Finalizada" };
        }
        if (e === "en_curso" || e === "en curso" || e === "activa" || e === "confirmada") {
            return { claseExtra: "", texto: "En curso" };
        }
        return { claseExtra: " pendiente", texto: "Próxima" };
    }

    function crearTarjetaReserva(res) {
        var nombreCompleto = ((res.nombre_cliente || "") + " " + (res.apellido_cliente || "")).trim() || ("DNI " + (res.dni_cliente || ""));
        var iniciales = obtenerIniciales(res.nombre_cliente, res.apellido_cliente);
        var nombreCabana = res.nombre_cabana || (res.id_cabana ? "Cabaña #" + res.id_cabana : "Sin cabaña");
        var estadoInfo = mapearEstadoReserva(res.estado_reserva);
        var noches = calcularNoches(res.fecha_inicio, res.fecha_fin);
        var rangoFechas = formatearFechaCorta(res.fecha_inicio) + " al " + formatearFechaCorta(res.fecha_fin) + " (" + noches + (noches === 1 ? " día)" : " días)");

        var tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-alq";
        tarjeta.setAttribute("data-id-reserva", res.id_reserva);

        var izq = document.createElement("div");
        izq.className = "alq-izq";

        var iconos = document.createElement("div");
        iconos.className = "iconos-alq";
        iconos.textContent = iniciales;

        var datosCliente = document.createElement("div");
        datosCliente.className = "datos-cliente";

        var usuario = document.createElement("span");
        usuario.className = "usuario";
        usuario.textContent = nombreCompleto;

        var tagsFila = document.createElement("div");
        tagsFila.className = "tags-fila";

        var cabanaTag = document.createElement("span");
        cabanaTag.className = "cabana-tag" + estadoInfo.claseExtra;
        cabanaTag.textContent = nombreCabana + " • " + estadoInfo.texto;

        var pagoTag = document.createElement("span");
        pagoTag.className = "pago-tag pendiente-pago";
        pagoTag.textContent = "Pendiente";

        tagsFila.appendChild(cabanaTag);
        tagsFila.appendChild(pagoTag);
        datosCliente.appendChild(usuario);
        datosCliente.appendChild(tagsFila);
        izq.appendChild(iconos);
        izq.appendChild(datosCliente);

        var centro = document.createElement("div");
        centro.className = "alq-centro";

        var desc = document.createElement("span");
        desc.className = "descripcion";
        desc.textContent = rangoFechas;

        var monto = document.createElement("span");
        monto.className = "monto-alq";
        monto.textContent = formatearPesos(res.precio_total);

        centro.appendChild(desc);
        centro.appendChild(monto);

        var acciones = document.createElement("div");
        acciones.className = "alq-acciones";

        var btnEditar = document.createElement("button");
        btnEditar.className = "btn-accion";
        btnEditar.title = "Editar reserva";
        btnEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';

        var btnEliminar = document.createElement("button");
        btnEliminar.className = "btn-accion eliminar";
        btnEliminar.title = "Cancelar reserva";
        btnEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';

        acciones.appendChild(btnEditar);
        acciones.appendChild(btnEliminar);

        tarjeta.appendChild(izq);
        tarjeta.appendChild(centro);
        tarjeta.appendChild(acciones);

        return tarjeta;
    }

    window.cargarReservas = function () {
        fetch(API_RESERVAS_LISTA)
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (!data || !data.ok || !Array.isArray(data.reservas)) {
                    throw new Error((data && data.error) || "No se pudieron cargar las reservas");
                }

                contenedor.innerHTML = "";

                if (!data.reservas.length) {
                    contenedor.innerHTML = '<div class="tarjeta-alq"><span class="descripcion">Todavía no hay reservas cargadas.</span></div>';
                    return;
                }

                for (var i = 0; i < data.reservas.length; i++) {
                    contenedor.appendChild(crearTarjetaReserva(data.reservas[i]));
                }
            })
            .catch(function (err) {
                console.error("Error al cargar reservas:", err);
            });
    };

    window.cargarReservas();
});