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

        return dias > 0 ? dias : 0;
    }

    // La dejamos en window para que servicios.js la pueda ejecutar al agregar/quitar burbujas
    window.recalcularMontos = function () {
        var dias = calcularDias();
        numDiasEl.textContent = dias;

        var opcionCabana = selectCabana.options[selectCabana.selectedIndex];
        var precioNoche = 0;
        if (opcionCabana && opcionCabana.getAttribute("data-precio-noche")) {
            precioNoche = Number(opcionCabana.getAttribute("data-precio-noche")) || 0;
        }

        var totalExtras = 0;
        if (divServicios) {
            var extras = divServicios.querySelectorAll(".burbuja-servicio");
            for (var i = 0; i < extras.length; i++) {
                totalExtras += Number(extras[i].getAttribute("data-precio")) || 0;
            }
        }

        var total = (dias * precioNoche) + totalExtras;
        var sena = total * 0.25;

        valorSenaEl.textContent = formatearPesos(sena);
        valorTotalEl.textContent = formatearPesos(total);
    };

    function abrirModal() {
        modal.classList.add("activo");
        modal.setAttribute("aria-hidden", "false");
        window.recalcularMontos();
    }

    function cerrarModal() {
        modal.classList.remove("activo");
        modal.setAttribute("aria-hidden", "true");
        if (typeof window.cerrarMenuServicios === "function") {
            window.cerrarMenuServicios();
        }
    }

    if (btnAbrir) btnAbrir.addEventListener("click", abrirModal);
    if (btnCerrar) btnCerrar.addEventListener("click", cerrarModal);
    if (btnCancelar) btnCancelar.addEventListener("click", cerrarModal);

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

    selectCabana.addEventListener("change", window.recalcularMontos);
    inputDesde.addEventListener("change", window.recalcularMontos);
    inputHasta.addEventListener("change", window.recalcularMontos);

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        var serviciosSeleccionados = [];
        if (divServicios) {
            var burbujas = divServicios.querySelectorAll(".burbuja-servicio");
            for (var i = 0; i < burbujas.length; i++) {
                serviciosSeleccionados.push({
                    id_servicio: burbujas[i].getAttribute("data-id"),
                    nombre: burbujas[i].getAttribute("data-nombre"),
                    precio: burbujas[i].getAttribute("data-precio")
                });
            }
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
        if (typeof window.limpiarBurbujasServicios === "function") {
            window.limpiarBurbujasServicios();
        }
        window.recalcularMontos();
        cerrarModal();
    });
});