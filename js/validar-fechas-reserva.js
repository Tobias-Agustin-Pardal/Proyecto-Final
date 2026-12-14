
(function () {
    var API_VERIFICAR_FECHA = "/kalua_gestion/api/reservas/verificar_fecha.php";

    var form = document.getElementById("formNuevaReserva");
    var selectCabana = document.getElementById("resCabana");

    var inputDesde = document.getElementById("resFechaDesde");
    var inputHasta = document.getElementById("resFechaHasta");

    var inputHoraDesde = document.getElementById("resHoraDesde");
    var inputHoraHasta = document.getElementById("resHoraHasta");

    if (
        !form || !selectCabana ||
        !inputDesde || !inputHasta ||
        !inputHoraDesde || !inputHoraHasta
    ) return;

    var seqConsulta = 0;
    var ultimaAlertaClave = "";
    var omitirSiguienteSubmit = false;

    function esModoEdicion() {
        var raw = form.getAttribute("data-edit-id");
        return Boolean(raw && Number(raw) > 0);
    }

    function obtenerIdReserva() {
        return esModoEdicion()
            ? Number(form.getAttribute("data-edit-id"))
            : 0;
    }

    function obtenerFechas() {
        if (
            !inputDesde.value ||
            !inputHasta.value ||
            !inputHoraDesde.value ||
            !inputHoraHasta.value
        ) {
            return null;
        }

        var desde = inputDesde.value + " " + inputHoraDesde.value + ":00";
        var hasta = inputHasta.value + " " + inputHoraHasta.value + ":00";

        return { desde: desde, hasta: hasta };
    }

    function consultarChoque(mostrarAlerta) {
        var idCab = selectCabana.value;
        var fechas = obtenerFechas();

        if (!idCab || !fechas) {
            ultimaAlertaClave = "";
            return Promise.resolve(false);
        }

        if (fechas.hasta <= fechas.desde) {
            ultimaAlertaClave = "";
            return Promise.resolve(false);
        }

        var seq = ++seqConsulta;

        var idReserva = obtenerIdReserva();

        var clave =
            idCab + "|" +
            fechas.desde + "|" +
            fechas.hasta + "|" +
            idReserva;

        var parametros = new URLSearchParams({
            id_cabana: idCab,
            fecha_desde: fechas.desde,
            fecha_hasta: fechas.hasta
        });

        if (idReserva > 0) {
            parametros.append("id_reserva", idReserva);
        }

        return fetch(API_VERIFICAR_FECHA + "?" + parametros.toString())
            .then(function (resp) {
                if (!resp.ok) {
                    throw new Error("Error al consultar disponibilidad");
                }

                return resp.json();
            })
            .then(function (data) {
                if (seq !== seqConsulta) return false;

                var choca = Boolean(data && data.ok && data.coincide);

                if (choca) {
                    if (mostrarAlerta && ultimaAlertaClave !== clave) {
                        ultimaAlertaClave = clave;
                        alert("La cabaña ya tiene una reserva en ese horario.");
                    }

                    return true;
                }

                ultimaAlertaClave = "";
                return false;
            })
            .catch(function () {
                if (seq === seqConsulta) {
                    console.error("No se pudo verificar la disponibilidad.");
                }

                return false;
            });
    }

    function verificarCambio() {
        ultimaAlertaClave = "";
        consultarChoque(true);
    }

    selectCabana.addEventListener("change", verificarCambio);
    inputDesde.addEventListener("change", verificarCambio);
    inputHasta.addEventListener("change", verificarCambio);
    inputHoraDesde.addEventListener("change", verificarCambio);
    inputHoraHasta.addEventListener("change", verificarCambio);

    form.addEventListener("submit", function (e) {
        if (omitirSiguienteSubmit) {
            omitirSiguienteSubmit = false;
            return;
        }

        var fechas = obtenerFechas();

        if (!selectCabana.value || !fechas) return;

        if (fechas.hasta <= fechas.desde) {
            e.preventDefault();
            e.stopImmediatePropagation();

            alert("La fecha y hora de salida deben ser posteriores a las de entrada.");
            return;
        }

        e.preventDefault();
        e.stopImmediatePropagation();

        consultarChoque(false).then(function (choca) {
            if (choca) {
                alert("La cabaña ya tiene una reserva en ese horario.");
                return;
            }

            omitirSiguienteSubmit = true;

            if (typeof form.requestSubmit === "function") {
                form.requestSubmit();
            } else {
                form.dispatchEvent(
                    new Event("submit", {
                        cancelable: true,
                        bubbles: true
                    })
                );
            }
        });
    }, true);

})();
