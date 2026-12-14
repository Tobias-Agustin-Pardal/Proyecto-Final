document.addEventListener("DOMContentLoaded", function () {
    var API_RESERVAS_LISTA = "/kalua_gestion/api/reservas/lista.php";
    var API_RESERVA_BAJA = "/kalua_gestion/api/reservas/baja.php";
    var API_RESERVA_MODIFICAR = "/kalua_gestion/api/reservas/modificar.php";
    var API_CABANAS_LISTA = "/kalua_gestion/api/cabana/cabana_lista.php";
    var API_RESERVA_CAMBIAR_ESTADO = "/kalua_gestion/api/reservas/cambiar_estado.php";

    var contenedor = document.querySelector(".cont-alquileres");
    var filtroNombre = document.getElementById("filtroNombre");
    var filtroCabana = document.getElementById("filtroCabana");
    var filtroEstado = document.getElementById("filtroEstado");
    var filtroFecha = document.getElementById("filtroFecha");
    var btnLimpiarFiltros = document.getElementById("btnLimpiarFiltros");

    if (!contenedor) return;

    var reservasCache = [];
    var reservasPorId = {};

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

    function normalizarEstadoFiltro(estado) {
        var e = String(estado || "pendiente").toLowerCase().trim();
        if (e === "cancelada" || e === "cancelado" || e === "baja") return "cancelada";
        if (e === "finalizada" || e === "finalizado") return "finalizada";
        if (e === "en_curso" || e === "en curso" || e === "curso" || e === "activa" || e === "confirmada") {
            return "curso";
        }
        return "pendiente";
    }

    function normalizarValorSelectEstado(valor) {
        var v = String(valor || "todos").toLowerCase().trim();
        if (v === "cancelada" || v === "canceladas" || v === "baja") return "cancelada";
        if (v === "finalizada" || v === "finalizadas" || v === "finalizado") return "finalizada";
        if (v === "en_curso" || v === "en curso" || v === "curso") return "curso";
        if (v === "pendiente" || v === "pendientes") return "pendiente";
        return "todos";
    }

    function estadoParaApi(estadoNorm) {
        if (estadoNorm === "curso") return "en curso";
        if (estadoNorm === "finalizada") return "finalizada";
        if (estadoNorm === "cancelada") return "cancelada";
        return "pendiente";
    }

    function siguienteEstadoCiclo(estadoNorm) {
        if (estadoNorm === "pendiente") return "en curso";
        if (estadoNorm === "curso") return "finalizada";
        return "pendiente";
    }

    function mapearEstadoReserva(estado) {
        var norm = normalizarEstadoFiltro(estado);
        if (norm === "cancelada") {
            return { claseExtra: " finalizada", texto: "Cancelada" };
        }
        if (norm === "finalizada") {
            return { claseExtra: " finalizada", texto: "Finalizada" };
        }
        if (norm === "curso") {
            return { claseExtra: "", texto: "En curso" };
        }
        return { claseExtra: " pendiente", texto: "Pendiente" };
    }

    function cargarOpcionesFiltroCabanas() {
        if (!filtroCabana) return;
        fetch(API_CABANAS_LISTA)
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                if (!data || !data.ok || !Array.isArray(data.cabanas)) return;
                var valorActual = filtroCabana.value || "todas";
                filtroCabana.innerHTML = '<option value="todas">Todas las cabañas</option>';
                for (var i = 0; i < data.cabanas.length; i++) {
                    var cab = data.cabanas[i];
                    var opt = document.createElement("option");
                    opt.value = String(cab.id_cabana);
                    opt.textContent = cab.nombre_cabana || ("Cabaña #" + cab.id_cabana);
                    filtroCabana.appendChild(opt);
                }
                filtroCabana.value = valorActual;
            })
            .catch(function () {
                // Mantiene la opción por defecto si falla
            });
    }

    function crearSwitchEstado(res, estadoNorm) {
        var wrap = document.createElement("div");
        wrap.className = "switch-estado-reserva";
        wrap.setAttribute("data-id-reserva", res.id_reserva);

        var opciones = [
            { key: "pendiente", label: "Pendiente" },
            { key: "curso", label: "En curso" },
            { key: "finalizada", label: "Finalizada" }
        ];

        for (var i = 0; i < opciones.length; i++) {
            var op = opciones[i];
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "opcion-estado" + (estadoNorm === op.key ? " activo" : "");
            btn.setAttribute("data-accion", "cambiar_estado");
            btn.setAttribute("data-estado", estadoParaApi(op.key));
            btn.setAttribute("data-id-reserva", res.id_reserva);
            btn.textContent = op.label;
            if (estadoNorm === "cancelada") {
                btn.disabled = true;
            }
            wrap.appendChild(btn);
        }

        return wrap;
    }

    function crearTarjetaReserva(res) {
        var nombreCompleto = ((res.nombre_cliente || "") + " " + (res.apellido_cliente || "")).trim() || ("DNI " + (res.dni_cliente || ""));
        var iniciales = obtenerIniciales(res.nombre_cliente, res.apellido_cliente);
        var nombreCabana = res.nombre_cabana || (res.id_cabana ? "Cabaña #" + res.id_cabana : "Sin cabaña");
        var estadoNorm = normalizarEstadoFiltro(res.estado_reserva);
        var estadoInfo = mapearEstadoReserva(res.estado_reserva);
        var noches = calcularNoches(res.fecha_inicio, res.fecha_fin);
        var horaDesde = String(res.fecha_inicio || "").slice(11, 16);
        var horaHasta = String(res.fecha_fin || "").slice(11, 16);

        var rangoFechas =
            formatearFechaCorta(res.fecha_inicio) + " " + horaDesde +
            " al " +
            formatearFechaCorta(res.fecha_fin) + " " + horaHasta +
            " (" + noches + (noches === 1 ? " día)" : " días)");

        var tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-alq" + (estadoNorm === "cancelada" ? " cancelada" : "");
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

        acciones.appendChild(crearSwitchEstado(res, estadoNorm));

        var btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-accion";
        btnEditar.title = "Editar reserva";
        btnEditar.setAttribute("data-accion", "editar");
        btnEditar.setAttribute("data-id-reserva", res.id_reserva);
        btnEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';

        var btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-accion eliminar";
        btnEliminar.title = "Cancelar reserva";
        btnEliminar.setAttribute("data-accion", "eliminar");
        btnEliminar.setAttribute("data-id-reserva", res.id_reserva);
        btnEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';

        acciones.appendChild(btnEditar);
        acciones.appendChild(btnEliminar);

        tarjeta.appendChild(izq);
        tarjeta.appendChild(centro);
        tarjeta.appendChild(acciones);

        return tarjeta;
    }

    function obtenerReservasFiltradas() {
        var texto = filtroNombre ? filtroNombre.value.trim().toLowerCase() : "";
        var cabSel = filtroCabana ? filtroCabana.value : "todas";
        var estSel = filtroEstado ? normalizarValorSelectEstado(filtroEstado.value) : "todos";
        var fechaSel = filtroFecha ? filtroFecha.value : "";

        return reservasCache.filter(function (res) {
            var estadoResNorm = normalizarEstadoFiltro(res.estado_reserva);

            if (estSel === "todos") {
                if (estadoResNorm === "cancelada") return false;
            } else {
                if (estadoResNorm !== estSel) return false;
            }

            if (texto) {
                var full = ((res.nombre_cliente || "") + " " + (res.apellido_cliente || "") + " " + (res.dni_cliente || "")).toLowerCase();
                if (full.indexOf(texto) === -1) return false;
            }

            if (cabSel && cabSel !== "todas") {
                if (String(res.id_cabana || "") !== String(cabSel)) return false;
            }

            if (fechaSel) {
                var ini = String(res.fecha_inicio || "").slice(0, 10);
                var fin = String(res.fecha_fin || "").slice(0, 10);
                if (!ini || !fin || fechaSel < ini || fechaSel > fin) return false;
            }

            return true;
        });
    }

    function renderizarReservas() {
        var lista = obtenerReservasFiltradas();
        contenedor.innerHTML = "";

        if (!lista.length) {
            contenedor.innerHTML = '<div class="tarjeta-alq"><span class="descripcion">No hay reservas que coincidan con el filtro.</span></div>';
            return;
        }

        for (var i = 0; i < lista.length; i++) {
            contenedor.appendChild(crearTarjetaReserva(lista[i]));
        }
    }

    function cambiarEstadoReserva(idReserva, estadoDestino) {
        if (!idReserva) return;
        var resActual = reservasPorId[String(idReserva)];
        var estadoActualNorm = resActual ? normalizarEstadoFiltro(resActual.estado_reserva) : "pendiente";
        var nuevoEstado = estadoDestino || siguienteEstadoCiclo(estadoActualNorm);

        fetch(API_RESERVA_CAMBIAR_ESTADO, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id_reserva: Number(idReserva),
                estado_reserva: nuevoEstado
            })
        })
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                if (!data || !data.ok) {
                    throw new Error((data && data.error) || "No se pudo cambiar el estado de la reserva");
                }
                window.cargarReservas();
                if (typeof window.cargarCabanasSelect === "function") {
                    window.cargarCabanasSelect();
                }
            })
            .catch(function (err) {
                alert(err.message || "Error al actualizar el estado");
            });
    }

    function darDeBajaReserva(idReserva) {
        if (!idReserva) return;
        if (!confirm("¿Querés cancelar la reserva #" + idReserva + "?")) return;

        fetch(API_RESERVA_BAJA, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_reserva: Number(idReserva) })
        })
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                if (!data || !data.ok) {
                    throw new Error((data && data.error) || "No se pudo cancelar la reserva");
                }
                window.cargarReservas();
            })
            .catch(function (err) {
                alert(err.message || "Error al cancelar la reserva");
            });
    }

    window.guardarModificacionReserva = function (payloadMod) {
        return fetch(API_RESERVA_MODIFICAR, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payloadMod)
        }).then(function (resp) {
            return resp.json().then(function (data) {
                if (!resp.ok || !data || !data.ok) {
                    throw new Error((data && data.error) || "No se pudo modificar la reserva");
                }
                window.cargarReservas();
                return data;
            });
        });
    };

    window.abrirEdicionReserva = function (idReserva) {
        var res = reservasPorId[String(idReserva)];
        if (!res) return;

        var modal = document.getElementById("modalNuevaReserva");
        var form = document.getElementById("formNuevaReserva");
        if (!modal || !form) return;

        form.setAttribute("data-edit-id", res.id_reserva);
        form.setAttribute("data-edit-estado", res.estado_reserva || "pendiente");

        var titulo = document.getElementById("tituloModalReserva");
        if (titulo) titulo.textContent = "Modificar Reserva #" + res.id_reserva;

        var selCab = document.getElementById("resCabana");
        var inpNom = document.getElementById("resNombre");
        var inpApe = document.getElementById("resApellido");
        var inpDni = document.getElementById("resDni");
        var inpTel = document.getElementById("resTelefono");
        var inpMail = document.getElementById("resMail");
        var inpDesde = document.getElementById("resFechaDesde");
        var inpHasta = document.getElementById("resFechaHasta");
        var inpHoraDesde = document.getElementById("resHoraDesde");
        var inpHoraHasta = document.getElementById("resHoraHasta");

        if (inpNom) inpNom.value = res.nombre_cliente || "";
        if (inpApe) inpApe.value = res.apellido_cliente || "";
        if (inpDni) inpDni.value = res.dni_cliente || "";
        if (inpTel) inpTel.value = res.telefono_cliente || "";
        if (inpMail) inpMail.value = res.mail_cliente || "";
        if (inpDesde) inpDesde.value = String(res.fecha_inicio || "").slice(0, 10);
        if (inpHasta) inpHasta.value = String(res.fecha_fin || "").slice(0, 10);

        if (inpHoraDesde) {
            inpHoraDesde.value = String(res.fecha_inicio || "").slice(11, 16) || "14:00";
        }

        if (inpHoraHasta) {
            inpHoraHasta.value = String(res.fecha_fin || "").slice(11, 16) || "10:00";
        }

        if (typeof window.limpiarBurbujasServicios === "function") {
            window.limpiarBurbujasServicios();
        }

        if (Array.isArray(res.servicios) && typeof window.agregarBurbujaServicio === "function") {
            for (var j = 0; j < res.servicios.length; j++) {
                window.agregarBurbujaServicio(res.servicios[j]);
            }
        }

        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");

        if (typeof window.cargarCabanasSelect === "function") {
            window.cargarCabanasSelect(res.id_cabana).then(function () {
                if (selCab && res.id_cabana) selCab.value = String(res.id_cabana);
                if (typeof window.recalcularMontos === "function") {
                    window.recalcularMontos();
                }
            });
        } else {
            if (selCab && res.id_cabana) selCab.value = String(res.id_cabana);
            if (typeof window.recalcularMontos === "function") {
                window.recalcularMontos();
            }
        }
    };

    contenedor.addEventListener("click", function (e) {
        var btnEstado = e.target.closest('[data-accion="cambiar_estado"]');
        if (btnEstado) {
            var idResEstado = btnEstado.getAttribute("data-id-reserva");
            var estDestino = btnEstado.getAttribute("data-estado");
            cambiarEstadoReserva(idResEstado, estDestino);
            return;
        }

        var btn = e.target.closest(".btn-accion");
        if (!btn) return;
        var idReserva = btn.getAttribute("data-id-reserva");
        if (!idReserva) return;

        if (btn.classList.contains("eliminar") || btn.getAttribute("data-accion") === "eliminar") {
            darDeBajaReserva(idReserva);
        } else {
            window.abrirEdicionReserva(idReserva);
        }
    });

    if (filtroNombre) filtroNombre.addEventListener("input", renderizarReservas);
    if (filtroCabana) filtroCabana.addEventListener("change", renderizarReservas);
    if (filtroEstado) filtroEstado.addEventListener("change", renderizarReservas);
    if (filtroFecha) filtroFecha.addEventListener("change", renderizarReservas);

    if (btnLimpiarFiltros) {
        btnLimpiarFiltros.addEventListener("click", function () {
            if (filtroNombre) filtroNombre.value = "";
            if (filtroCabana) filtroCabana.value = "todas";
            if (filtroEstado) filtroEstado.value = "todos";
            if (filtroFecha) filtroFecha.value = "";
            renderizarReservas();
        });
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

                reservasCache = data.reservas;
                reservasPorId = {};
                for (var i = 0; i < reservasCache.length; i++) {
                    reservasPorId[String(reservasCache[i].id_reserva)] = reservasCache[i];
                }

                renderizarReservas();
            })
            .catch(function (err) {
                console.error("Error al cargar reservas:", err);
            });
    };

    cargarOpcionesFiltroCabanas();
    window.cargarReservas();
});