var formServicio = document.getElementById("formServicio");
var listaServicios = document.getElementById("listaServicios");
var contadorServicios = document.getElementById("contadorServicios");
var tituloFormulario = document.getElementById("tituloFormulario");
var btnGuardarServicio = document.getElementById("btnGuardarServicio");
var btnCancelarEdicion = document.getElementById("btnCancelarEdicion");

var inputNombre = document.getElementById("nombreServicio");
var inputPrecio = document.getElementById("precioServicio");
var inputDescripcion = document.getElementById("descripcionServicio");

var RUTA_API = "/kalua_gestion/api/";

var servicios = [];
var idEnEdicion = null;

function formatearPrecio(precio) {
    var num = Number(precio) || 0;
    return "$" + Math.round(num).toLocaleString("es-AR");
}

function cargarServiciosDesdeBD() {
    fetch(RUTA_API + "servicio_lista.php")
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            var lista = [];
            if (Array.isArray(data)) {
                lista = data;
            } else if (data && data.servicios) {
                lista = data.servicios;
            }

            servicios = [];
            for (var i = 0; i < lista.length; i++) {
                var srv = lista[i];
                servicios.push({
                    id: Number(srv.id_servicio),
                    nombre: srv.nombre_servicio,
                    precio: Number(srv.precio_servicio),
                    descripcion: srv.descripcion ? srv.descripcion : "Sin descripción"
                });
            }

            mostrarServicios();
        })
        .catch(function (error) {
            console.log("Error al cargar servicios:", error);
            listaServicios.innerHTML =
                '<div class="mensaje-vacio">' +
                '<i class="fa-solid fa-triangle-exclamation"></i> ' +
                "No se pudieron cargar los servicios desde el servidor." +
                "</div>";
        });
}

function mostrarServicios() {
    listaServicios.innerHTML = "";
    var textoContador = servicios.length + (servicios.length === 1 ? " servicio" : " servicios");
    contadorServicios.textContent = textoContador;

    if (servicios.length === 0) {
        listaServicios.innerHTML =
            '<div class="mensaje-vacio">' +
            '<i class="fa-solid fa-concierge-bell"></i> ' +
            "Todavía no hay servicios registrados." +
            "</div>";
        return;
    }

    for (var i = 0; i < servicios.length; i++) {
        (function (servicio) {
            var tarjeta = document.createElement("article");
            tarjeta.className = "tarjeta-servicio";

            var datos = document.createElement("div");
            datos.className = "datos-servicio";

            var nombre = document.createElement("span");
            nombre.className = "nombre-servicio";
            nombre.textContent = servicio.nombre;

            var descripcion = document.createElement("span");
            descripcion.className = "descripcion-servicio";
            descripcion.textContent = servicio.descripcion;

            datos.appendChild(nombre);
            datos.appendChild(descripcion);

            var precio = document.createElement("span");
            precio.className = "precio-servicio";
            precio.textContent = formatearPrecio(servicio.precio);

            var acciones = document.createElement("div");
            acciones.className = "acciones-servicio";

            var btnEditar = document.createElement("button");
            btnEditar.type = "button";
            btnEditar.className = "btn-accion-servicio";
            btnEditar.title = "Editar servicio";
            btnEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';
            btnEditar.onclick = function () {
                editarServicio(servicio.id);
                
            };

            var btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "btn-accion-servicio eliminar";
            btnEliminar.title = "Eliminar servicio";
            btnEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';
            btnEliminar.onclick = function () {
                eliminarServicio(servicio.id);
            };

            acciones.appendChild(btnEditar);
            acciones.appendChild(btnEliminar);

            tarjeta.appendChild(datos);
            tarjeta.appendChild(precio);
            tarjeta.appendChild(acciones);
            listaServicios.appendChild(tarjeta);
        })(servicios[i]);
    }
}

function buscarServicioPorId(id) {
    for (var i = 0; i < servicios.length; i++) {
        if (servicios[i].id === id) {
            return servicios[i];
        }
    }
    return null;
}

function limpiarFormulario() {
    formServicio.reset();
    idEnEdicion = null;
    tituloFormulario.textContent = "Nuevo servicio";
    btnGuardarServicio.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar servicio';
    btnCancelarEdicion.hidden = true;
}

function editarServicio(id) {
    var servicio = buscarServicioPorId(id);
    if (!servicio) return;

    idEnEdicion = id;
    inputNombre.value = servicio.nombre;
    inputPrecio.value = servicio.precio;
    inputDescripcion.value = servicio.descripcion === "Sin descripción" ? "" : servicio.descripcion;

    tituloFormulario.textContent = "Editar servicio";
    btnGuardarServicio.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar cambios';
    btnCancelarEdicion.hidden = false;

    var panel = document.querySelector(".panel-formulario");
    if (panel && panel.scrollIntoView) {
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    inputNombre.focus();
}

function eliminarServicio(id) {
    var servicio = buscarServicioPorId(id);
    if (!servicio) return;

    if (!confirm('¿Seguro que querés eliminar el servicio "' + servicio.nombre + '"?')) {
        return;
    }

    fetch(RUTA_API + "servicio_borrar.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_servicio: id })
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            if (data.ok) {
                if (idEnEdicion === id) {
                    limpiarFormulario();
                    
                }
                cargarServiciosDesdeBD();
                animacionRing()
            } else {
                alert("No se pudo eliminar: " + (data.error || "Error desconocido"));
            }
        })
        .catch(function (error) {
            console.log("Error al eliminar:", error);
            alert("Error de conexión con el servidor.");
        });
}

formServicio.onsubmit = function (event) {
    event.preventDefault();

    var nombre = inputNombre.value.trim();
    var precio = Number(inputPrecio.value);
    var descripcion = inputDescripcion.value.trim();

    if (!nombre || inputPrecio.value === "" || isNaN(precio) || precio < 0) {
        alert("Completá todos los campos con datos válidos.");
        return;
    }

    var endpoint = idEnEdicion !== null ? "servicio_modificar.php" : "servicio_agregar.php";
    var payload = {
        id_servicio: idEnEdicion,
        nombre_servicio: nombre,
        precio_servicio: precio,
        descripcion: descripcion
    };

    fetch(RUTA_API + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {
            if (data.ok) {
                limpiarFormulario();
                cargarServiciosDesdeBD();
                animacionRing()
            } else {
                alert("Error al guardar: " + (data.error || "Error desconocido"));
            }
        })
        .catch(function (error) {
            console.log("Error al guardar:", error);
            alert("Error de conexión con el servidor.");
        });
};

btnCancelarEdicion.onclick = function () {
    limpiarFormulario();
};

cargarServiciosDesdeBD();

function animacionRing(){
    var campana = document.querySelector(".campana");
    campana.classList.add ("anim-campana")
    campana.addEventListener("animationend", () => {
        campana.classList.remove("anim-campana");
    }, { once: true });

}