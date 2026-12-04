// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL =
    "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/InventarioMovimientoMotivo";

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tabla = document.getElementById("tabla-motivos");

const formularioConsulta = document.getElementById("form-consulta");
const buscarId = document.getElementById("buscar-id");
const soloActivos = document.getElementById("solo-activos");

const formularioMotivo = document.getElementById("form-motivo");
const campoId = document.getElementById("idInventarioMovimientoMotivo");
const campoMotivo = document.getElementById("motivoMovimiento");

const tituloFormulario = document.getElementById("titulo-formulario");

// ============================================
// MOSTRAR MENSAJES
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
// CONSULTAR MOTIVOS
// ============================================

async function consultarMotivos() {
    limpiarMensaje();

    try {
        const parametros = new URLSearchParams();

        const id = buscarId.value.trim();

        if (id) {
            parametros.append("idInventarioMovimientoMotivo", id);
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

        mostrarMotivos(registros);

        if (registros.length === 0) {
            mostrarMensaje(
                "No se encontraron motivos de movimiento.",
                "mensaje-info"
            );
        } else {
            mostrarMensaje(
                `Se encontraron ${registros.length} registro(s).`,
                "mensaje-exito"
            );
        }

    } catch (error) {
        console.error("Error al consultar motivos:", error);

        tabla.innerHTML = `
            <tr>
                <td colspan="4">No fue posible cargar los registros.</td>
            </tr>
        `;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// MOSTRAR MOTIVOS EN LA TABLA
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

function mostrarMotivos(motivos) {
    tabla.replaceChildren();

    if (motivos.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="4">No hay registros disponibles.</td>
            </tr>
        `;
        return;
    }

    motivos.forEach(motivo => {
        const fila = document.createElement("tr");
        const activo = motivo.activo === true;

        fila.innerHTML = `
            <td>${escaparHTML(motivo.idInventarioMovimientoMotivo)}</td>
            <td>${escaparHTML(motivo.motivoMovimiento)}</td>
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
            editarMotivo(motivo);
        });

        fila.querySelector(".btn-eliminar").addEventListener("click", () => {
            eliminarMotivo(motivo.idInventarioMovimientoMotivo);
        });

        tabla.appendChild(fila);
    });
}

// ============================================
// PREPARAR MODIFICACIÓN
// ============================================

function editarMotivo(motivo) {
    campoId.value = motivo.idInventarioMovimientoMotivo;
    campoMotivo.value = motivo.motivoMovimiento || "";

    tituloFormulario.textContent = "Modificar motivo";

    limpiarMensaje();

    formularioMotivo.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ============================================
// LIMPIAR FORMULARIO
// ============================================

function limpiarFormulario() {
    formularioMotivo.reset();

    campoId.value = "";

    tituloFormulario.textContent = "Registrar motivo";
}

// ============================================
// REGISTRAR O MODIFICAR MOTIVO
// ============================================

async function guardarMotivo(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const id = campoId.value.trim();
    const nombre = campoMotivo.value.trim();

    if (!nombre) {
        mostrarMensaje(
            "Debes ingresar el nombre del motivo.",
            "mensaje-error"
        );
        return;
    }

    const datos = {
        idInventarioMovimientoMotivo: id ? Number(id) : null,
        motivoMovimiento: nombre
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
            resultado?.mensaje || "Motivo guardado correctamente.",
            "mensaje-exito"
        );

        limpiarFormulario();
        await consultarMotivos();

    } catch (error) {
        console.error("Error al guardar motivo:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// DAR DE BAJA UN MOTIVO
// ============================================

async function eliminarMotivo(id) {
    const confirmar = confirm(
        `¿Estás seguro de que deseas dar de baja el motivo con ID ${id}?`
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
            resultado?.mensaje || "Motivo dado de baja correctamente.",
            "mensaje-exito"
        );

        await consultarMotivos();

    } catch (error) {
        console.error("Error al dar de baja el motivo:", error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// ============================================
// EVENTOS
// ============================================

formularioConsulta.addEventListener("submit", evento => {
    evento.preventDefault();
    consultarMotivos();
});

formularioMotivo.addEventListener("submit", guardarMotivo);

document.getElementById("btn-cancelar").addEventListener("click", () => {
    limpiarFormulario();
    limpiarMensaje();
});

document.getElementById("btn-limpiar-consulta").addEventListener("click", () => {
    formularioConsulta.reset();
    consultarMotivos();
});

// ============================================
// CONSULTA AUTOMÁTICA AL ABRIR LA PÁGINA
// ============================================

consultarMotivos();