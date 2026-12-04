// ==========================================
// CONFIGURACIÓN DE LA API
// ==========================================

const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api";

const API_RELACIONES = `${API_URL}/SustanciaPictograma/Obtener`;
const API_SUSTANCIAS = `${API_URL}/Sustancia?soloActivas=true`;
const API_PICTOGRAMAS = `${API_URL}/Pictograma?soloActivos=true`;
const API_IMAGEN = `${API_URL}/Pictograma`;


// ==========================================
// ELEMENTOS HTML
// ==========================================

const mensaje = document.getElementById("mensaje");
const cuerpoTabla = document.getElementById("cuerpo-tabla");

const formularioConsulta = document.getElementById("form-consulta");
const filtroSustancia = document.getElementById("filtro-sustancia");
const filtroPictograma = document.getElementById("filtro-pictograma");
const botonLimpiar = document.getElementById("btn-limpiar");

const formularioRelacion = document.getElementById("form-relacion");
const campoSustancia = document.getElementById("id-sustancia");
const campoPictograma = document.getElementById("id-pictograma");
const campoUsuario = document.getElementById("id-usuario");

let catalogoSustancias = [];
let catalogoPictogramas = [];

// ==========================================
// EVENTOS
// ==========================================

formularioConsulta.addEventListener("submit", consultarRelaciones);

botonLimpiar.addEventListener("click", () => {
    formularioConsulta.reset();
    consultarRelaciones();
});

formularioRelacion.addEventListener("submit", guardarRelacion);

cuerpoTabla.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".btn-eliminar");

    if (boton) {
        eliminarRelacion(
            boton.dataset.sustancia,
            boton.dataset.pictograma
        );
    }
});


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function mostrarMensaje(texto, tipo = "info") {
    mensaje.textContent = texto;
    mensaje.className = `mensaje-${tipo}`;
}


// ==========================================
// ESCAPAR HTML
// ==========================================

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const equivalencias = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return equivalencias[caracter];
    });
}


// ==========================================
// LEER RESPUESTAS DE LA API
// ==========================================

async function leerRespuesta(respuesta) {
    const texto = await respuesta.text();

    let datos = {};

    if (texto) {
        try {
            datos = JSON.parse(texto);
        } catch {
            throw new Error(
                "El servidor devolvió una respuesta que no es JSON válido."
            );
        }
    }

    if (!respuesta.ok) {
        let error = datos.mensaje;

        if (!error) {
            switch (respuesta.status) {
                case 400:
                    error = "La solicitud contiene datos incorrectos.";
                    break;

                case 401:
                    error = "No tienes autorización para realizar esta operación.";
                    break;

                case 403:
                    error = "El servidor rechazó el acceso por falta de permisos.";
                    break;

                case 404:
                    error = "No se encontró el recurso solicitado.";
                    break;

                case 405:
                    error = "El servidor no permite utilizar este método HTTP.";
                    break;

                case 500:
                    error = "Ocurrió un error interno en el servidor.";
                    break;

                default:
                    error = `Error HTTP: ${respuesta.status}`;
            }
        }

        throw new Error(error);
    }

    return datos;
}


// ==========================================
// SOLICITUDES A LA API
// ==========================================

async function solicitarAPI(url, opciones = {}) {
    let respuesta;

    try {
        respuesta = await fetch(url, opciones);
    } catch (error) {
        console.error("Error de conexión:", error);

        throw new Error(
            "No fue posible conectar con la API. Verifica tu conexión, los permisos CORS y que el servidor esté disponible."
        );
    }

    return await leerRespuesta(respuesta);
}


// ==========================================
// CARGAR CATÁLOGOS
// ==========================================

async function cargarCatalogos() {
    try {
        const [sustancias, pictogramas] = await Promise.all([
            solicitarAPI(API_SUSTANCIAS),
            solicitarAPI(API_PICTOGRAMAS)
        ]);

        console.log("Sustancias recibidas:", sustancias);
        console.log("Pictogramas recibidos:", pictogramas);

        catalogoSustancias = sustancias;
        catalogoPictogramas = pictogramas;

        cargarOpcionesSustancias(sustancias);
        cargarOpcionesPictogramas(pictogramas);

    } catch (error) {
        console.error("Error al cargar catálogos:", error);

        mostrarMensaje(
            `No fue posible cargar los catálogos: ${error.message}`,
            "error"
        );
    }
}

// ==========================================
// CARGAR OPCIONES DE SUSTANCIAS
// ==========================================

function cargarOpcionesSustancias(sustancias) {

    const selectores = [
        filtroSustancia,
        campoSustancia
    ];

    selectores.forEach(selector => {

        selector.innerHTML = selector === filtroSustancia
            ? '<option value="">Todas las sustancias</option>'
            : '<option value="">Selecciona una sustancia</option>';

        sustancias.forEach(sustancia => {

            const opcion = document.createElement("option");

            opcion.value = sustancia.idSustancia;

            opcion.textContent =
                `${sustancia.nombre} (ID: ${sustancia.idSustancia})`;

            selector.appendChild(opcion);
        });
    });
}

function cargarOpcionesPictogramas(pictogramas) {
    const selectores = [
        filtroPictograma,
        campoPictograma
    ];

    selectores.forEach(selector => {
        selector.innerHTML = selector === filtroPictograma
            ? '<option value="">Todos los pictogramas</option>'
            : '<option value="">Selecciona un pictograma</option>';

        pictogramas.forEach(pictograma => {
            const opcion = document.createElement("option");

            opcion.value = pictograma.idPictograma;
            opcion.textContent =
                `${pictograma.codigo} - ${pictograma.nombre} (ID: ${pictograma.idPictograma})`;

            selector.appendChild(opcion);
        });
    });
}

// ==========================================
// CARGAR OPCIONES DE PICTOGRAMAS
// ==========================================

function cargarOpcionesPictogramas(pictogramas) {

    const selectores = [
        filtroPictograma,
        campoPictograma
    ];

    selectores.forEach(selector => {

        selector.innerHTML = selector === filtroPictograma
            ? '<option value="">Todos los pictogramas</option>'
            : '<option value="">Selecciona un pictograma</option>';

        pictogramas.forEach(pictograma => {

            const opcion = document.createElement("option");

            opcion.value = pictograma.idPictograma;

            opcion.textContent =
                `${pictograma.codigo} - ${pictograma.nombre} (ID: ${pictograma.idPictograma})`;

            selector.appendChild(opcion);
        });
    });
}

// ==========================================
// CONSULTAR RELACIONES
// ==========================================

async function consultarRelaciones(evento) {
    if (evento) {
        evento.preventDefault();
    }

    mostrarMensaje("Consultando relaciones...", "info");

    cuerpoTabla.innerHTML = `
        <tr>
            <td colspan="8">Cargando...</td>
        </tr>
    `;

    try {
        const parametros = new URLSearchParams();

        if (filtroSustancia.value) {
            parametros.append("idSustancia", filtroSustancia.value);
        }

        if (filtroPictograma.value) {
            parametros.append("idPictograma", filtroPictograma.value);
        }

        const url = parametros.toString()
            ? `${API_RELACIONES}?${parametros.toString()}`
            : API_RELACIONES;

        const relaciones = await solicitarAPI(url);

        mostrarRelaciones(relaciones);

        mostrarMensaje(
            `Consulta realizada correctamente. Se encontraron ${relaciones.length} relaciones.`,
            "exito"
        );

    } catch (error) {
        console.error(error);

        cuerpoTabla.innerHTML = `
            <tr>
                <td colspan="8">No fue posible cargar las relaciones.</td>
            </tr>
        `;

        mostrarMensaje(error.message, "error");
    }
}


// ==========================================
// MOSTRAR RELACIONES EN LA TABLA
// ==========================================

// ==========================================
// MOSTRAR RELACIONES EN LA TABLA
// ==========================================

function mostrarRelaciones(relaciones) {
    cuerpoTabla.innerHTML = "";

    if (!Array.isArray(relaciones) || relaciones.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr>
                <td colspan="8">No se encontraron relaciones.</td>
            </tr>
        `;

        return;
    }

    relaciones.forEach(relacion => {

        // Buscar la sustancia correspondiente
        const sustancia = catalogoSustancias.find(
            s => Number(s.idSustancia) === Number(relacion.idSustancia)
        );

        // Buscar el pictograma correspondiente
        const pictograma = catalogoPictogramas.find(
            p => Number(p.idPictograma) === Number(relacion.idPictograma)
        );

        // Obtener datos del pictograma
        const codigo = pictograma?.codigo ?? "Sin código";
        const nombre = pictograma?.nombre ?? "Sin nombre";
        const descripcion = pictograma?.descripcion ?? "Sin descripción";

        // Construir URL de imagen
        const urlImagen = pictograma
            ? `${API_IMAGEN}/${Number(pictograma.idPictograma)}/imagen`
            : null;

        const estado = relacion.activo
            ? "Activo"
            : "Inactivo";

        const botonEliminar = relacion.activo
            ? `
                <button
                    type="button"
                    class="btn-eliminar"
                    data-sustancia="${escaparHTML(relacion.idSustancia)}"
                    data-pictograma="${escaparHTML(relacion.idPictograma)}"
                >
                    Dar de baja
                </button>
            `
            : "Sin acciones";

        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(relacion.idSustancia)}</td>

            <td>${escaparHTML(
                sustancia?.nombre ?? "Sin nombre"
            )}</td>

            <td>${escaparHTML(relacion.idPictograma)}</td>

            <td>${escaparHTML(codigo)}</td>

            <td>
                ${
                    urlImagen
                        ? `
                            <img
                                src="${urlImagen}"
                                alt="${escaparHTML(nombre)}"
                                title="${escaparHTML(nombre)}"
                                style="
                                    width: 80px;
                                    height: 80px;
                                    object-fit: contain;
                                "
                                onerror="this.outerHTML='Sin imagen'"
                            >
                            <br>
                            ${escaparHTML(nombre)}
                        `
                        : "Sin pictograma"
                }
            </td>

            <td>${escaparHTML(descripcion)}</td>

            <td>${estado}</td>

            <td>${botonEliminar}</td>
        `;

        cuerpoTabla.appendChild(fila);
    });
}

// ==========================================
// ASOCIAR PICTOGRAMA A SUSTANCIA
// ==========================================

async function guardarRelacion(evento) {
    evento.preventDefault();

    const datos = {
        idSustancia: Number(campoSustancia.value),
        idPictograma: Number(campoPictograma.value),
        idUsuario: Number(campoUsuario.value)
    };

    if (
        !datos.idSustancia ||
        !datos.idPictograma ||
        !datos.idUsuario
    ) {
        mostrarMensaje(
            "Selecciona una sustancia, un pictograma e ingresa un ID de usuario válido.",
            "error"
        );

        return;
    }

    try {
        const url = `${API_URL}/SustanciaPictograma`;

        console.log("URL POST:", url);
        console.log("Datos enviados:", datos);

        const respuesta = await solicitarAPI(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta.mensaje || "Relación guardada correctamente.",
            "exito"
        );

        formularioRelacion.reset();
        campoUsuario.value = "1";

        await consultarRelaciones();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "error");
    }
}


// ==========================================
// DAR DE BAJA UNA RELACIÓN
// ==========================================

async function eliminarRelacion(idSustancia, idPictograma) {
    const confirmar = confirm(
        `¿Deseas dar de baja la relación entre la sustancia ${idSustancia} y el pictograma ${idPictograma}?`
    );

    if (!confirmar) {
        return;
    }

    try {
        const parametros = new URLSearchParams({
            idSustancia: idSustancia,
            idPictograma: idPictograma
        });

        const respuesta = await solicitarAPI(
            `${API_URL}/SustanciaPictograma?${parametros.toString()}`,
            {
                method: "DELETE"
            }
        );

        mostrarMensaje(
            respuesta.mensaje || "Relación eliminada correctamente.",
            "exito"
        );

        await consultarRelaciones();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "error");
    }
}


// ==========================================
// INICIALIZAR PÁGINA
// ==========================================

async function iniciarPagina() {
    await cargarCatalogos();
    await consultarRelaciones();
}

iniciarPagina();