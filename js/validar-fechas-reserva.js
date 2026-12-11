(function () {
    var API_VERIFICAR_FECHA = "/kalua_gestion/api/reservas/verificar_fecha.php";

    var form = document.getElementById("formNuevaReserva");
    var selectCabana = document.getElementById("resCabana");
    var inputDesde = document.getElementById("resFechaDesde");
    var inputHasta = document.getElementById("resFechaHasta");

    if (!form || !selectCabana || !inputDesde || !inputHasta) return;

    var seqConsulta = 0;
    var ultimaAlertaClave = "";
    var omitirSiguienteSubmit = false;

    function esModoEdicion() {
        var raw = form.getAttribute("data-edit-id");
        return Boolean(raw && Number(raw) > 0);
    }

    function consultarChoque(mostrarAlerta) {
        if (esModoEdicion()) return Promise.resolve(false);

        var idCab = selectCabana.value;
        var desde = inputDesde.value;
        var hasta = inputHasta.value;

        if (!idCab || !desde || !hasta || hasta <= desde) {
            ultimaAlertaClave = "";
            return Promise.resolve(false);
        }

        var seq = ++seqConsulta;
        var clave = idCab + "|" + desde + "|" + hasta;
        var url =
            API_VERIFICAR_FECHA +
            "?id_cabana=" + encodeURIComponent(idCab) +
            "&fecha_desde=" + encodeURIComponent(desde) +
            "&fecha_hasta=" + encodeURIComponent(hasta);

        return fetch(url)
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (seq !== seqConsulta) return false;
                var choca = Boolean(data && data.ok && data.coincide);
                if (choca) {
                    if (mostrarAlerta && ultimaAlertaClave !== clave) {
                        ultimaAlertaClave = clave;
                        alert("Error, la fecha coincide con otra reserva");
                    }
                    return true;
                }
                ultimaAlertaClave = "";
                return false;
            })
            .catch(function () {
                return false;
            });
    }

    selectCabana.addEventListener("change", function () {
        ultimaAlertaClave = "";
        consultarChoque(true);
    });

    inputDesde.addEventListener("change", function () {
        consultarChoque(true);
    });

    inputHasta.addEventListener("change", function () {
        consultarChoque(true);
    });

    // Fase de captura (true) para frenar antes de que corra el submit de popup-serv.js
    form.addEventListener("submit", function (e) {
        if (omitirSiguienteSubmit) {
            omitirSiguienteSubmit = false;
            return;
        }

        if (esModoEdicion()) return;

        var idCab = selectCabana.value;
        var desde = inputDesde.value;
        var hasta = inputHasta.value;

        if (!idCab || !desde || !hasta || hasta <= desde) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        consultarChoque(false).then(function (choca) {
            if (choca) {
                alert("Error, la fecha coincide con otra reserva");
                return;
            }

            omitirSiguienteSubmit = true;
            if (typeof form.requestSubmit === "function") {
                form.requestSubmit();
            } else {
                form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
            }
        });
    }, true);
})();