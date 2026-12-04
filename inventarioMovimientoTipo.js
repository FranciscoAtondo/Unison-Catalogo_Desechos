// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/InventarioMovimientoTipo";

const formulario = document.getElementById("formulario");
const campoId = document.getElementById("idInventarioMovimientoTipo");
const campoMovimiento = document.getElementById("movimientoTipo");
const campoOperacion = document.getElementById("operacion");

const botonGuardar = document.getElementById("botonGuardar");
const botonCancelar = document.getElementById("botonCancelar");
const botonConsultar = document.getElementById("botonConsultar");

const tablaMovimientos = document.getElementById("tablaMovimientos");
const mensaje = document.getElementById("mensaje");

let movimientos = [];

// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;
    mensaje.className = `mensaje-${tipo}`;

}

// ==========================================
// SOLICITUDES A LA API
// ==========================================

async function solicitarAPI(url, opciones = {}) {

    let respuesta;

    try {

        respuesta = await fetch(url, opciones);

    } catch (error) {

        if (error instanceof TypeError) {

            if (opciones.method === "DELETE") {

                throw new Error(
                    "No fue posible realizar la baja. El servidor no permite esta operación desde el catálogo. Verifica los permisos o la configuración CORS de la API."
                );

            }

            throw new Error(
                "No fue posible conectar con la API. Verifica tu conexión, los permisos CORS y que el servidor esté disponible."
            );

        }

        throw error;

    }

    const texto = await respuesta.text();

    let datos = null;

    if (texto) {

        try {
            datos = JSON.parse(texto);
        } catch {
            datos = texto;
        }

    }

    if (!respuesta.ok) {

        const detalle =
            typeof datos === "object" && datos !== null
                ? datos.mensaje || datos.message
                : datos;

        throw new Error(
            detalle || `Error HTTP ${respuesta.status}: ${respuesta.statusText}`
        );

    }

    return datos;

}

// ==========================================
// GET: CONSULTAR TIPOS DE MOVIMIENTO
// ==========================================

async function consultarMovimientos() {

    try {

        mostrarMensaje("Consultando tipos de movimiento...", "info");

        const datos = await solicitarAPI(API_URL);

        movimientos = Array.isArray(datos) ? datos : [datos];

        mostrarMovimientos();

        mostrarMensaje(
            `Consulta completada. Se encontraron ${movimientos.length} registros.`,
            "exito"
        );

    } catch (error) {

        console.error("Error al consultar movimientos:", error);

        mostrarMensaje(error.message, "error");

        tablaMovimientos.innerHTML = `
            <tr>
                <td colspan="5">No fue posible consultar los registros.</td>
            </tr>
        `;

    }

}


// ==========================================
// MOSTRAR REGISTROS EN LA TABLA
// ==========================================

function mostrarMovimientos() {

    tablaMovimientos.innerHTML = "";

    if (movimientos.length === 0) {

        tablaMovimientos.innerHTML = `
            <tr>
                <td colspan="5">No hay tipos de movimiento registrados.</td>
            </tr>
        `;

        return;

    }

    movimientos.forEach(movimiento => {

        const fila = document.createElement("tr");

        const estado = movimiento.activo
            ? "Activo"
            : "Inactivo";

        fila.innerHTML = `
            <td>${movimiento.idInventarioMovimientoTipo}</td>

            <td>${escaparHTML(movimiento.movimientoTipo)}</td>

            <td>${escaparHTML(movimiento.operacion)}</td>

            <td>${estado}</td>

            <td>
                <button
                    type="button"
                    onclick="editarMovimiento(${movimiento.idInventarioMovimientoTipo})"
                >
                    Modificar
                </button>

                <button
                    type="button"
                    onclick="eliminarMovimiento(${movimiento.idInventarioMovimientoTipo})"
                    ${!movimiento.activo ? "disabled" : ""}
                >
                    Dar de baja
                </button>
            </td>
        `;

        tablaMovimientos.appendChild(fila);

    });

}


// ==========================================
// ESCAPAR TEXTO HTML
// ==========================================

function escaparHTML(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caracter => {

        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entidades[caracter];

    });

}


// ==========================================
// CARGAR REGISTRO PARA MODIFICAR
// ==========================================

function editarMovimiento(id) {

    const movimiento = movimientos.find(
        elemento =>
            Number(elemento.idInventarioMovimientoTipo) === Number(id)
    );

    if (!movimiento) {

        mostrarMensaje("No se encontró el registro seleccionado.", "error");

        return;

    }

    campoId.value = movimiento.idInventarioMovimientoTipo;

    campoMovimiento.value = movimiento.movimientoTipo;

    campoOperacion.value = movimiento.operacion;

    botonGuardar.textContent = "Guardar Cambios";

    mostrarMensaje(
        `Modificando el tipo de movimiento con ID ${id}.`,
        "info"
    );

    formulario.scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// POST: REGISTRAR O MODIFICAR
// ==========================================

async function guardarMovimiento(evento) {

    evento.preventDefault();

    try {

        mostrarMensaje("Guardando tipo de movimiento...", "info");

        const idTexto = campoId.value.trim();

        const nombre = campoMovimiento.value.trim();

        const operacion = campoOperacion.value;

        const id = idTexto === ""
            ? null
            : Number(idTexto);

        if (!nombre) {

            throw new Error("Debes ingresar el nombre del movimiento.");

        }

        if (!["+", "-", "A", "T"].includes(operacion)) {

            throw new Error("Selecciona una operación válida.");

        }

        if (id !== null && (!Number.isInteger(id) || id <= 0)) {

            throw new Error("El ID debe ser un entero positivo.");

        }

        const datos = {
            idInventarioMovimientoTipo: id,
            movimientoTipo: nombre,
            operacion: operacion
        };

        const resultado = await solicitarAPI(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(datos)

        });

        limpiarFormulario();

        await consultarMovimientos();

        mostrarMensaje(
            resultado?.mensaje || "Tipo de movimiento guardado correctamente.",
            "exito"
        );

    } catch (error) {

        console.error("Error al guardar movimiento:", error);

        mostrarMensaje(error.message, "error");

    }

}


// ==========================================
// DELETE: BAJA LÓGICA
// ==========================================

async function eliminarMovimiento(id) {

    const confirmar = confirm(
        `¿Deseas dar de baja el tipo de movimiento con ID ${id}?`
    );

    if (!confirmar) {
        return;
    }

    try {

        mostrarMensaje("Procesando baja...", "info");

        const resultado = await solicitarAPI(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        limpiarFormulario();

        await consultarMovimientos();

        mostrarMensaje(
            resultado?.mensaje || "Tipo de movimiento dado de baja correctamente.",
            "exito"
        );

    } catch (error) {

        console.error("Error al dar de baja:", error);

        mostrarMensaje(error.message, "error");

    }

}


// ==========================================
// LIMPIAR FORMULARIO
// ==========================================

function limpiarFormulario() {

    formulario.reset();

    campoId.value = "";

    botonGuardar.textContent = "Guardar Tipo de Movimiento";

    mensaje.textContent = "";

    mensaje.className = "";

}


// ==========================================
// EVENTOS
// ==========================================

formulario.addEventListener("submit", guardarMovimiento);

botonCancelar.addEventListener("click", limpiarFormulario);

botonConsultar.addEventListener("click", consultarMovimientos);


// ==========================================
// CONSULTA AUTOMÁTICA
// ==========================================

consultarMovimientos();