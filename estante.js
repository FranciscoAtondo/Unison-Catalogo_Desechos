const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Estante";

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tablaEstantes = document.getElementById("tabla-estantes");

const formConsulta = document.getElementById("form-consulta");
const buscarId = document.getElementById("buscar-id");
const buscarNivel = document.getElementById("buscar-nivel");
const soloActivos = document.getElementById("solo-activos");

const formEstante = document.getElementById("form-estante");
const tituloFormulario = document.getElementById("titulo-formulario");
const idEstante = document.getElementById("idEstante");
const idNivel = document.getElementById("idNivel");
const claveEstante = document.getElementById("claveEstante");
const descEstante = document.getElementById("descEstante");

const btnCancelar = document.getElementById("btn-cancelar");
const btnLimpiarConsulta = document.getElementById("btn-limpiar-consulta");

// Mostrar mensajes
function mostrarMensaje(texto, tipo = "info") {
    mensaje.textContent = texto;
    mensaje.className = `mensaje-${tipo}`;
}

// Limpiar mensajes
function limpiarMensaje() {
    mensaje.textContent = "";
    mensaje.className = "";
}

// Función general para consultar la API
async function solicitarAPI(url, opciones = {}) {
    try {
        const respuesta = await fetch(url, {
            ...opciones,
            headers: {
                "Accept": "application/json",
                ...(opciones.body ? { "Content-Type": "application/json" } : {}),
                ...opciones.headers
            }
        });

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
            let detalle = "";

            if (typeof datos === "string") {
                detalle = datos;
            } else if (datos) {
                detalle = datos.mensaje || datos.message || JSON.stringify(datos);
            }

            throw new Error(
                `Error HTTP ${respuesta.status}: ${detalle || respuesta.statusText}`
            );
        }

        return datos;

    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error(
                "No fue posible conectar con la API. Verifica tu conexión, los permisos CORS y que el servidor esté disponible."
            );
        }

        throw error;
    }
}

// Escapar texto recibido de la API
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// Consultar estantes
async function consultarEstantes() {
    limpiarMensaje();

    tablaEstantes.innerHTML = `
        <tr><td colspan="6">Cargando registros...</td></tr>
    `;

    const parametros = new URLSearchParams();

    if (buscarId.value.trim()) {
        parametros.append("idEstante", buscarId.value.trim());
    }

    if (buscarNivel.value.trim()) {
        parametros.append("idNivel", buscarNivel.value.trim());
    }

    if (soloActivos.checked) {
        parametros.append("soloActivos", "true");
    }

    const url = parametros.toString()
        ? `${API_URL}?${parametros.toString()}`
        : API_URL;

    try {
        const datos = await solicitarAPI(url);

        const estantes = Array.isArray(datos)
            ? datos
            : datos ? [datos] : [];

        mostrarEstantes(estantes);

        if (estantes.length === 0) {
            mostrarMensaje(
                "No se encontraron estantes con los filtros indicados.",
                "info"
            );
        }

    } catch (error) {
        tablaEstantes.innerHTML = `
            <tr><td colspan="6">No fue posible cargar los registros.</td></tr>
        `;

        mostrarMensaje(error.message, "error");
    }
}

// Mostrar estantes en la tabla
function mostrarEstantes(estantes) {
    tablaEstantes.innerHTML = "";

    if (estantes.length === 0) {
        tablaEstantes.innerHTML = `
            <tr><td colspan="6">No hay registros disponibles.</td></tr>
        `;
        return;
    }

    estantes.forEach(estante => {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(estante.idEstante)}</td>
            <td>${escaparHTML(estante.idNivel)}</td>
            <td>${escaparHTML(estante.claveEstante)}</td>
            <td>${escaparHTML(estante.descEstante || "Sin descripción")}</td>
            <td>${estante.activo ? "Sí" : "No"}</td>
            <td>
                <button type="button"
                    onclick="editarEstante(${Number(estante.idEstante)})">
                    Editar
                </button>

                <button type="button"
                    onclick="eliminarEstante(${Number(estante.idEstante)})">
                    Dar de baja
                </button>
            </td>
        `;

        tablaEstantes.appendChild(fila);
    });
}

// Consultar un estante por ID para editarlo
async function editarEstante(id) {
    limpiarMensaje();

    try {
        const estante = await solicitarAPI(`${API_URL}/${id}`);

        idEstante.value = estante.idEstante;
        idNivel.value = estante.idNivel;
        claveEstante.value = estante.claveEstante;
        descEstante.value = estante.descEstante || "";

        tituloFormulario.textContent = `Modificar estante #${estante.idEstante}`;

        formEstante.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Registrar o modificar un estante
async function guardarEstante(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const id = idEstante.value.trim();
    const nivel = Number(idNivel.value);
    const clave = claveEstante.value.trim();
    const descripcion = descEstante.value.trim();

    if (!Number.isInteger(nivel) || nivel <= 0) {
        mostrarMensaje("Ingresa un ID de nivel válido.", "error");
        return;
    }

    if (!clave) {
        mostrarMensaje("La clave del estante es obligatoria.", "error");
        return;
    }

    const datos = {
        idEstante: id ? Number(id) : null,
        idNivel: nivel,
        claveEstante: clave,
        descEstante: descripcion || null
    };

    try {
        const respuesta = await solicitarAPI(API_URL, {
            method: "POST",
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta?.mensaje || "Estante guardado correctamente.",
            "exito"
        );

        limpiarFormulario();
        consultarEstantes();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Dar de baja un estante
async function eliminarEstante(id) {
    const confirmar = confirm(
        `¿Estás seguro de que deseas dar de baja el estante con ID ${id}?`
    );

    if (!confirmar) {
        return;
    }

    limpiarMensaje();

    try {
        const respuesta = await solicitarAPI(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        mostrarMensaje(
            respuesta?.mensaje || "Estante eliminado correctamente.",
            "exito"
        );

        consultarEstantes();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Limpiar formulario
function limpiarFormulario() {
    formEstante.reset();
    idEstante.value = "";
    tituloFormulario.textContent = "Registrar estante";
}

// Eventos
formConsulta.addEventListener("submit", evento => {
    evento.preventDefault();
    consultarEstantes();
});

formEstante.addEventListener("submit", guardarEstante);

btnCancelar.addEventListener("click", limpiarFormulario);

btnLimpiarConsulta.addEventListener("click", () => {
    formConsulta.reset();
    consultarEstantes();
});

// Carga inicial
consultarEstantes();