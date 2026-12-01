// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL =
    "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Presentacion";

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tabla = document.getElementById("tabla-presentaciones");

const formularioConsulta = document.getElementById("form-consulta");
const buscarId = document.getElementById("buscar-id");
const soloActivos = document.getElementById("solo-activos");

const formularioPresentacion = document.getElementById("form-presentacion");
const campoId = document.getElementById("idPresentacion");
const campoNombre = document.getElementById("nombre");
const campoCantidad = document.getElementById("cantidad");
const campoUnidad = document.getElementById("idUnidadMedida");

const tituloFormulario = document.getElementById("titulo-formulario");

// ============================================
// MENSAJES
// ============================================

function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = tipo;
}

function limpiarMensaje() {
    mensaje.textContent = "";
    mensaje.className = "";
}

// ============================================
// COMUNICACIÓN CON LA API
// ============================================

async function solicitarAPI(url, opciones = {}) {
    let respuesta;

    try {
        respuesta = await fetch(url, opciones);
    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error(
                "No fue posible conectar con la API. Verifica tu conexión, los permisos CORS y que el servidor esté disponible."
            );
        }

        throw error;
    }

    const texto = await respuesta.text();
    let resultado = null;

    if (texto) {
        try {
            resultado = JSON.parse(texto);
        } catch {
            resultado = { mensaje: texto };
        }
    }

    if (!respuesta.ok) {
        let detalle = resultado?.mensaje || "";

        if (respuesta.status === 400) {
            detalle = detalle || "Los datos enviados no son válidos.";
        } else if (respuesta.status === 401) {
            detalle = detalle || "No estás autorizado para realizar esta operación.";
        } else if (respuesta.status === 403) {
            detalle = detalle || "No tienes permisos para realizar esta operación.";
        } else if (respuesta.status === 404) {
            detalle = detalle || "No se encontró el registro solicitado.";
        } else if (respuesta.status === 405) {
            detalle = detalle || "La API no permite ejecutar este método en el endpoint.";
        } else if (respuesta.status === 415) {
            detalle = detalle || "El formato de los datos enviados no es compatible.";
        } else if (respuesta.status >= 500) {
            detalle = detalle || "Ocurrió un error interno en el servidor.";
        }

        throw new Error(`Error HTTP ${respuesta.status}: ${detalle}`);
    }

    return resultado;
}

// ============================================
// ESCAPAR TEXTO HTML
// ============================================

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

// ============================================
// CONSULTAR PRESENTACIONES
// ============================================

async function consultarPresentaciones() {
    limpiarMensaje();

    try {
        const parametros = new URLSearchParams();

        const id = buscarId.value.trim();

        if (id) {
            parametros.append("idPresentacion", id);
        }

        if (soloActivos.checked) {
            parametros.append("soloActivos", "true");
        }

        const consulta = parametros.toString();

        const url = consulta
            ? `${API_URL}?${consulta}`
            : API_URL;

        const resultado = await solicitarAPI(url);

        const registros = Array.isArray(resultado)
            ? resultado
            : resultado
                ? [resultado]
                : [];

        mostrarPresentaciones(registros);

        if (registros.length === 0) {
            mostrarMensaje(
                "No se encontraron presentaciones.",
                "mensaje-info"
            );
        } else {
            mostrarMensaje(
                `Se encontraron ${registros.length} registro(s).`,
                "mensaje-exito"
            );
        }

    } catch (error) {
        console.error("Error al consultar presentaciones:", error);

        tabla.innerHTML = `
            <tr>
                <td colspan="7">No fue posible cargar los registros.</td>
            </tr>
        `;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// MOSTRAR PRESENTACIONES EN LA TABLA
// ============================================

function mostrarPresentaciones(presentaciones) {
    tabla.replaceChildren();

    if (presentaciones.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="7">No hay registros disponibles.</td>
            </tr>
        `;
        return;
    }

    presentaciones.forEach(presentacion => {
        const fila = document.createElement("tr");

        const activo = presentacion.activo === true;

        fila.innerHTML = `
            <td>${escaparHTML(presentacion.idPresentacion)}</td>
            <td>${escaparHTML(presentacion.nombre)}</td>
            <td>${escaparHTML(presentacion.cantidad)}</td>
            <td>${escaparHTML(presentacion.unidadMedida || "Sin unidad")}</td>
            <td>${escaparHTML(presentacion.abreviatura || "—")}</td>
            <td>${activo ? "Sí" : "No"}</td>
            <td>
                <button type="button" class="btn-editar">
                    Editar
                </button>

                <button type="button" class="btn-eliminar"
                    ${activo ? "" : "disabled"}>
                    Dar de baja
                </button>
            </td>
        `;

        fila.querySelector(".btn-editar").addEventListener("click", () => {
            editarPresentacion(presentacion);
        });

        fila.querySelector(".btn-eliminar").addEventListener("click", () => {
            eliminarPresentacion(presentacion.idPresentacion);
        });

        tabla.appendChild(fila);
    });
}

// ============================================
// PREPARAR MODIFICACIÓN
// ============================================

function editarPresentacion(presentacion) {
    campoId.value = presentacion.idPresentacion;
    campoNombre.value = presentacion.nombre || "";
    campoCantidad.value = presentacion.cantidad ?? "";
    campoUnidad.value = presentacion.idUnidadMedida ?? "";

    tituloFormulario.textContent = "Modificar presentación";

    limpiarMensaje();

    formularioPresentacion.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ============================================
// LIMPIAR FORMULARIO
// ============================================

function limpiarFormulario() {
    formularioPresentacion.reset();

    campoId.value = "";

    tituloFormulario.textContent = "Registrar presentación";
}

// ============================================
// REGISTRAR O MODIFICAR PRESENTACIÓN
// ============================================

async function guardarPresentacion(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const id = campoId.value.trim();
    const nombre = campoNombre.value.trim();

    const cantidad = Number(campoCantidad.value);
    const idUnidad = Number(campoUnidad.value);

    if (!nombre) {
        mostrarMensaje(
            "Debes ingresar el nombre de la presentación.",
            "mensaje-error"
        );
        return;
    }

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
        mostrarMensaje(
            "La cantidad debe ser un número mayor que cero.",
            "mensaje-error"
        );
        return;
    }

    if (!Number.isInteger(idUnidad) || idUnidad <= 0) {
        mostrarMensaje(
            "Debes ingresar un ID de unidad de medida válido.",
            "mensaje-error"
        );
        return;
    }

    const datos = {
        idPresentacion: id ? Number(id) : null,
        nombre: nombre,
        cantidad: cantidad,
        idUnidadMedida: idUnidad
    };

    try {
        const resultado = await solicitarAPI(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            resultado?.mensaje || "Presentación guardada correctamente.",
            "mensaje-exito"
        );

        limpiarFormulario();
        await consultarPresentaciones();

    } catch (error) {
        console.error("Error al guardar presentación:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// DAR DE BAJA UNA PRESENTACIÓN
// ============================================

async function eliminarPresentacion(id) {
    const confirmar = confirm(
        `¿Estás seguro de que deseas dar de baja la presentación con ID ${id}?`
    );

    if (!confirmar) {
        return;
    }

    limpiarMensaje();

    try {
        const resultado = await solicitarAPI(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        mostrarMensaje(
            resultado?.mensaje || "Presentación dada de baja correctamente.",
            "mensaje-exito"
        );

        await consultarPresentaciones();

    } catch (error) {
        console.error("Error al dar de baja presentación:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// EVENTOS
// ============================================

formularioConsulta.addEventListener("submit", evento => {
    evento.preventDefault();
    consultarPresentaciones();
});

formularioPresentacion.addEventListener("submit", guardarPresentacion);

document.getElementById("btn-cancelar").addEventListener("click", () => {
    limpiarFormulario();
    limpiarMensaje();
});

document.getElementById("btn-limpiar-consulta").addEventListener("click", () => {
    formularioConsulta.reset();
    consultarPresentaciones();
});

// ============================================
// CONSULTA AUTOMÁTICA AL ABRIR LA PÁGINA
// ============================================

consultarPresentaciones();