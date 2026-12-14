
document.addEventListener("DOMContentLoaded", function () {
    var API_CABANAS_LISTA = "/kalua_gestion/api/cabana/cabana_lista.php";
    var API_RESERVA_ALTA = "/kalua_gestion/api/reservas/alta.php";
    var API_RESERVA_MODIFICAR = "/kalua_gestion/api/reservas/modificar.php";
    var API_DESCUENTO_VIGENTE = "/kalua_gestion/api/descuento/descuento_vigente.php";
    var API_BUSCAR_CLIENTE = "/kalua_gestion/api/cliente/buscar_cliente.php";

    var modal = document.getElementById("modalNuevaReserva");
    var btnAbrir = document.getElementById("btnNuevaReserva");
    var btnCerrar = document.getElementById("btnCerrarModal");
    var btnCancelar = document.getElementById("btnCancelarModal");
    var form = document.getElementById("formNuevaReserva");
    var tituloModal = document.getElementById("tituloModalReserva");

    var selectCabana = document.getElementById("resCabana");
    var inputNombre = document.getElementById("resNombre");
    var inputApellido = document.getElementById("resApellido");
    var inputDni = document.getElementById("resDni");
    var inputTelefono = document.getElementById("resTelefono");
    var inputMail = document.getElementById("resMail");

    var inputDesde = document.getElementById("resFechaDesde");
    var inputHasta = document.getElementById("resFechaHasta");
    var inputHoraDesde = document.getElementById("resHoraDesde");
    var inputHoraHasta = document.getElementById("resHoraHasta");

    var numDiasEl = document.querySelector("#badgeDias .num-dias");
    var divServicios = document.getElementById("divServicios");

    var valorDescuentoEl = document.getElementById("valorDescuento");
    var badgeDescuentoEl = document.getElementById("badgeDescuento");
    var valorSenaEl = document.getElementById("valorSena");
    var valorTotalEl = document.getElementById("valorTotal");

    if (!modal || !selectCabana) return;

    var descuentoActual = null;
    var consultaSeq = 0;
    var telTimer = null;
    var telSeq = 0;

    // MODO EDICIÓN

    function limpiarModoEdicion() {
        if (!form) return;

        form.removeAttribute("data-edit-id");
        form.removeAttribute("data-edit-estado");

        if (tituloModal) {
            tituloModal.textContent = "Nueva Reserva";
        }
    }

    function obtenerIdEdicion() {
        if (!form) return null;

        var raw = form.getAttribute("data-edit-id");
        var num = Number(raw);

        return raw && num > 0 ? num : null;
    }

    // AUTOCOMPLETADO DE TELÉFONOS

    var listaTelefonos = document.createElement("div");

    listaTelefonos.id = "listaTelefonosCliente";
    listaTelefonos.className = "lista-telefonos-scroll";
    listaTelefonos.style.position = "fixed";
    listaTelefonos.style.zIndex = "99999";
    listaTelefonos.style.background = "#1b201d";
    listaTelefonos.style.color = "#f4f6f5";
    listaTelefonos.style.border = "1px solid rgba(255, 255, 255, 0.18)";
    listaTelefonos.style.borderRadius = "10px";
    listaTelefonos.style.boxShadow = "0 12px 28px rgba(0, 0, 0, 0.45)";
    listaTelefonos.style.maxHeight = "190px";
    listaTelefonos.style.overflowY = "auto";
    listaTelefonos.style.padding = "4px 0";
    listaTelefonos.style.display = "none";

    document.body.appendChild(listaTelefonos);

    function cerrarListaTelefonos() {
        listaTelefonos.style.display = "none";
        listaTelefonos.innerHTML = "";
    }

    function posicionarListaTelefonos() {
        if (!inputTelefono || listaTelefonos.style.display === "none") return;

        var rect = inputTelefono.getBoundingClientRect();
        var ancho = Math.max(rect.width, 260);
        var left = Math.min(rect.left, window.innerWidth - ancho - 12);

        left = Math.max(12, left);

        listaTelefonos.style.top = (rect.bottom + 4) + "px";
        listaTelefonos.style.left = left + "px";
        listaTelefonos.style.width = ancho + "px";
    }

    function autocompletarDesdeTelefono(cli) {
        if (!cli) return;

        if (inputTelefono) inputTelefono.value = cli.telefono_cliente || "";
        if (inputNombre) inputNombre.value = cli.nombre_cliente || "";
        if (inputApellido) inputApellido.value = cli.apellido_cliente || "";
        if (inputDni) inputDni.value = cli.dni_cliente || "";
        if (inputMail) inputMail.value = cli.mail_cliente || "";

        cerrarListaTelefonos();
    }

    function renderizarListaTelefonos(clientes) {
        if (!inputTelefono) return;

        listaTelefonos.innerHTML = "";

        if (!Array.isArray(clientes) || clientes.length === 0) {
            var vacio = document.createElement("div");

            vacio.textContent = "Sin teléfonos coincidentes";
            vacio.style.padding = "8px 12px";
            vacio.style.fontSize = "12px";
            vacio.style.opacity = "0.7";

            listaTelefonos.appendChild(vacio);
            listaTelefonos.style.display = "block";

            posicionarListaTelefonos();
            return;
        }

        for (var i = 0; i < clientes.length; i++) {
            (function (cli) {
                var opcion = document.createElement("button");

                opcion.type = "button";
                opcion.style.display = "flex";
                opcion.style.justifyContent = "space-between";
                opcion.style.alignItems = "center";
                opcion.style.gap = "10px";
                opcion.style.width = "100%";
                opcion.style.textAlign = "left";
                opcion.style.padding = "8px 12px";
                opcion.style.background = "transparent";
                opcion.style.color = "inherit";
                opcion.style.border = "none";
                opcion.style.borderBottom = "1px solid rgba(255, 255, 255, 0.06)";
                opcion.style.cursor = "pointer";
                opcion.style.fontSize = "13px";

                var telSpan = document.createElement("strong");

                telSpan.textContent = cli.telefono_cliente || "";
                telSpan.style.fontWeight = "600";

                var clienteSpan = document.createElement("span");

                clienteSpan.textContent =
                    (cli.apellido_cliente || "") + ", " +
                    (cli.nombre_cliente || "");

                clienteSpan.style.fontSize = "12px";
                clienteSpan.style.opacity = "0.82";

                opcion.appendChild(telSpan);
                opcion.appendChild(clienteSpan);

                opcion.addEventListener("mouseenter", function () {
                    opcion.style.background = "rgba(255, 255, 255, 0.1)";
                });

                opcion.addEventListener("mouseleave", function () {
                    opcion.style.background = "transparent";
                });

                opcion.addEventListener("mousedown", function (e) {
                    e.preventDefault();
                    autocompletarDesdeTelefono(cli);
                });

                listaTelefonos.appendChild(opcion);
            })(clientes[i]);
        }

        listaTelefonos.style.display = "block";
        posicionarListaTelefonos();
    }

    function buscarTelefonos(valor) {
        var texto = String(valor || "").trim();
        var seq = ++telSeq;

        var url = API_BUSCAR_CLIENTE + "?q=" + encodeURIComponent(texto);

        fetch(url)
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (seq !== telSeq) return;

                if (!data || !data.ok) {
                    cerrarListaTelefonos();
                    return;
                }

                renderizarListaTelefonos(data.clientes || []);
            })
            .catch(function () {
                if (seq !== telSeq) return;
                cerrarListaTelefonos();
            });
    }

    if (inputTelefono) {
        inputTelefono.addEventListener("click", function () {
            buscarTelefonos(inputTelefono.value);
        });

        inputTelefono.addEventListener("input", function () {
            if (telTimer) clearTimeout(telTimer);

            telTimer = setTimeout(function () {
                buscarTelefonos(inputTelefono.value);
            }, 140);
        });
    }

    document.addEventListener("click", function (e) {
        if (
            !listaTelefonos.contains(e.target) &&
            e.target !== inputTelefono
        ) {
            cerrarListaTelefonos();
        }
    });

    window.addEventListener("resize", posicionarListaTelefonos);

    // CÁLCULOS DE PRECIOS

    function formatearPesos(num) {
        return "$" + Math.round(Number(num) || 0).toLocaleString("es-AR");
    }

    function calcularDias() {
        if (!inputDesde || !inputHasta || !inputDesde.value || !inputHasta.value) {
            return 0;
        }

        var inicio = new Date(inputDesde.value + "T00:00:00");
        var fin = new Date(inputHasta.value + "T00:00:00");

        var diffMs = fin - inicio;
        var dias = Math.round(diffMs / (1000 * 60 * 60 * 24));

        return dias > 0 ? dias : 0;
    }

    function pintarMontos(dias, descuentoObj) {
        if (numDiasEl) {
            numDiasEl.textContent = dias;
        }

        var precioNoche = 0;

        if (selectCabana.selectedIndex >= 0) {
            var opcionCabana = selectCabana.options[selectCabana.selectedIndex];

            if (opcionCabana && opcionCabana.getAttribute("data-precio-noche")) {
                precioNoche = Number(opcionCabana.getAttribute("data-precio-noche")) || 0;
            }
        }

        var totalExtras = 0;

        if (divServicios) {
            var extras = divServicios.querySelectorAll(".burbuja-servicio");

            for (var i = 0; i < extras.length; i++) {
                totalExtras += Number(extras[i].getAttribute("data-precio")) || 0;
            }
        }

        var subtotalCabana = dias * precioNoche;

        var porcentaje = (dias > 2 && descuentoObj && Number(descuentoObj.porcentaje_desc) > 0)
            ? Number(descuentoObj.porcentaje_desc)
            : 0;

        var montoDescuento = subtotalCabana * (porcentaje / 100);
        var total = Math.max(0, subtotalCabana - montoDescuento) + totalExtras;
        var sena = total * 0.25;

        if (valorDescuentoEl) {
            valorDescuentoEl.textContent = "-" + formatearPesos(montoDescuento);
        }

        if (badgeDescuentoEl) {
            if (porcentaje > 0 && descuentoObj) {
                badgeDescuentoEl.textContent =
                    descuentoObj.nombre_descuento + " (" + porcentaje + "%)";

                badgeDescuentoEl.style.display = "";
            } else {
                badgeDescuentoEl.textContent = "";
                badgeDescuentoEl.style.display = "none";
            }
        }

        if (valorSenaEl) {
            valorSenaEl.textContent = formatearPesos(sena);
        }

        if (valorTotalEl) {
            valorTotalEl.textContent = formatearPesos(total);
        }
    }

    function consultarDescuentoYActualizar(dias) {
        if (
            dias <= 2 ||
            !inputDesde ||
            !inputHasta ||
            !inputDesde.value ||
            !inputHasta.value
        ) {
            consultaSeq++;
            descuentoActual = null;
            pintarMontos(dias, null);
            return;
        }

        var seq = ++consultaSeq;

        var url =
            API_DESCUENTO_VIGENTE +
            "?fecha_desde=" +
            encodeURIComponent(inputDesde.value) +
            "&fecha_hasta=" +
            encodeURIComponent(inputHasta.value);

        fetch(url)
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (seq !== consultaSeq) return;

                descuentoActual = data && data.ok
                    ? data.descuento || data.descuentos || null
                    : null;

                pintarMontos(dias, descuentoActual);
            })
            .catch(function () {
                if (seq !== consultaSeq) return;

                descuentoActual = null;
                pintarMontos(dias, null);
            });
    }

    window.refrescarVistaPrevia = function () {
        pintarMontos(calcularDias(), descuentoActual);
    };

    window.recalcularMontos = function () {
        var dias = calcularDias();

        pintarMontos(dias, descuentoActual);
        consultarDescuentoYActualizar(dias);
    };

    // ACTUALIZAR PRECIOS AL MODIFICAR SERVICIOS

    if (divServicios && typeof MutationObserver !== "undefined") {
        var observerServicios = new MutationObserver(function () {
            window.refrescarVistaPrevia();
        });

        observerServicios.observe(divServicios, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-precio"]
        });
    }

    // CARGAR CABAÑAS EN EL SELECTOR

    window.cargarCabanasSelect = function (idPreseleccionado) {
        var seleccionPrevia =
            idPreseleccionado !== undefined &&
            idPreseleccionado !== null &&
            idPreseleccionado !== ""
                ? String(idPreseleccionado)
                : selectCabana.value;

        var esEdicion = Boolean(obtenerIdEdicion());

        selectCabana.innerHTML =
            '<option value="" disabled selected>Cargando cabañas...</option>';

        return fetch(API_CABANAS_LISTA)
            .then(function (resp) {
                return resp.text().then(function (texto) {
                    var data = null;

                    try {
                        data = JSON.parse(texto);
                    } catch (errJson) {
                        throw new Error(
                            "cabana_lista.php no devolvió JSON: " +
                            texto.slice(0, 140)
                        );
                    }

                    return {
                        okHttp: resp.ok,
                        data: data
                    };
                });
            })
            .then(function (res) {
                if (
                    !res.okHttp ||
                    !res.data ||
                    !res.data.ok ||
                    !Array.isArray(res.data.cabanas)
                ) {
                    throw new Error(
                        (res.data && res.data.error) ||
                        "Formato inválido en cabana_lista.php"
                    );
                }

                selectCabana.innerHTML =
                    '<option value="" disabled selected>Seleccionar...</option>';

                if (res.data.cabanas.length === 0) {
                    var vacia = document.createElement("option");

                    vacia.value = "";
                    vacia.disabled = true;
                    vacia.textContent = "No hay cabañas creadas";

                    selectCabana.appendChild(vacia);

                    window.recalcularMontos();
                    return;
                }

                for (var i = 0; i < res.data.cabanas.length; i++) {
                    var cab = res.data.cabanas[i];

                    var estado = String(
                        cab.estado_cabana || ""
                    ).toLowerCase().trim();

                    var esLaActual =
                        String(cab.id_cabana) === String(seleccionPrevia);

                    var opt = document.createElement("option");

                    opt.value = cab.id_cabana;

                    opt.setAttribute(
                        "data-precio-noche",
                        cab.valor_cabana
                    );

                    // Mantener las etiquetas de estado.
                    var sufijoEstado =
                        estado !== "disponible"
                            ? " (" + estado + ")"
                            : "";

                    opt.textContent =
                        cab.nombre_cabana +
                        " (" +
                        formatearPesos(cab.valor_cabana) +
                        "/noche)" +
                        sufijoEstado;

                    // Estados operativos que permiten reservar.
                    // "ocupada" puede seleccionarse si las fechas no se superponen.
                    var estadoPermitido =
                        estado === "disponible" ||
                        estado === "ocupada" ||
                        estado === "en curso" ||
                        estado === "en_curso";

                    // En edición se conserva la cabaña actual solamente
                    // si su estado operativo también está permitido.
                    var puedeSeleccionarse =
                        estadoPermitido ||
                        (esEdicion && esLaActual && estadoPermitido);

                    opt.disabled = !puedeSeleccionarse;

                    if (esLaActual && puedeSeleccionarse) {
                        opt.selected = true;
                    }

                    selectCabana.appendChild(opt);
                }

                window.recalcularMontos();
            })
            .catch(function (err) {
                console.error("Error en cargarCabanasSelect:", err);

                selectCabana.innerHTML =
                    '<option value="" disabled selected>Error al cargar cabañas</option>';
            });
    };

    // ABRIR Y CERRAR MODAL

    function abrirModal() {
        limpiarModoEdicion();

        if (form) form.reset();

        if (inputHoraDesde) inputHoraDesde.value = "14:00";
        if (inputHoraHasta) inputHoraHasta.value = "10:00";

        if (typeof window.limpiarBurbujasServicios === "function") {
            window.limpiarBurbujasServicios();
        }

        descuentoActual = null;
        cerrarListaTelefonos();

        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");

        window.cargarCabanasSelect();
        window.recalcularMontos();
    }

    function cerrarModal() {
        cerrarListaTelefonos();
        limpiarModoEdicion();

        modal.classList.remove("activo");
        modal.setAttribute("aria-hidden", "true");

        if (typeof window.cargarReservas === "function") {
            window.cargarReservas();
        }
    }

    if (btnAbrir) {
        btnAbrir.addEventListener("click", abrirModal);
    }

    if (btnCerrar) {
        btnCerrar.addEventListener("click", cerrarModal);
    }

    if (btnCancelar) {
        btnCancelar.addEventListener("click", cerrarModal);
    }

    modal.addEventListener("click", function (e) {
        if (e.target === modal) {
            cerrarModal();
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            if (listaTelefonos.style.display !== "none") {
                cerrarListaTelefonos();
            } else if (modal.classList.contains("activo")) {
                cerrarModal();
            }
        }
    });

    // EVENTOS DE LOS CAMPOS

    selectCabana.addEventListener("change", function () {
        window.refrescarVistaPrevia();
    });

    if (inputDesde) {
        inputDesde.addEventListener("change", window.recalcularMontos);
    }

    if (inputHasta) {
        inputHasta.addEventListener("change", window.recalcularMontos);
    }

    if (inputHoraDesde) {
        inputHoraDesde.addEventListener("change", window.recalcularMontos);
    }

    if (inputHoraHasta) {
        inputHoraHasta.addEventListener("change", window.recalcularMontos);
    }

    // ENVIAR RESERVA

    function enviarFormularioReserva() {
        var serviciosSeleccionados = [];

        if (divServicios) {
            var burbujas = divServicios.querySelectorAll(".burbuja-servicio");

            for (var i = 0; i < burbujas.length; i++) {
                serviciosSeleccionados.push({
                    id_servicio: Number(burbujas[i].getAttribute("data-id")),
                    nombre: burbujas[i].getAttribute("data-nombre"),
                    precio: Number(burbujas[i].getAttribute("data-precio")) || 0
                });
            }
        }

        var idEdicion = obtenerIdEdicion();
        var esEdicion = Boolean(idEdicion);

        var urlDestino = esEdicion
            ? API_RESERVA_MODIFICAR
            : API_RESERVA_ALTA;

        var estadoEnvio = esEdicion
            ? (form.getAttribute("data-edit-estado") || "pendiente")
            : "pendiente";

        var payload = {
            id_cabana: Number(selectCabana.value),

            cliente: {
                nombre: inputNombre ? inputNombre.value.trim() : "",
                apellido: inputApellido ? inputApellido.value.trim() : "",
                dni: inputDni ? inputDni.value.trim() : "",
                telefono: inputTelefono ? inputTelefono.value.trim() : "",
                mail: inputMail ? inputMail.value.trim() : ""
            },

            fecha_desde:
                inputDesde.value + " " + inputHoraDesde.value + ":00",

            fecha_hasta:
                inputHasta.value + " " + inputHoraHasta.value + ":00",

            estado_reserva: estadoEnvio,
            servicios: serviciosSeleccionados
        };

        if (esEdicion) {
            payload.id_reserva = idEdicion;
        }

        var btnSubmit = form.querySelector('button[type="submit"]');

        if (btnSubmit) {
            btnSubmit.disabled = true;
        }

        fetch(urlDestino, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        })
            .then(function (resp) {
                return resp.text().then(function (texto) {
                    var data = null;

                    try {
                        data = JSON.parse(texto);
                    } catch (errJson) {
                        throw new Error(
                            "Respuesta no JSON del servidor: " +
                            texto.slice(0, 160)
                        );
                    }

                    return {
                        okHttp: resp.ok,
                        data: data
                    };
                });
            })
            .then(function (res) {
                if (!res.okHttp || !res.data || !res.data.ok) {
                    throw new Error(
                        (res.data && res.data.error) ||
                        (
                            esEdicion
                                ? "No se pudo modificar la reserva"
                                : "No se pudo registrar la reserva"
                        )
                    );
                }

                descuentoActual = null;
                cerrarListaTelefonos();

                form.reset();

                if (typeof window.limpiarBurbujasServicios === "function") {
                    window.limpiarBurbujasServicios();
                }

                window.recalcularMontos();
                cerrarModal();

                alert(
                    esEdicion
                        ? "Reserva #" +
                          (res.data.id_reserva || idEdicion) +
                          " actualizada correctamente."
                        : "Reserva #" +
                          res.data.id_reserva +
                          " registrada correctamente."
                );
            })
            .catch(function (err) {
                alert(err.message || "Error al guardar la reserva");
            })
            .finally(function () {
                if (btnSubmit) {
                    btnSubmit.disabled = false;
                }
            });
    }

    // VALIDAR FORMULARIO

    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();

            if (!selectCabana.value) {
                alert("Seleccioná una cabaña.");
                return;
            }

            if (
                !inputDesde.value ||
                !inputHasta.value ||
                !inputHoraDesde.value ||
                !inputHoraHasta.value
            ) {
                alert("Completá las fechas y los horarios de entrada y salida.");
                return;
            }

            var inicio = inputDesde.value + "T" + inputHoraDesde.value;
            var fin = inputHasta.value + "T" + inputHoraHasta.value;

            if (fin <= inicio) {
                alert("La fecha y hora de salida deben ser posteriores a la entrada.");
                return;
            }

            enviarFormularioReserva();
        });
    }

    // CARGA INICIAL

    window.cargarCabanasSelect();
});
