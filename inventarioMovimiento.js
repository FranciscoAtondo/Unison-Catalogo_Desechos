// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api";

// ID temporal del usuario que realiza el movimiento.
// Sustituir cuando se implemente la identificación del usuario conectado.
const ID_USUARIO = 1;

// Endpoints
const API_MOVIMIENTOS = `${API_URL}/InventarioMovimiento`;
const API_INVENTARIO = `${API_URL}/Inventario`;
const API_TIPOS = `${API_URL}/InventarioMovimientoTipo?soloActivos=true`;
const API_MOTIVOS = `${API_URL}/InventarioMovimientoMotivo?soloActivos=true`;

// Catálogos
let catalogoInventario = [];
let catalogoTipos = [];
let catalogoMotivos = [];

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tablaMovimientos = document.getElementById("tablaMovimientos");
const formularioMovimiento = document.getElementById("formularioMovimiento");
const formularioFiltros = document.getElementById("formularioFiltros");


// --------------------------------------------------
// MENSAJES
// --------------------------------------------------

function mostrarMensaje(texto, tipo = "info") {
    mensaje.textContent = texto;
    mensaje.className = `mensaje-${tipo}`;
}

function limpiarMensaje() {
    mensaje.textContent = "";
    mensaje.className = "";
}


// --------------------------------------------------
// SOLICITUDES A LA API
// --------------------------------------------------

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

        const erroresHTTP = {
            400: "La solicitud contiene datos incorrectos o incompletos.",
            401: "No tienes autorización para realizar esta operación.",
            403: "El servidor rechazó la operación por falta de permisos.",
            404: "No se encontró el recurso solicitado.",
            405: "La API no permite realizar esta operación con el método solicitado.",
            409: "Existe un conflicto con los datos enviados.",
            415: "El formato de los datos enviados no es compatible.",
            500: "Ocurrió un error interno en el servidor.",
            502: "El servidor de la API no está disponible temporalmente.",
            503: "El servicio de la API no está disponible."
        };

        throw new Error(
            detalle ||
            erroresHTTP[respuesta.status] ||
            `Error HTTP ${respuesta.status}: ${respuesta.statusText}`
        );
    }

    return datos;
}


// --------------------------------------------------
// FUNCIONES AUXILIARES
// --------------------------------------------------

function normalizarLista(datos) {
    if (Array.isArray(datos)) return datos;
    if (datos && Array.isArray(datos.datos)) return datos.datos;
    if (datos && Array.isArray(datos.resultado)) return datos.resultado;
    return datos ? [datos] : [];
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return caracteres[caracter];
    });
}

function obtenerFecha(valor) {
    if (!valor) return "";

    return new Date(valor).toLocaleString("es-MX", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

function obtenerValor(id) {
    return document.getElementById(id).value.trim();
}


// --------------------------------------------------
// CARGAR CATÁLOGOS
// --------------------------------------------------

async function cargarCatalogos() {
    try {
        const [
            inventario,
            tipos,
            motivos
        ] = await Promise.all([
            solicitarAPI(API_INVENTARIO),
            solicitarAPI(API_TIPOS),
            solicitarAPI(API_MOTIVOS)
        ]);

        catalogoInventario = normalizarLista(inventario);
        catalogoTipos = normalizarLista(tipos);
        catalogoMotivos = normalizarLista(motivos);

        llenarInventarios();
        llenarTipos();
        llenarMotivos();

    } catch (error) {
        mostrarMensaje(
            `Error al cargar los catálogos: ${error.message}`,
            "error"
        );

        throw error;
    }
}

function llenarInventarios() {
    const selectRegistro = document.getElementById("idInventario");
    const selectFiltro = document.getElementById("filtroInventario");

    selectRegistro.innerHTML =
        '<option value="">Selecciona un inventario</option>';

    selectFiltro.innerHTML =
        '<option value="">Todos los inventarios</option>';

    catalogoInventario.forEach(inventario => {
        const descripcion =
            `#${inventario.idInventario} - ${inventario.sustancia || "Sin sustancia"}`
            + ` | ${inventario.presentacion || "Sin presentación"}`
            + ` | Existencias: ${inventario.unidades ?? 0}`;

        const opcionRegistro = document.createElement("option");
        opcionRegistro.value = inventario.idInventario;
        opcionRegistro.textContent = descripcion;
        selectRegistro.appendChild(opcionRegistro);

        const opcionFiltro = document.createElement("option");
        opcionFiltro.value = inventario.idInventario;
        opcionFiltro.textContent = descripcion;
        selectFiltro.appendChild(opcionFiltro);
    });
}

function llenarTipos() {
    const selectRegistro = document.getElementById("idTipoMovimiento");
    const selectFiltro = document.getElementById("filtroTipo");

    selectRegistro.innerHTML =
        '<option value="">Selecciona un tipo</option>';

    selectFiltro.innerHTML =
        '<option value="">Todos los tipos</option>';

    catalogoTipos.forEach(tipo => {
        if (tipo.activo === false) return;

        const opcionRegistro = document.createElement("option");
        opcionRegistro.value = tipo.idInventarioMovimientoTipo;
        opcionRegistro.textContent =
            `${tipo.movimientoTipo} (${tipo.operacion})`;

        selectRegistro.appendChild(opcionRegistro);

        const opcionFiltro = document.createElement("option");
        opcionFiltro.value = tipo.idInventarioMovimientoTipo;
        opcionFiltro.textContent =
            `${tipo.movimientoTipo} (${tipo.operacion})`;

        selectFiltro.appendChild(opcionFiltro);
    });
}

function llenarMotivos() {
    const selectRegistro = document.getElementById("idMotivoMovimiento");
    const selectFiltro = document.getElementById("filtroMotivo");

    selectRegistro.innerHTML =
        '<option value="">Selecciona un motivo</option>';

    selectFiltro.innerHTML =
        '<option value="">Todos los motivos</option>';

    catalogoMotivos.forEach(motivo => {
        if (motivo.activo === false) return;

        const opcionRegistro = document.createElement("option");
        opcionRegistro.value = motivo.idInventarioMovimientoMotivo;
        opcionRegistro.textContent = motivo.motivoMovimiento;

        selectRegistro.appendChild(opcionRegistro);

        const opcionFiltro = document.createElement("option");
        opcionFiltro.value = motivo.idInventarioMovimientoMotivo;
        opcionFiltro.textContent = motivo.motivoMovimiento;

        selectFiltro.appendChild(opcionFiltro);
    });
}


// --------------------------------------------------
// CONSULTAR MOVIMIENTOS
// --------------------------------------------------

async function cargarMovimientos(filtros = {}) {
    limpiarMensaje();

    tablaMovimientos.innerHTML = `
        <tr>
            <td colspan="9">Cargando movimientos...</td>
        </tr>
    `;

    try {
        const parametros = new URLSearchParams();

        Object.entries(filtros).forEach(([clave, valor]) => {
            if (valor !== "" && valor != null) {
                parametros.append(clave, valor);
            }
        });

        const url = parametros.toString()
            ? `${API_MOVIMIENTOS}?${parametros.toString()}`
            : API_MOVIMIENTOS;

        const respuesta = await solicitarAPI(url);
        const movimientos = normalizarLista(respuesta);

        mostrarMovimientos(movimientos);

        mostrarMensaje(
            `Consulta completada. Se encontraron ${movimientos.length} movimientos.`,
            "exito"
        );

    } catch (error) {
        tablaMovimientos.innerHTML = `
            <tr>
                <td colspan="9">No fue posible cargar los movimientos.</td>
            </tr>
        `;

        mostrarMensaje(
            `Error al consultar los movimientos: ${error.message}`,
            "error"
        );
    }
}


// --------------------------------------------------
// MOSTRAR HISTORIAL
// --------------------------------------------------

function mostrarMovimientos(movimientos) {
    tablaMovimientos.innerHTML = "";

    if (!movimientos.length) {
        tablaMovimientos.innerHTML = `
            <tr>
                <td colspan="9">No se encontraron movimientos.</td>
            </tr>
        `;
        return;
    }

    movimientos.forEach(movimiento => {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(movimiento.idInventarioMovimiento)}</td>
            <td>${escaparHTML(movimiento.idInventario)}</td>
            <td>${escaparHTML(movimiento.movimientoTipo)}</td>
            <td>${escaparHTML(movimiento.operacion)}</td>
            <td>${escaparHTML(movimiento.cantidad)}</td>
            <td>${escaparHTML(movimiento.cantidadAnterior)}</td>
            <td>${escaparHTML(movimiento.cantidadPosterior)}</td>
            <td>${escaparHTML(obtenerFecha(movimiento.fechaMovimiento))}</td>
            <td>${escaparHTML(movimiento.motivoMovimiento)}</td>
        `;

        tablaMovimientos.appendChild(fila);
    });
}


// --------------------------------------------------
// REGISTRAR MOVIMIENTO
// --------------------------------------------------

async function registrarMovimiento(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const idInventario = Number(obtenerValor("idInventario"));
    const idTipoMovimiento = Number(obtenerValor("idTipoMovimiento"));
    const cantidad = Number(obtenerValor("cantidad"));
    const idMotivoMovimiento = Number(obtenerValor("idMotivoMovimiento"));

    const tipoSeleccionado = catalogoTipos.find(
        tipo =>
            Number(tipo.idInventarioMovimientoTipo) === idTipoMovimiento
    );

    if (!tipoSeleccionado) {
        mostrarMensaje(
            "Selecciona un tipo de movimiento válido.",
            "error"
        );
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        mostrarMensaje(
            "La cantidad debe ser un número entero mayor que cero.",
            "error"
        );
        return;
    }

    if (!idInventario || !idMotivoMovimiento) {
        mostrarMensaje(
            "Completa todos los campos obligatorios.",
            "error"
        );
        return;
    }

    const inventarioSeleccionado = catalogoInventario.find(
        inventario =>
            Number(inventario.idInventario) === idInventario
    );

    if (!inventarioSeleccionado) {
        mostrarMensaje(
            "No se encontró el inventario seleccionado.",
            "error"
        );
        return;
    }

    const operacion = tipoSeleccionado.operacion;

    // Para una salida, comprobamos localmente la existencia disponible.
    // La API también realiza su propia validación.
    if (
        operacion === "-" &&
        cantidad > Number(inventarioSeleccionado.unidades)
    ) {
        mostrarMensaje(
            `No hay suficientes unidades. Existencia actual: ${inventarioSeleccionado.unidades}.`,
            "error"
        );
        return;
    }

    const fechaCapturada = obtenerValor("fechaMovimiento");

    const datos = {
        idInventario,
        idTipoMovimiento,
        cantidad,
        fechaMovimiento: fechaCapturada
            ? new Date(fechaCapturada).toISOString()
            : null,
        idUsuarioMovimiento: ID_USUARIO,
        idMotivoMovimiento,
        idUsuario: ID_USUARIO
    };

    const boton = document.getElementById("btnRegistrar");
    boton.disabled = true;

    try {
        const respuesta = await solicitarAPI(API_MOVIMIENTOS, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        const mensajeRespuesta =
            respuesta?.mensaje || "Movimiento registrado correctamente.";

        const existenciaPosterior =
            respuesta?.unidades != null
                ? ` Existencia resultante: ${respuesta.unidades}.`
                : "";

        mostrarMensaje(
            mensajeRespuesta + existenciaPosterior,
            "exito"
        );

        formularioMovimiento.reset();

        // Actualizamos los inventarios para reflejar las existencias nuevas.
        await actualizarCatalogoInventario();

        // Actualizamos el historial.
        await cargarMovimientos();

    } catch (error) {
        mostrarMensaje(
            `No fue posible registrar el movimiento: ${error.message}`,
            "error"
        );
    } finally {
        boton.disabled = false;
    }
}


// --------------------------------------------------
// ACTUALIZAR INVENTARIOS
// --------------------------------------------------

async function actualizarCatalogoInventario() {
    const respuesta = await solicitarAPI(API_INVENTARIO);

    catalogoInventario = normalizarLista(respuesta);

    llenarInventarios();
}


// --------------------------------------------------
// FILTROS
// --------------------------------------------------

function obtenerFiltros() {
    return {
        idInventario: obtenerValor("filtroInventario"),
        idTipoMovimiento: obtenerValor("filtroTipo"),
        idMotivoMovimiento: obtenerValor("filtroMotivo"),
        fechaInicio: obtenerValor("fechaInicio"),
        fechaFin: obtenerValor("fechaFin")
    };
}

formularioFiltros.addEventListener("submit", evento => {
    evento.preventDefault();

    const fechaInicio = obtenerValor("fechaInicio");
    const fechaFin = obtenerValor("fechaFin");

    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
        mostrarMensaje(
            "La fecha inicial no puede ser posterior a la fecha final.",
            "error"
        );
        return;
    }

    cargarMovimientos(obtenerFiltros());
});

document.getElementById("btnLimpiarFiltros").addEventListener("click", () => {
    formularioFiltros.reset();
    cargarMovimientos();
});


// --------------------------------------------------
// CAMBIO DE TIPO DE MOVIMIENTO
// --------------------------------------------------

document.getElementById("idTipoMovimiento").addEventListener("change", () => {
    const idTipo = Number(obtenerValor("idTipoMovimiento"));

    const tipo = catalogoTipos.find(
        elemento =>
            Number(elemento.idInventarioMovimientoTipo) === idTipo
    );

    const ayuda = document.getElementById("ayudaCantidad");

    if (!tipo) {
        ayuda.textContent =
            "Indica la cantidad que se registrará en el movimiento.";
        return;
    }

    switch (tipo.operacion) {
        case "+":
            ayuda.textContent =
                "Entrada: esta cantidad se sumará a las existencias actuales.";
            break;

        case "-":
            ayuda.textContent =
                "Salida: esta cantidad se restará de las existencias actuales.";
            break;

        case "A":
            ayuda.textContent =
                "Ajuste: indica la existencia física total que debe quedar en el inventario.";
            break;

        case "T":
            ayuda.textContent =
                "Traslado: en la versión 1 debes registrar una salida del origen y una entrada al destino.";
            break;

        default:
            ayuda.textContent =
                "Indica la cantidad correspondiente al tipo de movimiento.";
    }
});


// --------------------------------------------------
// EVENTOS
// --------------------------------------------------

formularioMovimiento.addEventListener("submit", registrarMovimiento);


// --------------------------------------------------
// INICIALIZACIÓN
// --------------------------------------------------

async function iniciarModulo() {
    try {
        await cargarCatalogos();
        await cargarMovimientos();
    } catch (error) {
        console.error(
            "Error al iniciar el módulo de movimientos:",
            error
        );
    }
}

iniciarModulo();