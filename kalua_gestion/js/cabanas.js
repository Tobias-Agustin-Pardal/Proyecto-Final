document.addEventListener("DOMContentLoaded", function () {
    var API_LISTA = "/kalua_gestion/api/cabana/cabana_lista.php";
    var API_ALTA = "/kalua_gestion/api/cabana/cabana_alta.php";
    var API_MODIFICAR = "/kalua_gestion/api/cabana/cabana_modificar.php";
    var API_BAJA = "/kalua_gestion/api/cabana/cabana_baja.php";
    var API_ESTADO = "/kalua_gestion/api/cabana/cabana_estado.php";

    var ORDEN_ESTADOS = ["disponible", "mantenimiento", "inabilitado"];

    var track = document.getElementById("carruselTrack");
    var viewport = document.getElementById("carruselViewport");
    var btnIzq = document.getElementById("btnCarruselIzq");
    var btnDer = document.getElementById("btnCarruselDer");
    var contadorEl = document.getElementById("contadorCabanas");

    var modal = document.getElementById("modalNuevaCabana");
    var tituloModal = modal ? modal.querySelector(".modal-header h2") : null;
    var subtituloModal = modal ? modal.querySelector(".modal-sub") : null;
    var btnSubmitModal = modal ? modal.querySelector('button[type="submit"]') : null;

    var btnAbrirModal = document.getElementById("btnNuevaCabana");
    var btnCerrarModal = document.getElementById("btnCerrarModalCabana");
    var btnCancelarModal = document.getElementById("btnCancelarModalCabana");
    var formNueva = document.getElementById("formNuevaCabana");

    var inputNombre = document.getElementById("cabNombre");
    var inputValor = document.getElementById("cabValor");
    var selectEstado = document.getElementById("cabEstado");

    if (!track || !viewport) return;

    var cabanas = [];
    var indiceActual = 0;
    var idEnEdicion = null;

    var arrastrando = false;
    var inicioX = 0;
    var deltaX = 0;
    var offsetBasePx = 0;

    function normalizarEstado(estado) {
        var limpio = String(estado || "disponible").toLowerCase().trim();
        return ORDEN_ESTADOS.indexOf(limpio) !== -1 ? limpio : "disponible";
    }

    function siguienteEstado(estadoActual) {
        var normal = normalizarEstado(estadoActual);
        var idx = ORDEN_ESTADOS.indexOf(normal);
        return ORDEN_ESTADOS[(idx + 1) % ORDEN_ESTADOS.length];
    }

    function etiquetaEstado(estado) {
        switch (normalizarEstado(estado)) {
            case "disponible":
                return "Disponible";
            case "mantenimiento":
                return "En mantenimiento";
            case "inabilitado":
                return "Inabilitado";
            default:
                return "Disponible";
        }
    }

    function formatearPesos(monto) {
        var num = Number(monto) || 0;
        return "$" + num.toLocaleString("es-AR", {
            minimumFractionDigits: num % 1 === 0 ? 0 : 2,
            maximumFractionDigits: 2
        });
    }

    function obtenerIniciales(nombre) {
        var partes = String(nombre || "CB").trim().split(/\s+/);
        if (partes.length === 1) {
            return partes[0].slice(0, 2).toUpperCase();
        }
        return (partes[0][0] + partes[1][0]).toUpperCase();
    }

    function obtenerTarjetasVisibles() {
        return window.innerWidth <= 900 ? 1 : 2;
    }

    function obtenerMaxIndice() {
        var visibles = obtenerTarjetasVisibles();
        var max = cabanas.length - visibles;
        return max > 0 ? max : 0;
    }

    function obtenerPasoPx() {
        var primeraTarjeta = track.querySelector(".tarjeta-cabana");
        if (!primeraTarjeta) return 0;

        var estiloTrack = window.getComputedStyle(track);
        var gap = parseFloat(estiloTrack.columnGap || estiloTrack.gap || 0) || 0;
        return primeraTarjeta.getBoundingClientRect().width + gap;
    }

    function aplicarTransformPx(px, sinAnimacion) {
        if (sinAnimacion) {
            track.classList.add("sin-transicion");
        } else {
            track.classList.remove("sin-transicion");
        }
        track.style.transform = "translateX(" + (-px) + "px)";
    }

    function actualizarControlesCarrusel() {
        var maxIndice = obtenerMaxIndice();
        if (indiceActual > maxIndice) {
            indiceActual = maxIndice;
        }
        if (indiceActual < 0) {
            indiceActual = 0;
        }

        if (btnIzq) {
            btnIzq.disabled = cabanas.length === 0 || indiceActual <= 0;
        }
        if (btnDer) {
            btnDer.disabled = cabanas.length === 0 || indiceActual >= maxIndice;
        }
    }

    function irAIndice(nuevoIndice, sinAnimacion) {
        var maxIndice = obtenerMaxIndice();
        indiceActual = Math.max(0, Math.min(nuevoIndice, maxIndice));
        var offsetPx = indiceActual * obtenerPasoPx();
        offsetBasePx = offsetPx;
        aplicarTransformPx(offsetPx, Boolean(sinAnimacion));
        actualizarControlesCarrusel();
    }

    function actualizarContador() {
        if (!contadorEl) return;
        var total = cabanas.length;
        contadorEl.textContent = total === 1 ? "1 cabaña" : total + " cabañas";
    }

    function aplicarEstadoVisual(tarjetaEl, btnEstadoEl, estado) {
        var normal = normalizarEstado(estado);
        var clases = ["estado-disponible", "estado-mantenimiento", "estado-inabilitado"];

        for (var i = 0; i < clases.length; i++) {
            tarjetaEl.classList.remove(clases[i]);
            btnEstadoEl.classList.remove(clases[i]);
        }

        tarjetaEl.classList.add("estado-" + normal);
        btnEstadoEl.classList.add("estado-" + normal);
        btnEstadoEl.setAttribute("data-estado", normal);
        btnEstadoEl.innerHTML = '<i class="fa-solid fa-rotate"></i> ' + etiquetaEstado(normal);
    }

    function crearTarjetaCabana(cab) {
        var estado = normalizarEstado(cab.estado_cabana);

        var tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta-cabana estado-" + estado;
        tarjeta.setAttribute("data-id", cab.id_cabana);

        var cabecera = document.createElement("div");
        cabecera.className = "cabana-cabecera";

        var identidad = document.createElement("div");
        identidad.className = "cabana-identidad";

        var icono = document.createElement("div");
        icono.className = "cabana-icono";
        icono.textContent = obtenerIniciales(cab.nombre_cabana);

        var titulos = document.createElement("div");
        titulos.className = "cabana-titulos";

        var codigo = document.createElement("span");
        codigo.className = "cabana-codigo";
        codigo.textContent = "#" + cab.id_cabana;

        var nombre = document.createElement("h3");
        nombre.className = "cabana-nombre";
        nombre.textContent = cab.nombre_cabana;

        titulos.appendChild(codigo);
        titulos.appendChild(nombre);
        identidad.appendChild(icono);
        identidad.appendChild(titulos);

        var acciones = document.createElement("div");
        acciones.className = "cabana-acciones";

        var btnModificar = document.createElement("button");
        btnModificar.type = "button";
        btnModificar.className = "btn-accion-cabana";
        btnModificar.title = "Modificar cabaña";
        btnModificar.setAttribute("aria-label", "Modificar " + cab.nombre_cabana);
        btnModificar.innerHTML = '<i class="fa-solid fa-pen"></i>';
        btnModificar.addEventListener("click", function () {
            abrirModalEdicion(cab);
        });

        var btnBorrar = document.createElement("button");
        btnBorrar.type = "button";
        btnBorrar.className = "btn-accion-cabana borrar";
        btnBorrar.title = "Borrar cabaña";
        btnBorrar.setAttribute("aria-label", "Borrar " + cab.nombre_cabana);
        btnBorrar.innerHTML = '<i class="fa-solid fa-trash"></i>';
        btnBorrar.addEventListener("click", function () {
            bajaCabana(cab, btnBorrar);
        });

        acciones.appendChild(btnModificar);
        acciones.appendChild(btnBorrar);

        cabecera.appendChild(identidad);
        cabecera.appendChild(acciones);

        var cuerpo = document.createElement("div");
        cuerpo.className = "cabana-cuerpo";

        var etqPrecio = document.createElement("span");
        etqPrecio.className = "cabana-etiqueta-precio";
        etqPrecio.textContent = "Por noche";

        var precio = document.createElement("strong");
        precio.className = "cabana-precio";
        precio.textContent = formatearPesos(cab.valor_cabana);

        cuerpo.appendChild(etqPrecio);
        cuerpo.appendChild(precio);

        var pie = document.createElement("div");
        pie.className = "cabana-pie";

        var etqEstado = document.createElement("span");
        etqEstado.className = "etiqueta-estado-actual";
        etqEstado.textContent = "Tocar para cambiar:";

        var btnEstado = document.createElement("button");
        btnEstado.type = "button";
        btnEstado.className = "btn-estado-cabana estado-" + estado;
        btnEstado.setAttribute("data-id", cab.id_cabana);
        btnEstado.setAttribute("data-estado", estado);
        btnEstado.title = "Cambiar estado de la cabaña";
        btnEstado.innerHTML = '<i class="fa-solid fa-rotate"></i> ' + etiquetaEstado(estado);

        btnEstado.addEventListener("click", function () {
            var estadoActual = normalizarEstado(btnEstado.getAttribute("data-estado"));
            var proximo = siguienteEstado(estadoActual);
            ciclarEstadoCabana(cab.id_cabana, proximo, estadoActual, btnEstado, tarjeta);
        });

        pie.appendChild(etqEstado);
        pie.appendChild(btnEstado);

        tarjeta.appendChild(cabecera);
        tarjeta.appendChild(cuerpo);
        tarjeta.appendChild(pie);

        return tarjeta;
    }

    function renderizarCarrusel(mantenerIndice) {
        track.innerHTML = "";
        actualizarContador();

        if (!cabanas.length) {
            var vacio = document.createElement("div");
            vacio.className = "carrusel-vacio";
            vacio.textContent = "Todavía no hay cabañas cargadas. Tocá \"Nueva Cabaña\" para agregar una.";
            track.appendChild(vacio);
            indiceActual = 0;
            offsetBasePx = 0;
            aplicarTransformPx(0, true);
            actualizarControlesCarrusel();
            return;
        }

        for (var i = 0; i < cabanas.length; i++) {
            track.appendChild(crearTarjetaCabana(cabanas[i]));
        }

        requestAnimationFrame(function () {
            if (mantenerIndice) {
                irAIndice(indiceActual, true);
            } else {
                irAIndice(0, true);
            }
        });
    }

    function bajaCabana(cab, btnBorrarEl) {
        var confirmar = window.confirm("¿Seguro que querés borrar \"" + cab.nombre_cabana + "\"?");
        if (!confirmar) return;

        btnBorrarEl.disabled = true;

        fetch(API_BAJA, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id_cabana: Number(cab.id_cabana)
            })
        })
            .then(function (resp) {
                return resp.json().then(function (data) {
                    return { okHttp: resp.ok, data: data };
                });
            })
            .then(function (res) {
                if (!res.okHttp || !res.data || !res.data.ok) {
                    throw new Error((res.data && res.data.error) || "No se pudo borrar la cabaña");
                }

                cargarCabanas(false);
            })
            .catch(function (err) {
                alert(err.message || "Error al borrar la cabaña");
                btnBorrarEl.disabled = false;
            });
    }

    function ciclarEstadoCabana(idCabana, nuevoEstado, estadoAnterior, btnEstadoEl, tarjetaEl) {
        btnEstadoEl.disabled = true;

        fetch(API_ESTADO, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id_cabana: Number(idCabana),
                estado_cabana: nuevoEstado
            })
        })
            .then(function (resp) {
                return resp.json().then(function (data) {
                    return { okHttp: resp.ok, data: data };
                });
            })
            .then(function (res) {
                if (!res.okHttp || !res.data || !res.data.ok) {
                    throw new Error((res.data && res.data.error) || "No se pudo actualizar el estado");
                }

                var estadoFinal = normalizarEstado(
                    (res.data.cabana && res.data.cabana.estado_cabana) || nuevoEstado
                );
                aplicarEstadoVisual(tarjetaEl, btnEstadoEl, estadoFinal);

                for (var i = 0; i < cabanas.length; i++) {
                    if (Number(cabanas[i].id_cabana) === Number(idCabana)) {
                        cabanas[i].estado_cabana = estadoFinal;
                        break;
                    }
                }
            })
            .catch(function (err) {
                aplicarEstadoVisual(tarjetaEl, btnEstadoEl, estadoAnterior);
                alert(err.message || "Error al cambiar el estado");
            })
            .finally(function () {
                btnEstadoEl.disabled = false;
            });
    }

    function cargarCabanas(irAlFinal) {
        fetch(API_LISTA)
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (!data || !data.ok || !Array.isArray(data.cabanas)) {
                    throw new Error((data && data.error) || "No se pudieron cargar las cabañas");
                }

                cabanas = data.cabanas;
                renderizarCarrusel(!irAlFinal);

                if (irAlFinal) {
                    requestAnimationFrame(function () {
                        irAIndice(obtenerMaxIndice(), false);
                    });
                }
            })
            .catch(function (err) {
                console.error("Error al cargar cabañas:", err);
                if (!cabanas.length) {
                    track.innerHTML = '<div class="carrusel-vacio">No se pudieron cargar las cabañas.</div>';
                    actualizarControlesCarrusel();
                }
            });
    }

    if (btnDer) {
        btnDer.addEventListener("click", function () {
            irAIndice(indiceActual + 1, false);
        });
    }

    if (btnIzq) {
        btnIzq.addEventListener("click", function () {
            irAIndice(indiceActual - 1, false);
        });
    }

    viewport.addEventListener("pointerdown", function (e) {
        if (e.target.closest("button, input, label")) return;
        if (cabanas.length <= obtenerTarjetasVisibles()) return;

        arrastrando = true;
        inicioX = e.clientX;
        deltaX = 0;
        offsetBasePx = indiceActual * obtenerPasoPx();
        track.classList.add("sin-transicion");
        viewport.setPointerCapture(e.pointerId);
    });

    viewport.addEventListener("pointermove", function (e) {
        if (!arrastrando) return;
        deltaX = e.clientX - inicioX;
        var maxOffsetPx = obtenerMaxIndice() * obtenerPasoPx();
        var candidatoPx = offsetBasePx - deltaX;

        if (candidatoPx < 0) {
            candidatoPx = candidatoPx * 0.35;
        } else if (candidatoPx > maxOffsetPx) {
            candidatoPx = maxOffsetPx + (candidatoPx - maxOffsetPx) * 0.35;
        }

        track.style.transform = "translateX(" + (-candidatoPx) + "px)";
    });

    function finalizarArrastre(e) {
        if (!arrastrando) return;
        arrastrando = false;
        track.classList.remove("sin-transicion");

        if (viewport.hasPointerCapture && e.pointerId !== undefined && viewport.hasPointerCapture(e.pointerId)) {
            viewport.releasePointerCapture(e.pointerId);
        }

        var umbral = Math.min(70, obtenerPasoPx() * 0.22);
        if (deltaX < -umbral) {
            irAIndice(indiceActual + 1, false);
        } else if (deltaX > umbral) {
            irAIndice(indiceActual - 1, false);
        } else {
            irAIndice(indiceActual, false);
        }
    }

    viewport.addEventListener("pointerup", finalizarArrastre);
    viewport.addEventListener("pointercancel", finalizarArrastre);

    window.addEventListener("resize", function () {
        irAIndice(indiceActual, true);
    });

    function configurarTextosModal(esEdicion) {
        if (tituloModal) {
            tituloModal.textContent = esEdicion ? "Modificar Cabaña" : "Nueva Cabaña";
        }
        if (subtituloModal) {
            subtituloModal.textContent = esEdicion
                ? "Modificá el nombre, tarifa por noche o estado"
                : "Cargá el nombre, tarifa por noche y estado inicial";
        }
        if (btnSubmitModal) {
            btnSubmitModal.textContent = esEdicion ? "Guardar Cambios" : "Guardar Cabaña";
        }
    }

    function abrirModalNueva() {
        if (!modal) return;
        idEnEdicion = null;
        if (formNueva) formNueva.reset();
        if (selectEstado) selectEstado.value = "disponible";
        configurarTextosModal(false);
        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");
        if (inputNombre) inputNombre.focus();
    }

    function abrirModalEdicion(cab) {
        if (!modal) return;
        idEnEdicion = Number(cab.id_cabana);
        if (inputNombre) inputNombre.value = cab.nombre_cabana || "";
        if (inputValor) inputValor.value = Number(cab.valor_cabana) || "";
        if (selectEstado) selectEstado.value = normalizarEstado(cab.estado_cabana);
        configurarTextosModal(true);
        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");
        if (inputNombre) inputNombre.focus();
    }

    function cerrarModal() {
        if (!modal) return;
        modal.classList.remove("activo");
        modal.setAttribute("aria-hidden", "true");
        idEnEdicion = null;
    }

    if (btnAbrirModal) btnAbrirModal.addEventListener("click", abrirModalNueva);
    if (btnCerrarModal) btnCerrarModal.addEventListener("click", cerrarModal);
    if (btnCancelarModal) btnCancelarModal.addEventListener("click", cerrarModal);

    if (modal) {
        modal.addEventListener("click", function (e) {
            if (e.target === modal) {
                cerrarModal();
            }
        });
    }

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal && modal.classList.contains("activo")) {
            cerrarModal();
        }
    });

    if (formNueva) {
        formNueva.addEventListener("submit", function (e) {
            e.preventDefault();

            var nombreVal = inputNombre ? inputNombre.value.trim() : "";
            var valorNum = inputValor ? Number(inputValor.value) : 0;
            var estadoVal = selectEstado ? normalizarEstado(selectEstado.value) : "disponible";

            if (!nombreVal || !(valorNum > 0)) {
                alert("Completá un nombre válido y un valor por noche mayor a 0.");
                return;
            }

            var esEdicion = idEnEdicion !== null;
            var endpoint = esEdicion ? API_MODIFICAR : API_ALTA;
            var payload = {
                nombre_cabana: nombreVal,
                valor_cabana: valorNum,
                estado_cabana: estadoVal
            };

            if (esEdicion) {
                payload.id_cabana = Number(idEnEdicion);
            }

            if (btnSubmitModal) btnSubmitModal.disabled = true;

            fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            })
                .then(function (resp) {
                    return resp.json().then(function (data) {
                        return { okHttp: resp.ok, data: data };
                    });
                })
                .then(function (res) {
                    if (!res.okHttp || !res.data || !res.data.ok) {
                        throw new Error(
                            (res.data && res.data.error) ||
                            (esEdicion ? "No se pudo actualizar la cabaña" : "No se pudo guardar la cabaña")
                        );
                    }

                    formNueva.reset();
                    if (selectEstado) selectEstado.value = "disponible";
                    cerrarModal();
                    cargarCabanas(!esEdicion);
                })
                .catch(function (err) {
                    alert(err.message || "Error al guardar los cambios");
                })
                .finally(function () {
                    if (btnSubmitModal) btnSubmitModal.disabled = false;
                });
        });
    }

    cargarCabanas(false);
});