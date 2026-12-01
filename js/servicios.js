const formServicio = document.getElementById("formServicio");
const listaServicios = document.getElementById("listaServicios");
const contadorServicios = document.getElementById("contadorServicios");
const tituloFormulario = document.getElementById("tituloFormulario");
const btnGuardarServicio = document.getElementById("btnGuardarServicio");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");

const inputNombre = document.getElementById("nombreServicio");
const inputPrecio = document.getElementById("precioServicio");
const inputDescripcion = document.getElementById("descripcionServicio");

// Ajustá a "api/" si tu HTML está en la raíz o "../api/" si está en una subcarpeta
const RUTA_API = "../api/";

let servicios = [];
let idEnEdicion = null;

function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        maximumFractionDigits: 2
    }).format(precio);
}

async function cargarServiciosDesdeBD() {
    try {
        const res = await fetch(RUTA_API + "servicios_listar.php");
        const data = await res.json();

        const lista = Array.isArray(data) ? data : (data.servicios || []);

        servicios = lista.map(srv => ({
            id: Number(srv.id_servicio),
            nombre: srv.nombre_servicio,
            precio: Number(srv.precio_servicio),
            descripcion: srv.descripcion || "Sin descripción"
        }));

        mostrarServicios();
    } catch (error) {
        console.error("Error al cargar servicios:", error);
        listaServicios.innerHTML = `
            <div class="mensaje-vacio">
                <i class="fa-solid fa-triangle-exclamation"></i>
                No se pudieron cargar los servicios desde el servidor.
            </div>
        `;
    }
}

function mostrarServicios() {
    listaServicios.innerHTML = "";
    contadorServicios.textContent = `${servicios.length} ${servicios.length === 1 ? "servicio" : "servicios"}`;

    if (servicios.length === 0) {
        listaServicios.innerHTML = `
            <div class="mensaje-vacio">
                <i class="fa-solid fa-concierge-bell"></i>
                Todavía no hay servicios registrados.
            </div>
        `;
        return;
    }

    servicios.forEach(servicio => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "tarjeta-servicio";

        const datos = document.createElement("div");
        datos.className = "datos-servicio";

        const nombre = document.createElement("span");
        nombre.className = "nombre-servicio";
        nombre.textContent = servicio.nombre;

        const descripcion = document.createElement("span");
        descripcion.className = "descripcion-servicio";
        descripcion.textContent = servicio.descripcion;

        datos.append(nombre, descripcion);

        const precio = document.createElement("span");
        precio.className = "precio-servicio";
        precio.textContent = formatearPrecio(servicio.precio);

        const acciones = document.createElement("div");
        acciones.className = "acciones-servicio";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-accion-servicio";
        btnEditar.title = "Editar servicio";
        btnEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';
        btnEditar.addEventListener("click", () => editarServicio(servicio.id));

        const btnEliminar = document.createElement("button");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-accion-servicio eliminar";
        btnEliminar.title = "Eliminar servicio";
        btnEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';
        btnEliminar.addEventListener("click", () => eliminarServicio(servicio.id));

        acciones.append(btnEditar, btnEliminar);
        tarjeta.append(datos, precio, acciones);
        listaServicios.appendChild(tarjeta);
    });
}

function limpiarFormulario() {
    formServicio.reset();
    idEnEdicion = null;
    tituloFormulario.textContent = "Nuevo servicio";
    btnGuardarServicio.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar servicio';
    btnCancelarEdicion.hidden = true;
}

function editarServicio(id) {
    const servicio = servicios.find(item => item.id === id);
    if (!servicio) return;

    idEnEdicion = id;
    inputNombre.value = servicio.nombre;
    inputPrecio.value = servicio.precio;
    inputDescripcion.value = servicio.descripcion === "Sin descripción" ? "" : servicio.descripcion;

    tituloFormulario.textContent = "Editar servicio";
    btnGuardarServicio.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar cambios';
    btnCancelarEdicion.hidden = false;

    document.querySelector(".panel-formulario").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
    inputNombre.focus();
}

async function eliminarServicio(id) {
    const servicio = servicios.find(item => item.id === id);
    if (!servicio) return;

    if (!confirm(`¿Seguro que querés eliminar el servicio "${servicio.nombre}"?`)) {
        return;
    }

    try {
        const res = await fetch(RUTA_API + "servicio_borrar.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_servicio: id })
        });
        const data = await res.json();

        if (data.ok) {
            if (idEnEdicion === id) limpiarFormulario();
            await cargarServiciosDesdeBD();
        } else {
            alert("No se pudo eliminar: " + (data.error || "Error desconocido"));
        }
    } catch (error) {
        console.error("Error al eliminar:", error);
        alert("Error de conexión con el servidor.");
    }
}

formServicio.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nombre = inputNombre.value.trim();
    const precio = Number(inputPrecio.value);
    const descripcion = inputDescripcion.value.trim();

    if (!nombre || !descripcion || inputPrecio.value === "" || !Number.isFinite(precio) || precio < 0) {
        alert("Completá todos los campos con datos válidos.");
        return;
    }

    const endpoint = idEnEdicion !== null ? "servicio_modificar.php" : "servicio_agregar.php";
    const payload = {
        id_servicio: idEnEdicion,
        nombre_servicio: nombre,
        precio_servicio: precio,
        descripcion: descripcion
    };

    try {
        const res = await fetch(RUTA_API + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.ok) {
            limpiarFormulario();
            await cargarServiciosDesdeBD();
        } else {
            alert("Error al guardar: " + (data.error || "Error desconocido"));
        }
    } catch (error) {
        console.error("Error al guardar:", error);
        alert("Error de conexión con el servidor.");
    }
});

btnCancelarEdicion.addEventListener("click", limpiarFormulario);

cargarServiciosDesdeBD();