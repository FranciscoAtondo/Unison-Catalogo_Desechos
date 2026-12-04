// ============================================
// CONFIGURACIÓN
// ============================================

const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api";

// ID temporal del usuario que realiza el registro.
// Se cambiara cuando el proyecto tenga disponible la identificación del usuario conectado.
const ID_USUARIO = 1;

// Endpoints
const API_INVENTARIO = `${API_URL}/Inventario`;
const API_SUSTANCIAS = `${API_URL}/Sustancia?soloActivas=true`;
const API_MARCAS = `${API_URL}/Marca?soloActivos=true`;
const API_PRESENTACIONES = `${API_URL}/Presentacion?soloActivos=true`;
const API_ESTANTES = `${API_URL}/Estante?soloActivos=true`;
const API_ESTATUS = `${API_URL}/InventarioEstatus?soloActivos=true`;

// Catálogos cargados desde la API
let catalogoSustancias = [];
let catalogoMarcas = [];
let catalogoPresentaciones = [];
let catalogoEstantes = [];
let catalogoEstatus = [];

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tablaInventario = document.getElementById("tablaInventario");
const formularioInventario = document.getElementById("formularioInventario");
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
            detalle || erroresHTTP[respuesta.status] ||
            `Error HTTP ${respuesta.status}: ${respuesta.statusText}`
        );
    }

    return datos;
}


// --------------------------------------------------
// FUNCIONES AUXILIARES
// --------------------------------------------------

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

    return String(valor).substring(0, 10);
}

function obtenerValor(id) {
    return document.getElementById(id).value.trim();
}

function obtenerNombreCatalogo(catalogo, id, campoId, campoNombre) {
    const registro = catalogo.find(
        elemento => Number(elemento[campoId]) === Number(id)
    );

    return registro ? registro[campoNombre] : "Sin información";
}

function normalizarLista(datos) {
    if (Array.isArray(datos)) return datos;
    if (datos && Array.isArray(datos.datos)) return datos.datos;
    if (datos && Array.isArray(datos.resultado)) return datos.resultado;
    return datos ? [datos] : [];
}


// --------------------------------------------------
// CARGA DE CATÁLOGOS
// --------------------------------------------------

async function cargarCatalogos() {
    try {
        const [
            sustancias,
            marcas,
            presentaciones,
            estantes,
            estatus
        ] = await Promise.all([
            solicitarAPI(API_SUSTANCIAS),
            solicitarAPI(API_MARCAS),
            solicitarAPI(API_PRESENTACIONES),
            solicitarAPI(API_ESTANTES),
            solicitarAPI(API_ESTATUS)
        ]);

        catalogoSustancias = normalizarLista(sustancias);
        catalogoMarcas = normalizarLista(marcas);
        catalogoPresentaciones = normalizarLista(presentaciones);
        catalogoEstantes = normalizarLista(estantes);
        catalogoEstatus = normalizarLista(estatus);

        llenarSelect(
            "idSustancia",
            catalogoSustancias,
            "idSustancia",
            "nombre",
            "Selecciona una sustancia"
        );

        llenarSelect(
            "idMarca",
            catalogoMarcas,
            "idMarca",
            "marcaNombre",
            "Selecciona una marca"
        );

        llenarSelect(
            "idPresentacion",
            catalogoPresentaciones,
            "idPresentacion",
            "nombre",
            "Selecciona una presentación"
        );

        llenarSelect(
            "idEstante",
            catalogoEstantes,
            "idEstante",
            "claveEstante",
            "Selecciona un estante",
            elemento => {
                const descripcion = elemento.descEstante
                    ? ` - ${elemento.descEstante}`
                    : "";

                return `${elemento.claveEstante || "Estante"}${descripcion}`;
            }
        );

        llenarSelect(
            "idEstatus",
            catalogoEstatus,
            "idEstatus",
            "estatus",
            "Selecciona un estatus"
        );

        // Los mismos catálogos alimentan los filtros.
        llenarSelect(
            "filtroSustancia",
            catalogoSustancias,
            "idSustancia",
            "nombre",
            "Todas las sustancias"
        );

        llenarSelect(
            "filtroEstante",
            catalogoEstantes,
            "idEstante",
            "claveEstante",
            "Todos los estantes"
        );

        llenarSelect(
            "filtroEstatus",
            catalogoEstatus,
            "idEstatus",
            "estatus",
            "Todos los estatus"
        );

        // Ubicaciones y niveles se obtienen de los datos de los estantes.
        llenarFiltrosUbicacionNivel();

    } catch (error) {
        mostrarMensaje(
            `Error al cargar los catálogos: ${error.message}`,
            "error"
        );

        throw error;
    }
}

function llenarSelect(
    idSelect,
    catalogo,
    campoId,
    campoNombre,
    textoInicial,
    crearTexto = null
) {
    const select = document.getElementById(idSelect);

    select.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = textoInicial;
    select.appendChild(opcionInicial);

    catalogo.forEach(elemento => {
        if (elemento.activo === false) return;

        const opcion = document.createElement("option");
        opcion.value = elemento[campoId];

        opcion.textContent = crearTexto
            ? crearTexto(elemento)
            : elemento[campoNombre];

        select.appendChild(opcion);
    });
}

function llenarFiltrosUbicacionNivel() {
    const ubicaciones = new Map();
    const niveles = new Map();

    catalogoEstantes.forEach(estante => {
        if (estante.idUbicacion != null) {
            ubicaciones.set(
                estante.idUbicacion,
                estante.claveUbicacion
                    ? `${estante.claveUbicacion} - ${estante.ubicacion || ""}`
                    : estante.ubicacion || `Ubicación ${estante.idUbicacion}`
            );
        }

        if (estante.idNivel != null) {
            niveles.set(
                estante.idNivel,
                estante.numeroNivel != null
                    ? `Nivel ${estante.numeroNivel} - ${estante.descNivel || ""}`
                    : estante.descNivel || `Nivel ${estante.idNivel}`
            );
        }
    });

    llenarSelectDesdeMapa(
        "filtroUbicacion",
        ubicaciones,
        "Todas las ubicaciones"
    );

    llenarSelectDesdeMapa(
        "filtroNivel",
        niveles,
        "Todos los niveles"
    );
}

function llenarSelectDesdeMapa(idSelect, mapa, textoInicial) {
    const select = document.getElementById(idSelect);

    select.innerHTML = "";

    const inicial = document.createElement("option");
    inicial.value = "";
    inicial.textContent = textoInicial;
    select.appendChild(inicial);

    mapa.forEach((nombre, id) => {
        const opcion = document.createElement("option");
        opcion.value = id;
        opcion.textContent = nombre;
        select.appendChild(opcion);
    });
}


// --------------------------------------------------
// CONSULTAR INVENTARIO
// --------------------------------------------------

async function cargarInventario(filtros = {}) {
    limpiarMensaje();

    tablaInventario.innerHTML = `
        <tr>
            <td colspan="12">Cargando registros...</td>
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
            ? `${API_INVENTARIO}?${parametros.toString()}`
            : API_INVENTARIO;

        const respuesta = await solicitarAPI(url);
        const inventarios = normalizarLista(respuesta);

        mostrarInventario(inventarios);

        mostrarMensaje(
            `Consulta completada. Se encontraron ${inventarios.length} registros.`,
            "exito"
        );

    } catch (error) {
        tablaInventario.innerHTML = `
            <tr>
                <td colspan="12">No fue posible cargar los registros.</td>
            </tr>
        `;

        mostrarMensaje(
            `Error al consultar el inventario: ${error.message}`,
            "error"
        );
    }
}


// --------------------------------------------------
// MOSTRAR TABLA
// --------------------------------------------------

function mostrarInventario(inventarios) {
    tablaInventario.innerHTML = "";

    if (!inventarios.length) {
        tablaInventario.innerHTML = `
            <tr>
                <td colspan="12">No se encontraron registros.</td>
            </tr>
        `;
        return;
    }

    inventarios.forEach(inventario => {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(inventario.idInventario)}</td>
            <td>${escaparHTML(inventario.sustancia)}</td>
            <td>${escaparHTML(inventario.marca)}</td>
            <td>${escaparHTML(inventario.presentacion)}</td>
            <td>${escaparHTML(inventario.unidades)}</td>
            <td>${escaparHTML(inventario.ubicacion)}</td>
            <td>${escaparHTML(inventario.numeroNivel)}</td>
            <td>${escaparHTML(inventario.claveEstante)}</td>
            <td>${escaparHTML(inventario.lote)}</td>
            <td>${escaparHTML(obtenerFecha(inventario.fechaCaducidad))}</td>
            <td>${escaparHTML(inventario.estatus)}</td>
            <td>
                <button
                    type="button"
                    class="btn-editar"
                    data-id="${escaparHTML(inventario.idInventario)}"
                >
                    Editar
                </button>
            </td>
        `;

        tablaInventario.appendChild(fila);
    });
}


// --------------------------------------------------
// CONSULTAR POR ID Y EDITAR
// --------------------------------------------------

async function editarInventario(id) {
    limpiarMensaje();

    try {
        const inventario = await solicitarAPI(
            `${API_INVENTARIO}/${encodeURIComponent(id)}`
        );

        document.getElementById("idInventario").value =
            inventario.idInventario;

        document.getElementById("idSustancia").value =
            inventario.idSustancia ?? "";

        document.getElementById("idMarca").value =
            inventario.idMarca ?? "";

        document.getElementById("idPresentacion").value =
            inventario.idPresentacion ?? "";

        document.getElementById("idEstante").value =
            inventario.idEstante ?? "";

        document.getElementById("lote").value =
            inventario.lote ?? "";

        document.getElementById("numeroSerie").value =
            inventario.numeroSerie ?? "";

        const campoUnidades = document.getElementById("unidades");
        campoUnidades.value = inventario.unidades ?? 0;

        // Las existencias no se modifican desde este formulario.
        campoUnidades.disabled = true;

        document.getElementById("ayudaUnidades").textContent =
            "Las existencias no pueden modificarse aquí. Utiliza InventarioMovimiento.";

        document.getElementById("fechaAdquisicion").value =
            obtenerFecha(inventario.fechaAdquisicion);

        document.getElementById("fechaCaducidad").value =
            obtenerFecha(inventario.fechaCaducidad);

        document.getElementById("fechaApertura").value =
            obtenerFecha(inventario.fechaApertura);

        document.getElementById("idEstatus").value =
            inventario.idEstatus ?? "";

        document.getElementById("observaciones").value =
            inventario.observaciones ?? "";

        document.getElementById("tituloFormulario").textContent =
            `Modificar inventario #${inventario.idInventario}`;

        document.getElementById("btnGuardar").textContent =
            "Guardar cambios";

        document.getElementById("btnCancelar").hidden = false;

        mostrarMensaje(
            `Editando el inventario #${inventario.idInventario}. Las unidades están bloqueadas.`,
            "info"
        );

        formularioInventario.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        mostrarMensaje(
            `No fue posible consultar el inventario: ${error.message}`,
            "error"
        );
    }
}


// --------------------------------------------------
// REGISTRAR Y MODIFICAR
// --------------------------------------------------

async function guardarInventario(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const idInventario = obtenerValor("idInventario");
    const esEdicion = idInventario !== "";

    const datos = {
        idInventario: esEdicion ? Number(idInventario) : null,
        idSustancia: Number(obtenerValor("idSustancia")),
        idMarca: Number(obtenerValor("idMarca")),
        idPresentacion: Number(obtenerValor("idPresentacion")),
        idEstante: Number(obtenerValor("idEstante")),
        lote: obtenerValor("lote") || null,
        numeroSerie: obtenerValor("numeroSerie") || null,
        fechaAdquisicion: obtenerValor("fechaAdquisicion") || null,
        fechaCaducidad: obtenerValor("fechaCaducidad") || null,
        fechaApertura: obtenerValor("fechaApertura") || null,
        idEstatus: Number(obtenerValor("idEstatus")),
        observaciones: obtenerValor("observaciones") || null,
        idUsuario: ID_USUARIO
    };

    // Solo se envían las unidades al crear un inventario.
    // En una modificación se omite este campo por completo.
    if (!esEdicion) {
        datos.unidades = Number(obtenerValor("unidades"));
    }

    if (
        !datos.idSustancia ||
        !datos.idMarca ||
        !datos.idPresentacion ||
        !datos.idEstante ||
        !datos.idEstatus
    ) {
        mostrarMensaje(
            "Completa todos los campos obligatorios.",
            "error"
        );
        return;
    }

    if (
        !esEdicion &&
        (!Number.isInteger(datos.unidades) || datos.unidades < 0)
    ) {
        mostrarMensaje(
            "Las unidades deben ser un número entero igual o mayor que cero.",
            "error"
        );
        return;
    }

    try {
        const respuesta = await solicitarAPI(API_INVENTARIO, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta?.mensaje ||
            (esEdicion
                ? "Inventario modificado correctamente."
                : "Inventario registrado correctamente."),
            "exito"
        );

        limpiarFormulario();
        await cargarInventario();

    } catch (error) {
        mostrarMensaje(
            `No fue posible guardar el inventario: ${error.message}`,
            "error"
        );
    }
}


// --------------------------------------------------
// LIMPIAR FORMULARIO
// --------------------------------------------------

function limpiarFormulario() {
    formularioInventario.reset();

    document.getElementById("idInventario").value = "";

    const campoUnidades = document.getElementById("unidades");
    campoUnidades.disabled = false;

    document.getElementById("ayudaUnidades").textContent =
        "Cantidad inicial del inventario.";

    document.getElementById("tituloFormulario").textContent =
        "Registrar inventario";

    document.getElementById("btnGuardar").textContent =
        "Registrar inventario";

    document.getElementById("btnCancelar").hidden = true;
}


// --------------------------------------------------
// FILTROS
// --------------------------------------------------

function obtenerFiltros() {
    return {
        idInventario: obtenerValor("filtroId"),
        idSustancia: obtenerValor("filtroSustancia"),
        idUbicacion: obtenerValor("filtroUbicacion"),
        idNivel: obtenerValor("filtroNivel"),
        idEstante: obtenerValor("filtroEstante"),
        idEstatus: obtenerValor("filtroEstatus")
    };
}

formularioFiltros.addEventListener("submit", evento => {
    evento.preventDefault();
    cargarInventario(obtenerFiltros());
});

document.getElementById("btnLimpiarFiltros").addEventListener("click", () => {
    formularioFiltros.reset();
    cargarInventario();
});


// --------------------------------------------------
// EVENTOS
// --------------------------------------------------

formularioInventario.addEventListener("submit", guardarInventario);

document.getElementById("btnCancelar").addEventListener("click", () => {
    limpiarFormulario();
    limpiarMensaje();
});

tablaInventario.addEventListener("click", evento => {
    const boton = evento.target.closest(".btn-editar");

    if (!boton) return;

    editarInventario(boton.dataset.id);
});


// --------------------------------------------------
// INICIALIZACIÓN
// --------------------------------------------------

async function iniciarModulo() {
    try {
        await cargarCatalogos();
        await cargarInventario();
    } catch (error) {
        console.error("Error al iniciar el módulo de inventario:", error);
    }
}

iniciarModulo();