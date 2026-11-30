// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL =
    "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/InventarioEstatus";

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tabla = document.getElementById("tabla-estatus");

const formularioConsulta = document.getElementById("form-consulta");
const buscarId = document.getElementById("buscar-id");
const soloActivos = document.getElementById("solo-activos");

const formularioEstatus = document.getElementById("form-estatus");
const campoId = document.getElementById("idEstatus");
const campoEstatus = document.getElementById("estatus");
const campoDescripcion = document.getElementById("descripcion");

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

        throw new Error(
            `Error HTTP ${respuesta.status}: ${detalle}`
        );
    }

    return resultado;
}

// ============================================
// CONSULTAR ESTATUS
// ============================================

async function consultarEstatus() {
    limpiarMensaje();

    try {
        const parametros = new URLSearchParams();

        const id = buscarId.value.trim();

        if (id) {
            parametros.append("idEstatus", id);
        }

        if (soloActivos.checked) {
            parametros.append("soloActivos", "true");
        }

        const consulta = parametros.toString();
        const url = consulta
            ? `${API_URL}?${consulta}`
            : API_URL;

        const resultado = await solicitarAPI(url);

        // La API puede devolver un objeto o un arreglo.
        const registros = Array.isArray(resultado)
            ? resultado
            : resultado
                ? [resultado]
                : [];

        mostrarEstatus(registros);

        if (registros.length === 0) {
            mostrarMensaje(
                "No se encontraron registros de estatus.",
                "mensaje-info"
            );
        } else {
            mostrarMensaje(
                `Se encontraron ${registros.length} registro(s).`,
                "mensaje-exito"
            );
        }

    } catch (error) {
        console.error("Error al consultar estatus:", error);

        tabla.innerHTML = `
            <tr>
                <td colspan="5">No fue posible cargar los registros.</td>
            </tr>
        `;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// MOSTRAR ESTATUS EN LA TABLA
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

function mostrarEstatus(estatus) {
    tabla.replaceChildren();

    if (estatus.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5">No hay registros disponibles.</td>
            </tr>
        `;
        return;
    }

    estatus.forEach(registro => {
        const fila = document.createElement("tr");

        const activo = registro.activo === true;

        fila.innerHTML = `
            <td>${escaparHTML(registro.idEstatus)}</td>
            <td>${escaparHTML(registro.estatus)}</td>
            <td>${escaparHTML(registro.descripcion || "Sin descripción")}</td>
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

        // Asociar las acciones con el registro correspondiente.
        fila.querySelector(".btn-editar").addEventListener("click", () => {
            editarEstatus(registro);
        });

        fila.querySelector(".btn-eliminar").addEventListener("click", () => {
            eliminarEstatus(registro.idEstatus);
        });

        tabla.appendChild(fila);
    });
}

// ============================================
// PREPARAR MODIFICACIÓN
// ============================================

function editarEstatus(registro) {
    campoId.value = registro.idEstatus;
    campoEstatus.value = registro.estatus || "";
    campoDescripcion.value = registro.descripcion || "";

    tituloFormulario.textContent = "Modificar estatus";

    limpiarMensaje();

    // Llevar al formulario para facilitar su edición.
    formularioEstatus.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ============================================
// LIMPIAR FORMULARIO
// ============================================

function limpiarFormulario() {
    formularioEstatus.reset();
    campoId.value = "";
    tituloFormulario.textContent = "Registrar estatus";
}

// ============================================
// REGISTRAR O MODIFICAR ESTATUS
// ============================================

async function guardarEstatus(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const id = campoId.value.trim();
    const nombre = campoEstatus.value.trim();
    const descripcion = campoDescripcion.value.trim();

    if (!nombre) {
        mostrarMensaje(
            "Debes ingresar el nombre del estatus.",
            "mensaje-error"
        );
        return;
    }

    const datos = {
        idEstatus: id ? Number(id) : null,
        estatus: nombre,
        descripcion: descripcion || null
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
            resultado?.mensaje || "Estatus guardado correctamente.",
            "mensaje-exito"
        );

        limpiarFormulario();
        await consultarEstatus();

    } catch (error) {
        console.error("Error al guardar estatus:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// DAR DE BAJA UN ESTATUS
// ============================================

async function eliminarEstatus(id) {
    const confirmar = confirm(
        `¿Estás seguro de que deseas dar de baja el estatus con ID ${id}?`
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
            resultado?.mensaje || "Estatus dado de baja correctamente.",
            "mensaje-exito"
        );

        await consultarEstatus();

    } catch (error) {
        console.error("Error al dar de baja el estatus:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// EVENTOS
// ============================================

formularioConsulta.addEventListener("submit", evento => {
    evento.preventDefault();
    consultarEstatus();
});

formularioEstatus.addEventListener("submit", guardarEstatus);

document.getElementById("btn-cancelar").addEventListener("click", () => {
    limpiarFormulario();
    limpiarMensaje();
});

document.getElementById("btn-limpiar-consulta").addEventListener("click", () => {
    formularioConsulta.reset();
    consultarEstatus();
});

// ============================================
// CONSULTA AUTOMÁTICA AL ABRIR LA PÁGINA
// ============================================

document.addEventListener("DOMContentLoaded", consultarEstatus);