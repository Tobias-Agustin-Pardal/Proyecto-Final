document.addEventListener("DOMContentLoaded", function () {
    var modal = document.getElementById("modalNuevaReserva");
    var btnAbrir = document.getElementById("btnNuevaReserva");
    var btnCerrar = document.getElementById("btnCerrarModal");
    var btnCancelar = document.getElementById("btnCancelarModal");
    var form = document.getElementById("formNuevaReserva");

    var selectCabana = document.getElementById("resCabana");
    var inputDesde = document.getElementById("resFechaDesde");
    var inputHasta = document.getElementById("resFechaHasta");
    var numDiasEl = document.querySelector("#badgeDias .num-dias");

    var divServicios = document.getElementById("divServicios");
    var menuServicios = document.getElementById("menuServicios");

    var valorSenaEl = document.getElementById("valorSena");
    var valorTotalEl = document.getElementById("valorTotal");

    if (!modal) return;

    function formatearPesos(num) {
        return "$" + Math.round(num).toLocaleString("es-AR");
    }

    function calcularDias() {
        if (!inputDesde.value || !inputHasta.value) {
            return 0;
        }

        var inicio = new Date(inputDesde.value + "T00:00:00");
        var fin = new Date(inputHasta.value + "T00:00:00");
        var diffMs = fin - inicio;
        var dias = Math.round(diffMs / (1000 * 60 * 60 * 24));

        if (dias > 0) {
            return dias;
        } else {
            return 0;
        }
    }

    function recalcularMontos() {
        var dias = calcularDias();
        numDiasEl.textContent = dias;

        var opcionCabana = selectCabana.options[selectCabana.selectedIndex];
        var precioNoche = 0;
        if (opcionCabana && opcionCabana.getAttribute("data-precio-noche")) {
            precioNoche = Number(opcionCabana.getAttribute("data-precio-noche")) || 0;
        }

        var extras = divServicios.querySelectorAll(".burbuja-servicio");
        var totalExtras = 0;
        for (var i = 0; i < extras.length; i++) {
            totalExtras += Number(extras[i].getAttribute("data-precio")) || 0;
        }

        var total = (dias * precioNoche) + totalExtras;
        var sena = total * 0.3;

        valorSenaEl.textContent = formatearPesos(sena);
        valorTotalEl.textContent = formatearPesos(total);
    }

    function abrirModal() {
        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");
        recalcularMontos();
    }

    function cerrarModal() {
        modal.classList.remove("activo");
        modal.setAttribute("aria-hidden", "true");
        menuServicios.classList.remove("abierto");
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
        if (e.key === "Escape" && modal.classList.contains("activo")) {
            cerrarModal();
        }
    });

    selectCabana.addEventListener("change", recalcularMontos);
    inputDesde.addEventListener("change", recalcularMontos);
    inputHasta.addEventListener("change", recalcularMontos);

    document.addEventListener("click", function (e) {
        var btnMas = e.target.closest("#btnAbrirMenuServicios");
        var opcionSrv = e.target.closest(".opcion-servicio");
        var btnQuitar = e.target.closest(".btn-quitar-servicio");

        if (btnMas) {
            menuServicios.classList.toggle("abierto");
            return;
        }

        if (opcionSrv) {
            var nombre = opcionSrv.getAttribute("data-nombre");
            var precio = Number(opcionSrv.getAttribute("data-precio")) || 0;
            var burbujasActuales = divServicios.querySelectorAll(".burbuja-servicio");
            var yaExiste = false;

            for (var i = 0; i < burbujasActuales.length; i++) {
                if (burbujasActuales[i].getAttribute("data-nombre") === nombre) {
                    yaExiste = true;
                    break;
                }
            }

            if (!yaExiste) {
                var burbuja = document.createElement("span");
                burbuja.className = "burbuja-servicio";
                burbuja.setAttribute("data-nombre", nombre);
                burbuja.setAttribute("data-precio", precio);
                burbuja.innerHTML =
                    nombre +
                    ' <button type="button" class="btn-quitar-servicio" aria-label="Quitar ' +
                    nombre +
                    '"><i class="fa-solid fa-xmark"></i></button>';

                divServicios.insertBefore(burbuja, document.getElementById("btnAbrirMenuServicios"));
                recalcularMontos();
            }

            menuServicios.classList.remove("abierto");
            return;
        }

        if (btnQuitar) {
            var burbujaAQuitar = btnQuitar.closest(".burbuja-servicio");
            if (burbujaAQuitar) {
                burbujaAQuitar.remove();
            }
            recalcularMontos();
            return;
        }

        if (!e.target.closest(".selector-servicios-wrap")) {
            menuServicios.classList.remove("abierto");
        }
    });

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        var serviciosSeleccionados = [];
        var burbujas = divServicios.querySelectorAll(".burbuja-servicio");
        for (var i = 0; i < burbujas.length; i++) {
            serviciosSeleccionados.push(burbujas[i].getAttribute("data-nombre"));
        }

        console.log("Reserva lista:", {
            cabana: selectCabana.value,
            metodo_pago: document.getElementById("resMetodoPago").value,
            nombre: document.getElementById("resNombre").value,
            apellido: document.getElementById("resApellido").value,
            dni: document.getElementById("resDni").value,
            telefono: document.getElementById("resTelefono").value,
            mail: document.getElementById("resMail").value,
            fecha_desde: inputDesde.value,
            fecha_hasta: inputHasta.value,
            dias: calcularDias(),
            servicios: serviciosSeleccionados,
            total: valorTotalEl.textContent,
            sena: valorSenaEl.textContent
        });

        form.reset();
        var burbujasRestantes = divServicios.querySelectorAll(".burbuja-servicio");
        for (var j = 0; j < burbujasRestantes.length; j++) {
            burbujasRestantes[j].remove();
        }
        recalcularMontos();
        cerrarModal();
    });
});