(function () {
    var formDescuento = document.getElementById("formDescuento");
    var listaDescuentos = document.getElementById("listaDescuentos");
    var contadorDescuentos = document.getElementById("contadorDescuentos");
    var tituloDescuento = document.getElementById("tituloDescuento");
    var btnGuardarDescuento = document.getElementById("btnGuardarDescuento");
    var btnCancelarEdicionDescuento = document.getElementById("btnCancelarEdicionDescuento");
    var selectorCalendario = document.getElementById("mi-calendario");

    var inputNombreDescuento = formDescuento ? formDescuento.querySelector("#nombreDescuento") : document.getElementById("nombreDescuento");
    var inputPorcentajeDescuento = formDescuento ? formDescuento.querySelector("#porcentajeDescuento") : document.getElementById("porcentajeDescuento");

    var RUTA_API = "/kalua_gestion/api/descuento/";

    var descuentos = [];
    var idDescuentoEnEdicion = null;
    var fechaInicioSeleccionada = "";
    var fechaFinSeleccionada = "";

    if (selectorCalendario) {
        selectorCalendario.addEventListener("plazo-cambiado", function (event) {
            if (event.detail) {
                fechaInicioSeleccionada = event.detail.inicio || "";
                fechaFinSeleccionada = event.detail.fin || "";
            }
        });
    }

    function limpiarEspacios(texto) {
        if (!texto) return "";
        return String(texto).replace(/^\s+|\s+$/g, "");
    }

    function formatearPorcentaje(porcentaje) {
        var num = Number(porcentaje);
        if (isNaN(num)) {
            num = 0;
        }
        if (num > 0) {
            return "+" + num + "%";
        }
        return num + "%";
    }

    function formatearVigencia(fechaInicio, fechaFin) {
        return "Vigencia: " + fechaInicio + " al " + fechaFin;
    }

    function cargarDescuentosDesdeBD() {
        if (!listaDescuentos) return;

        fetch(RUTA_API + "descuento_lista.php")
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                return response.json();
            })
            .then(function (data) {
                var lista = [];
                if (data && data.descuentos && data.descuentos.length) {
                    lista = data.descuentos;
                } else if (data && data.length) {
                    lista = data;
                }

                descuentos = [];
                for (var i = 0; i < lista.length; i++) {
                    var desc = lista[i];
                    descuentos.push({
                        id: Number(desc.id_descuento),
                        nombre: desc.nombre_descuento,
                        porcentaje: Number(desc.porcentaje_desc),
                        fechaInicio: desc.fecha_inicio,
                        fechaFin: desc.fecha_fin
                    });
                }

                mostrarDescuentos();
            })
            .catch(function (error) {
                console.log("Error al cargar descuentos:", error);
                listaDescuentos.innerHTML =
                    '<div class="mensaje-vacio">' +
                    '<i class="fa-solid fa-triangle-exclamation"></i> ' +
                    "No se pudieron cargar los descuentos desde el servidor." +
                    "</div>";
            });
    }

    function mostrarDescuentos() {
        if (!listaDescuentos) return;

        listaDescuentos.innerHTML = "";
        var textoContador = descuentos.length + (descuentos.length === 1 ? " descuento" : " descuentos");
        if (contadorDescuentos) {
            contadorDescuentos.textContent = textoContador;
        }

        if (descuentos.length === 0) {
            listaDescuentos.innerHTML =
                '<div class="mensaje-vacio">' +
                '<i class="fa-solid fa-tag"></i> ' +
                "Todavía no hay descuentos registrados." +
                "</div>";
            return;
        }

        for (var i = 0; i < descuentos.length; i++) {
            (function (descuento) {
                var tarjeta = document.createElement("article");
                tarjeta.className = "tarjeta-descuento";

                var datos = document.createElement("div");
                datos.className = "datos-descuento";

                var nombre = document.createElement("span");
                nombre.className = "nombre-descuento";
                nombre.textContent = descuento.nombre;

                var vigencia = document.createElement("span");
                vigencia.className = "vigencia-descuento";
                vigencia.textContent = formatearVigencia(descuento.fechaInicio, descuento.fechaFin);

                datos.appendChild(nombre);
                datos.appendChild(vigencia);

                var porcentaje = document.createElement("span");
                porcentaje.className = "porcentaje-descuento";
                porcentaje.textContent = formatearPorcentaje(descuento.porcentaje);

                var acciones = document.createElement("div");
                acciones.className = "acciones-descuento";

                var btnEditar = document.createElement("button");
                btnEditar.type = "button";
                btnEditar.className = "btn-accion-descuento";
                btnEditar.title = "Editar descuento";
                btnEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';
                btnEditar.onclick = function () {
                    editarDescuento(descuento.id);
                };

                var btnEliminar = document.createElement("button");
                btnEliminar.type = "button";
                btnEliminar.className = "btn-accion-descuento eliminar";
                btnEliminar.title = "Eliminar descuento";
                btnEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';
                btnEliminar.onclick = function () {
                    eliminarDescuento(descuento.id);
                };

                acciones.appendChild(btnEditar);
                acciones.appendChild(btnEliminar);

                tarjeta.appendChild(datos);
                tarjeta.appendChild(porcentaje);
                tarjeta.appendChild(acciones);
                listaDescuentos.appendChild(tarjeta);
            })(descuentos[i]);
        }
    }

    function buscarDescuentoPorId(id) {
        for (var i = 0; i < descuentos.length; i++) {
            if (descuentos[i].id === id) {
                return descuentos[i];
            }
        }
        return null;
    }

    function limpiarFormularioDescuento() {
        if (formDescuento) {
            formDescuento.reset();
        }
        idDescuentoEnEdicion = null;
        fechaInicioSeleccionada = "";
        fechaFinSeleccionada = "";

        if (selectorCalendario && selectorCalendario.limpiarPlazo) {
            selectorCalendario.limpiarPlazo();
        }

        if (tituloDescuento) {
            tituloDescuento.textContent = "Nuevo descuento";
        }
        if (btnGuardarDescuento) {
            btnGuardarDescuento.innerHTML = '<i class="fa-solid fa-plus"></i> Crear descuento';
        }
        if (btnCancelarEdicionDescuento) {
            btnCancelarEdicionDescuento.hidden = true;
        }
    }

    function editarDescuento(id) {
        var descuento = buscarDescuentoPorId(id);
        if (!descuento) return;

        idDescuentoEnEdicion = id;
        if (inputNombreDescuento) inputNombreDescuento.value = descuento.nombre;
        if (inputPorcentajeDescuento) inputPorcentajeDescuento.value = descuento.porcentaje;

        fechaInicioSeleccionada = descuento.fechaInicio || "";
        fechaFinSeleccionada = descuento.fechaFin || "";

        if (selectorCalendario && selectorCalendario.establecerPlazo) {
            selectorCalendario.establecerPlazo(fechaInicioSeleccionada, fechaFinSeleccionada);
        }

        if (tituloDescuento) {
            tituloDescuento.textContent = "Editar descuento";
        }
        if (btnGuardarDescuento) {
            btnGuardarDescuento.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar cambios';
        }
        if (btnCancelarEdicionDescuento) {
            btnCancelarEdicionDescuento.hidden = false;
        }

        var panel = document.getElementById("panelDescuento");
        if (panel && panel.scrollIntoView) {
            panel.scrollIntoView();
        }
        if (inputNombreDescuento) {
            inputNombreDescuento.focus();
        }
    }

    function eliminarDescuento(id) {
        var descuento = buscarDescuentoPorId(id);
        if (!descuento) return;

        if (!confirm('¿Seguro que querés eliminar el descuento "' + descuento.nombre + '"?')) {
            return;
        }

        fetch(RUTA_API + "descuento_borrar.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_descuento: id })
        })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }
                return response.json();
            })
            .then(function (data) {
                if (data.ok) {
                    if (idDescuentoEnEdicion === id) {
                        limpiarFormularioDescuento();
                    }
                    cargarDescuentosDesdeBD();
                    animacionRingDescuento();
                } else {
                    alert("No se pudo eliminar: " + (data.error || "Error desconocido"));
                }
            })
            .catch(function (error) {
                console.log("Error al eliminar:", error);
                alert("Error de conexión con el servidor.");
            });
    }

    if (formDescuento) {
        formDescuento.onsubmit = function (event) {
            event.preventDefault();

            var nombre = inputNombreDescuento ? limpiarEspacios(inputNombreDescuento.value) : "";
            var valorPorcentajeRaw = inputPorcentajeDescuento ? limpiarEspacios(inputPorcentajeDescuento.value).replace(",", ".") : "";
            var porcentaje = Number(valorPorcentajeRaw);
            var fechaInicio = fechaInicioSeleccionada;
            var fechaFin = fechaFinSeleccionada;

            if (!nombre || valorPorcentajeRaw === "" || isNaN(porcentaje) || porcentaje === 0 || porcentaje < 0 || porcentaje > 100) {
                alert("Completá el nombre y un porcentaje distinto de 0 (entre 0 y 100).");
                return;
            }

            if (!fechaInicio || !fechaFin) {
                alert("Seleccioná la fecha de inicio y de fin en el calendario.");
                return;
            }

            if (fechaFin < fechaInicio) {
                alert("La fecha de fin no puede ser anterior a la fecha de inicio.");
                return;
            }

            var endpoint = idDescuentoEnEdicion !== null ? "descuento_modificar.php" : "descuento_agregar.php";
            var payload = {
                id_descuento: idDescuentoEnEdicion,
                nombre_descuento: nombre,
                porcentaje_descuento: porcentaje,
                fecha_inicio: fechaInicio,
                fecha_fin: fechaFin
            };

            fetch(RUTA_API + endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error("HTTP " + response.status);
                    }
                    return response.json();
                })
                .then(function (data) {
                    if (data.ok) {
                        limpiarFormularioDescuento();
                        cargarDescuentosDesdeBD();
                        animacionRingDescuento();
                    } else {
                        alert("Error al guardar: " + (data.error || "Error desconocido"));
                    }
                })
                .catch(function (error) {
                    console.log("Error al guardar:", error);
                    alert("Error de conexión con el servidor.");
                });
        };
    }

    if (btnCancelarEdicionDescuento) {
        btnCancelarEdicionDescuento.onclick = function () {
            limpiarFormularioDescuento();
        };
    }

    cargarDescuentosDesdeBD();

    function animacionRingDescuento() {
        var campana = document.querySelector(".campana");
        if (!campana) return;
        campana.className = campana.className.replace(/\banim-campana\b/g, "") + " anim-campana";
        setTimeout(function () {
            campana.className = campana.className.replace(/\banim-campana\b/g, "").replace(/^\s+|\s+$/g, "");
        }, 800);
    }
})();