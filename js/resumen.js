document.addEventListener("DOMContentLoaded", function () {
    var API_MOVIMIENTOS_RESUMEN = "/kalua_gestion/api/movimientos/movimiento_lista.php?limite=5";
    var API_RESERVAS_RESUMEN = "/kalua_gestion/api/reservas/lista.php";

    var contenedorMov = document.querySelector(".cont-mov .lista-mov");
    var contenedorAlq = document.querySelector(".cont-alq .lista-alq");

    // ==========================================
    // 1. ÚLTIMOS 5 MOVIMIENTOS
    // ==========================================
    function formatearFechaCorta(fechaSql) {
        if (!fechaSql) return "-";
        var limpia = String(fechaSql).replace(" ", "T");
        var dt = new Date(limpia);
        if (isNaN(dt.getTime())) return String(fechaSql);

        var dia = String(dt.getDate()).padStart(2, "0");
        var mes = String(dt.getMonth() + 1).padStart(2, "0");
        var hora = String(dt.getHours()).padStart(2, "0");
        var min = String(dt.getMinutes()).padStart(2, "0");
        return dia + "/" + mes + " • " + hora + ":" + min;
    }

    function formatearMontoEntero(valor, signoPrefijo) {
        var num = Math.abs(Number(valor) || 0);
        return (signoPrefijo || "") + "$" + Math.round(num).toLocaleString("es-AR");
    }

    function crearItemMovimiento(mov) {
        var tipo = String(mov.tipo_mov || "").toLowerCase() === "egreso" ? "egreso" : "ingreso";
        var esSena = Number(mov.es_sena) === 1 || mov.es_sena === true;

        var item = document.createElement("div");
        item.className = "item-mov";

        var iconoWrap = document.createElement("div");
        iconoWrap.className = "mov-icono " + tipo;

        var icono = document.createElement("i");
        icono.className = tipo === "egreso" ? "fa-solid fa-arrow-up" : "fa-solid fa-arrow-down";
        iconoWrap.appendChild(icono);

        var info = document.createElement("div");
        info.className = "mov-info";

        var titulo = document.createElement("span");
        titulo.className = "mov-titulo";
        var textoDesc = mov.descripcion && String(mov.descripcion).trim() !== ""
            ? String(mov.descripcion).trim()
            : (tipo === "egreso" ? "Egreso" : "Ingreso");
        titulo.textContent = esSena ? textoDesc + " (Seña)" : textoDesc;

        var fecha = document.createElement("span");
        fecha.className = "mov-fecha";
        var metodoTexto = mov.nombre_metodo ? " • " + mov.nombre_metodo : "";
        fecha.textContent = formatearFechaCorta(mov.fecha_mov) + metodoTexto;

        info.appendChild(titulo);
        info.appendChild(fecha);

        var monto = document.createElement("span");
        monto.className = "mov-monto " + tipo;
        monto.textContent = formatearMontoEntero(mov.valor, tipo === "egreso" ? "-" : "+");

        item.appendChild(iconoWrap);
        item.appendChild(info);
        item.appendChild(monto);

        return item;
    }

    function cargarUltimosMovimientos() {
        if (!contenedorMov) return;

        fetch(API_MOVIMIENTOS_RESUMEN)
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                var lista = (data && data.ok && Array.isArray(data.movimientos))
                    ? data.movimientos.slice(0, 5)
                    : [];

                contenedorMov.innerHTML = "";

                if (lista.length === 0) {
                    var vacio = document.createElement("div");
                    vacio.className = "item-mov";
                    vacio.textContent = "No hay movimientos recientes.";
                    contenedorMov.appendChild(vacio);
                    return;
                }

                lista.forEach(function (mov) {
                    contenedorMov.appendChild(crearItemMovimiento(mov));
                });
            })
            .catch(function (err) {
                console.error("Error al cargar últimos movimientos:", err);
            });
    }

    // ==========================================
    // 2. ALQUILERES ACTIVOS Y PRÓXIMOS
    // ==========================================
    function obtenerIniciales(nombre, apellido) {
        var n = String(nombre || "").trim();
        var a = String(apellido || "").trim();
        var iniN = n ? n.charAt(0).toUpperCase() : "";
        var iniA = a ? a.charAt(0).toUpperCase() : "";
        return (iniN + iniA) || "RS";
    }

    function formatearFechaCortaa2Digitos(fechaSql) {
        if (!fechaSql) return "--/--/--";
        var soloFecha = String(fechaSql).slice(0, 10);
        var partes = soloFecha.split("-");
        if (partes.length === 3) {
            return partes[2] + "/" + partes[1] + "/" + partes[0].slice(-2);
        }
        return soloFecha;
    }

    function calcularNoches(fechaInicioSql, fechaFinSql) {
        if (!fechaInicioSql || !fechaFinSql) return 0;
        var d1 = new Date(String(fechaInicioSql).slice(0, 10) + "T00:00:00");
        var d2 = new Date(String(fechaFinSql).slice(0, 10) + "T00:00:00");
        if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
        var diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
        return diff > 0 ? diff : 0;
    }

    function normalizarEstadoLabel(estadoRaw) {
        var est = String(estadoRaw || "pendiente").toLowerCase().trim();
        if (est === "en_curso" || est === "en curso") return "En curso";
        if (est === "finalizada" || est === "finalizado") return "Finalizada";
        if (est === "cancelada" || est === "cancelado") return "Cancelada";
        return "Pendiente";
    }

    function crearItemAlquiler(res) {
        var nombre = res.nombre_cliente || res.nombre || "";
        var apellido = res.apellido_cliente || res.apellido || "";
        var nombreCompleto = (nombre + " " + apellido).trim() || "Cliente";
        var iniciales = obtenerIniciales(nombre, apellido);

        var cabanaNombre = res.nombre_cabana || (res.id_cabana ? "Cabaña " + res.id_cabana : "Cabaña");
        var estadoLabel = normalizarEstadoLabel(res.estado_reserva);
        var esPendiente = estadoLabel === "Pendiente";

        var dias = calcularNoches(res.fecha_inicio, res.fecha_fin);
        var rangoTexto =
            formatearFechaCortaa2Digitos(res.fecha_inicio) +
            " al " +
            formatearFechaCortaa2Digitos(res.fecha_fin) +
            " (" + dias + (dias === 1 ? " día)" : " días)");

        var montoNum = res.total_reserva !== undefined
            ? res.total_reserva
            : (res.precio_total !== undefined ? res.precio_total : (res.valor_cabana ? dias * Number(res.valor_cabana) : 0));

        var card = document.createElement("div");
        card.className = "info-alq";

        var izq = document.createElement("div");
        izq.className = "alq-izq";

        var avatar = document.createElement("div");
        avatar.className = "iconos-alq";
        avatar.textContent = iniciales;

        var datos = document.createElement("div");
        datos.className = "datos-cliente";

        var usuario = document.createElement("span");
        usuario.className = "usuario";
        usuario.textContent = nombreCompleto;

        var tag = document.createElement("span");
        tag.className = esPendiente ? "cabana-tag pendiente" : "cabana-tag";
        tag.textContent = cabanaNombre + " • " + estadoLabel;

        datos.appendChild(usuario);
        datos.appendChild(tag);
        izq.appendChild(avatar);
        izq.appendChild(datos);

        var der = document.createElement("div");
        der.className = "alq-der";

        var desc = document.createElement("span");
        desc.className = "descripcion";
        desc.textContent = rangoTexto;

        var monto = document.createElement("span");
        monto.className = "monto-alq";
        monto.textContent = formatearMontoEntero(montoNum, "");

        der.appendChild(desc);
        der.appendChild(monto);

        card.appendChild(izq);
        card.appendChild(der);

        return card;
    }

    function cargarAlquileresResumen() {
        if (!contenedorAlq) return;

        fetch(API_RESERVAS_RESUMEN)
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                var rawLista = (data && data.ok && (Array.isArray(data.reservas) || Array.isArray(data.datos)))
                    ? (data.reservas || data.datos)
                    : [];

                var filtradas = rawLista.filter(function (r) {
                    var est = String(r.estado_reserva || "").toLowerCase().trim();
                    return (
                        est !== "cancelada" &&
                        est !== "cancelado" &&
                        est !== "finalizada" &&
                        est !== "finalizado"
                    );
                }).slice(0, 5);

                contenedorAlq.innerHTML = "";

                if (filtradas.length === 0) {
                    var vacio = document.createElement("div");
                    vacio.className = "info-alq";
                    vacio.textContent = "No hay alquileres activos ni próximos.";
                    contenedorAlq.appendChild(vacio);
                    return;
                }

                filtradas.forEach(function (res) {
                    contenedorAlq.appendChild(crearItemAlquiler(res));
                });
            })
            .catch(function (err) {
                console.error("Error al cargar alquileres en resumen.js:", err);
            });
    }

    cargarUltimosMovimientos();
    cargarAlquileresResumen();
});