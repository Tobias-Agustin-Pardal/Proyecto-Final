var servicios_data = [];

function buscarPadreConClase(elemento, claseBuscada) {
    while (elemento) {
        if (elemento.classList && elemento.classList.contains(claseBuscada)) {
            return elemento;
        }
        elemento = elemento.parentNode;
    }
    return null;
}

function cargarServicios() {
    var menuServicios = document.getElementById("menuServicios");

    fetch("/kalua_gestion/api/servicio/servicio_lista.php")
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            if (!data.ok || !data.servicios) {
                console.log("Error al cargar servicios:", data.error);
                return;
            }

            servicios_data = data.servicios;

            if (!menuServicios) {
                return;
            }

            menuServicios.innerHTML = "";
            for (var i = 0; i < servicios_data.length; i++) {
                var srv = servicios_data[i];
                var opcion = document.createElement("div");
                opcion.className = "opcion-servicio";
                opcion.setAttribute("data-id", srv.id_servicio);
                opcion.setAttribute("data-nombre", srv.nombre_servicio);
                opcion.setAttribute("data-precio", srv.precio_servicio);
                opcion.innerHTML = srv.nombre_servicio + " - $" + srv.precio_servicio;
                menuServicios.appendChild(opcion);
            }
        })
        .catch(function (err) {
            console.log("Fallo de red:", err);
        });
}

// Funciones globales para que reservas.js / reservas-lista.js puedan limpiar, cerrar o rehidratar
window.cerrarMenuServicios = function () {
    var menuServicios = document.getElementById("menuServicios");
    if (menuServicios) {
        menuServicios.classList.remove("abierto");
    }
};

window.limpiarBurbujasServicios = function () {
    var divServicios = document.getElementById("divServicios");
    if (!divServicios) return;
    var burbujasRestantes = divServicios.querySelectorAll(".burbuja-servicio");
    for (var j = 0; j < burbujasRestantes.length; j++) {
        burbujasRestantes[j].remove();
    }
};

window.agregarBurbujaServicio = function (srv) {
    var divServicios = document.getElementById("divServicios");
    var btnAbrirMenu = document.getElementById("btnAbrirMenuServicios");
    if (!divServicios || !srv) return;

    var id = String(srv.id_servicio ?? srv.id ?? "");
    var nombre = String(srv.nombre_servicio ?? srv.nombre ?? "Servicio");
    var precio = Number(srv.precio ?? srv.precio_servicio ?? 0) || 0;

    if (!id) return;

    var burbujasActuales = divServicios.getElementsByClassName("burbuja-servicio");
    for (var i = 0; i < burbujasActuales.length; i++) {
        var burbujaId = burbujasActuales[i].getAttribute("data-id");
        var burbujaNombre = burbujasActuales[i].getAttribute("data-nombre");
        if (burbujaId === id || burbujaNombre === nombre) {
            return;
        }
    }

    var burbuja = document.createElement("span");
    burbuja.className = "burbuja-servicio";
    burbuja.setAttribute("data-id", id);
    burbuja.setAttribute("data-nombre", nombre);
    burbuja.setAttribute("data-precio", precio);
    burbuja.innerHTML =
        nombre +
        ' <button type="button" class="btn-quitar-servicio" aria-label="Quitar ' +
        nombre +
        '"><i class="fa-solid fa-xmark"></i></button>';

    if (btnAbrirMenu && btnAbrirMenu.parentNode === divServicios) {
        divServicios.insertBefore(burbuja, btnAbrirMenu);
    } else {
        divServicios.appendChild(burbuja);
    }
};

document.addEventListener("DOMContentLoaded", function () {
    var divServicios = document.getElementById("divServicios");
    var menuServicios = document.getElementById("menuServicios");

    if (!divServicios || !menuServicios) return;

    document.addEventListener("click", function (e) {
        var target = e.target;

        // 1. Abrir o cerrar el menú con el botón +
        if (target.id === "btnAbrirMenuServicios" || (target.parentNode && target.parentNode.id === "btnAbrirMenuServicios")) {
            cargarServicios();
            menuServicios.classList.toggle("abierto");
            return;
        }

        // 2. Elegir un servicio de la lista
        var opcionSrv = buscarPadreConClase(target, "opcion-servicio");
        if (opcionSrv) {
            var id = opcionSrv.getAttribute("data-id");
            var nombre = opcionSrv.getAttribute("data-nombre");
            var precio = Number(opcionSrv.getAttribute("data-precio")) || 0;

            window.agregarBurbujaServicio({
                id_servicio: id,
                nombre_servicio: nombre,
                precio_servicio: precio
            });

            if (typeof window.recalcularMontos === "function") {
                window.recalcularMontos();
            }

            menuServicios.classList.remove("abierto");
            return;
        }

        // 3. Quitar una burbuja con la X
        var btnQuitar = buscarPadreConClase(target, "btn-quitar-servicio");
        if (btnQuitar) {
            var burbujaAQuitar = buscarPadreConClase(btnQuitar, "burbuja-servicio");
            if (burbujaAQuitar && burbujaAQuitar.parentNode) {
                burbujaAQuitar.parentNode.removeChild(burbujaAQuitar);
            }
            if (typeof window.recalcularMontos === "function") {
                window.recalcularMontos();
            }
            return;
        }

        // 4. Cerrar menú si hacés clic afuera
        if (!buscarPadreConClase(target, "selector-servicios-wrap")) {
            menuServicios.classList.remove("abierto");
        }
    });
});