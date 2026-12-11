document.addEventListener("DOMContentLoaded", function () {
    var USAR_MODO_PRUEBA_LOCAL = true;
    var API_MOVIMIENTOS_LISTA = "/kalua_gestion/api/movimientos/movimiento_lista.php";
    var API_MOVIMIENTO_ALTA = "/kalua_gestion/api/movimientos/movimiento_alta.php";
    var API_METODOS_PAGO = "/kalua_gestion/api/metodo_pago/mp_lista.php";

    var btnCrear = document.getElementById("btnCrearMovimiento");
    var modal = document.getElementById("modalCrearMovimiento");
    var btnCerrar = document.getElementById("btnCerrarModalMovimiento");
    var btnCancelar = document.getElementById("btnCancelarModalMovimiento");
    var form = document.getElementById("formCrearMovimiento");

    var inputFecha = document.getElementById("movFecha");
    var selectTipo = document.getElementById("movTipo");
    var selectMetodo = document.getElementById("movMetodo");
    var inputValor = document.getElementById("movValor");
    var inputDescripcion = document.getElementById("movDescripcion");
    var checkEsSena = document.getElementById("movEsSena");

    var listaContenedor = document.getElementById("listaMovimientos");
    var botonesFiltro = document.querySelectorAll("#filtrosTipo .btn-filtro");

    if (!modal || !form || !listaContenedor) return;

    var movimientosCache = [];
    var filtroActual = "todos";
    var metodosMap = {};

    function obtenerFechaHoraLocalInput() {
        var ahora = new Date();
        var offsetMs = ahora.getTimezoneOffset() * 60000;
        return new Date(ahora.getTime() - offsetMs).toISOString().slice(0, 16);
    }

    function formatearFechaHora(isoOrSql) {
        if (!isoOrSql) return "-";
        var normalizada = String(isoOrSql).replace(" ", "T");
        var fecha = new Date(normalizada);
        if (isNaN(fecha.getTime())) return String(isoOrSql);
        return fecha.toLocaleString("es-AR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function formatearMonto(valor, tipo) {
        var num = Number(valor) || 0;
        var signo = tipo === "egreso" ? "-" : "+";
        return signo + "$" + num.toLocaleString("es-AR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function obtenerNombreMetodo(idMetodo, nombreMetodoDirecto) {
        if (nombreMetodoDirecto) return nombreMetodoDirecto;
        if (metodosMap[String(idMetodo)]) return metodosMap[String(idMetodo)];
        return idMetodo ? "Método #" + idMetodo : "-";
    }

    function renderizarMovimientos() {
        var filtrados = movimientosCache.filter(function (mov) {
            if (filtroActual === "todos") return true;
            return String(mov.tipo_mov || "").toLowerCase() === filtroActual;
        });

        listaContenedor.innerHTML = "";

        if (filtrados.length === 0) {
            var vacio = document.createElement("div");
            vacio.className = "estado-vacio";
            vacio.textContent = "No hay movimientos registrados para mostrar.";
            listaContenedor.appendChild(vacio);
            return;
        }

        filtrados.forEach(function (mov) {
            var tipo = String(mov.tipo_mov || "").toLowerCase() === "egreso" ? "egreso" : "ingreso";
            var esSena = Number(mov.es_sena) === 1 || mov.es_sena === true;

            var card = document.createElement("div");
            card.className = "item-movimiento";

            var info = document.createElement("div");
            info.className = "item-movimiento-info";

            var filaTitulo = document.createElement("div");
            filaTitulo.className = "item-movimiento-titulo";

            var badgeTipo = document.createElement("span");
            badgeTipo.className = "badge-tipo badge-" + tipo;
            badgeTipo.textContent = tipo;
            filaTitulo.appendChild(badgeTipo);

            if (esSena) {
                var badgeSena = document.createElement("span");
                badgeSena.className = "badge-sena";
                badgeSena.textContent = "Seña";
                filaTitulo.appendChild(badgeSena);
            }

            var desc = document.createElement("span");
            desc.textContent = mov.descripcion || "Sin descripción";
            filaTitulo.appendChild(desc);

            var meta = document.createElement("div");
            meta.className = "item-movimiento-meta";
            meta.textContent =
                "#" + (mov.id_movimiento || "-") +
                " · " + formatearFechaHora(mov.fecha_mov) +
                " · " + obtenerNombreMetodo(mov.id_metodo, mov.nombre_metodo);

            info.appendChild(filaTitulo);
            info.appendChild(meta);

            var derecha = document.createElement("div");
            derecha.className = "item-movimiento-derecha";

            var monto = document.createElement("span");
            monto.className = "monto-" + tipo;
            monto.textContent = formatearMonto(mov.valor, tipo);

            derecha.appendChild(monto);
            card.appendChild(info);
            card.appendChild(derecha);

            listaContenedor.appendChild(card);
        });
    }

    function cargarMetodosPago() {
        if (!selectMetodo) return;

        var metodosBase = [
            { id_metodo: 1, nombre_metodo: "Efectivo" },
            { id_metodo: 2, nombre_metodo: "Transferencia" },
            { id_metodo: 3, nombre_metodo: "Tarjeta" }
        ];

        function poblarSelect(lista) {
            selectMetodo.innerHTML = '<option value="" disabled selected>Seleccionar...</option>';
            metodosMap = {};
            lista.forEach(function (m) {
                metodosMap[String(m.id_metodo)] = m.nombre_metodo;
                var opt = document.createElement("option");
                opt.value = m.id_metodo;
                opt.textContent = m.nombre_metodo;
                selectMetodo.appendChild(opt);
            });
        }

        if (USAR_MODO_PRUEBA_LOCAL) {
            poblarSelect(metodosBase);
            return;
        }

        fetch(API_METODOS_PAGO)
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                var lista = (data && (data.metodos || data.datos)) || metodosBase;
                poblarSelect(lista);
            })
            .catch(function () {
                poblarSelect(metodosBase);
            });
    }

    function cargarMovimientos() {
        if (USAR_MODO_PRUEBA_LOCAL) {
            movimientosCache = [];
            renderizarMovimientos();
            return;
        }

        fetch(API_MOVIMIENTOS_LISTA)
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                if (!data || !data.ok) {
                    throw new Error((data && data.error) || "Error al obtener movimientos");
                }
                movimientosCache = Array.isArray(data.movimientos) ? data.movimientos : [];
                renderizarMovimientos();
            })
            .catch(function (err) {
                console.error(err);
                listaContenedor.innerHTML = '<div class="estado-vacio">No se pudieron cargar los movimientos.</div>';
            });
    }

    function abrirModal() {
        form.reset();
        if (inputFecha) {
            inputFecha.value = obtenerFechaHoraLocalInput();
        }
        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");
        if (selectTipo) selectTipo.focus();
    }

    function cerrarModal() {
        modal.classList.remove("activo");
        modal.setAttribute("aria-hidden", "true");
    }

    if (btnCrear) btnCrear.addEventListener("click", abrirModal);
    if (btnCerrar) btnCerrar.addEventListener("click", cerrarModal);
    if (btnCancelar) btnCancelar.addEventListener("click", cerrarModal);

    modal.addEventListener("click", function (e) {
        if (e.target === modal) cerrarModal();
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal.classList.contains("activo")) {
            cerrarModal();
        }
    });

    botonesFiltro.forEach(function (btn) {
        btn.addEventListener("click", function () {
            botonesFiltro.forEach(function (b) { b.classList.remove("activo"); });
            btn.classList.add("activo");
            filtroActual = btn.getAttribute("data-filtro") || "todos";
            renderizarMovimientos();
        });
    });

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        var fechaRaw = inputFecha ? inputFecha.value : "";
        var fechaSql = fechaRaw ? fechaRaw.replace("T", " ") + ":00" : "";
        var tipo = selectTipo ? selectTipo.value : "";
        var idMetodo = selectMetodo ? Number(selectMetodo.value) : 0;
        var valor = inputValor ? Number(inputValor.value) : 0;
        var descripcion = inputDescripcion ? inputDescripcion.value.trim() : "";
        var esSena = checkEsSena && checkEsSena.checked ? 1 : 0;

        if (!fechaSql || !tipo || !idMetodo || !(valor > 0)) {
            alert("Completá fecha, tipo de movimiento, método de pago y un valor mayor a 0.");
            return;
        }

        var payload = {
            fecha_mov: fechaSql,
            tipo_mov: tipo,
            es_sena: esSena,
            descripcion: descripcion,
            id_metodo: idMetodo,
            valor: Number(valor.toFixed(2))
        };

        var btnSubmit = form.querySelector('button[type="submit"]');
        if (btnSubmit) btnSubmit.disabled = true;

        if (USAR_MODO_PRUEBA_LOCAL) {
            var nuevoId = movimientosCache.length + 1;
            movimientosCache.unshift({
                id_movimiento: nuevoId,
                fecha_mov: payload.fecha_mov,
                tipo_mov: payload.tipo_mov,
                es_sena: payload.es_sena,
                descripcion: payload.descripcion,
                id_metodo: payload.id_metodo,
                valor: payload.valor
            });
            renderizarMovimientos();
            cerrarModal();
            if (btnSubmit) btnSubmit.disabled = false;
            return;
        }

        fetch(API_MOVIMIENTO_ALTA, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        })
            .then(function (resp) { return resp.json(); })
            .then(function (data) {
                if (!data || !data.ok) {
                    throw new Error((data && data.error) || "No se pudo guardar el movimiento");
                }
                cargarMovimientos();
                cerrarModal();
            })
            .catch(function (err) {
                alert(err.message || "Error al guardar el movimiento");
            })
            .finally(function () {
                if (btnSubmit) btnSubmit.disabled = false;
            });
    });

    cargarMetodosPago();
    cargarMovimientos();
});