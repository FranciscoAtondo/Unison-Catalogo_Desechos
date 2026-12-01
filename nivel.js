const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Nivel";

// Elementos HTML
const mensaje = document.getElementById("mensaje");
const tablaNiveles = document.getElementById("tabla-niveles");

const formConsulta = document.getElementById("form-consulta");
const buscarId = document.getElementById("buscar-id");
const buscarUbicacion = document.getElementById("buscar-ubicacion");
const soloActivos = document.getElementById("solo-activos");

const formNivel = document.getElementById("form-nivel");
const tituloFormulario = document.getElementById("titulo-formulario");
const idNivel = document.getElementById("idNivel");
const idUbicacion = document.getElementById("idUbicacion");
const numeroNivel = document.getElementById("numeroNivel");
const descNivel = document.getElementById("descNivel");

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

// Escapar texto para evitar insertar HTML recibido de la API
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// Consultar niveles
async function consultarNiveles() {
    limpiarMensaje();

    tablaNiveles.innerHTML = `
        <tr><td colspan="6">Cargando registros...</td></tr>
    `;

    const parametros = new URLSearchParams();

    if (buscarId.value.trim()) {
        parametros.append("idNivel", buscarId.value.trim());
    }

    if (buscarUbicacion.value.trim()) {
        parametros.append("idUbicacion", buscarUbicacion.value.trim());
    }

    if (soloActivos.checked) {
        parametros.append("soloActivos", "true");
    }

    const url = parametros.toString()
        ? `${API_URL}?${parametros.toString()}`
        : API_URL;

    try {
        const datos = await solicitarAPI(url);

        const niveles = Array.isArray(datos)
            ? datos
            : datos ? [datos] : [];

        mostrarNiveles(niveles);

        if (niveles.length === 0) {
            mostrarMensaje("No se encontraron niveles con los filtros indicados.", "info");
        }

    } catch (error) {
        tablaNiveles.innerHTML = `
            <tr><td colspan="6">No fue posible cargar los registros.</td></tr>
        `;

        mostrarMensaje(error.message, "error");
    }
}

// Mostrar niveles en la tabla
function mostrarNiveles(niveles) {
    tablaNiveles.innerHTML = "";

    if (niveles.length === 0) {
        tablaNiveles.innerHTML = `
            <tr><td colspan="6">No hay registros disponibles.</td></tr>
        `;
        return;
    }

    niveles.forEach(nivel => {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(nivel.idNivel)}</td>
            <td>${escaparHTML(nivel.idUbicacion)}</td>
            <td>${escaparHTML(nivel.numeroNivel)}</td>
            <td>${escaparHTML(nivel.descNivel || "Sin descripción")}</td>
            <td>${nivel.activo ? "Sí" : "No"}</td>
            <td>
                <button type="button"
                    onclick="editarNivel(${Number(nivel.idNivel)})">
                    Editar
                </button>

                <button type="button"
                    onclick="eliminarNivel(${Number(nivel.idNivel)})">
                    Dar de baja
                </button>
            </td>
        `;

        tablaNiveles.appendChild(fila);
    });
}

// Consultar un nivel por ID para editarlo
async function editarNivel(id) {
    limpiarMensaje();

    try {
        const nivel = await solicitarAPI(`${API_URL}/${id}`);

        idNivel.value = nivel.idNivel;
        idUbicacion.value = nivel.idUbicacion;
        numeroNivel.value = nivel.numeroNivel;
        descNivel.value = nivel.descNivel || "";

        tituloFormulario.textContent = `Modificar nivel #${nivel.idNivel}`;

        formNivel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Registrar o modificar un nivel
async function guardarNivel(evento) {
    evento.preventDefault();
    limpiarMensaje();

    const id = idNivel.value.trim();
    const ubicacion = Number(idUbicacion.value);
    const numero = Number(numeroNivel.value);
    const descripcion = descNivel.value.trim();

    if (!Number.isInteger(ubicacion) || ubicacion <= 0) {
        mostrarMensaje("Ingresa un ID de ubicación válido.", "error");
        return;
    }

    if (!Number.isInteger(numero) || numero <= 0) {
        mostrarMensaje("El número de nivel debe ser un entero positivo.", "error");
        return;
    }

    const datos = {
        idNivel: id ? Number(id) : null,
        idUbicacion: ubicacion,
        numeroNivel: numero,
        descNivel: descripcion || null
    };

    try {
        const respuesta = await solicitarAPI(API_URL, {
            method: "POST",
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta?.mensaje || "Nivel guardado correctamente.",
            "exito"
        );

        limpiarFormulario();
        consultarNiveles();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Dar de baja un nivel
async function eliminarNivel(id) {
    const confirmar = confirm(
        `¿Estás seguro de que deseas dar de baja el nivel con ID ${id}?`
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
            respuesta?.mensaje || "Nivel eliminado correctamente.",
            "exito"
        );

        consultarNiveles();

    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

// Limpiar formulario de registro
function limpiarFormulario() {
    formNivel.reset();
    idNivel.value = "";
    tituloFormulario.textContent = "Registrar nivel";
}

// Eventos
formConsulta.addEventListener("submit", evento => {
    evento.preventDefault();
    consultarNiveles();
});

formNivel.addEventListener("submit", guardarNivel);

btnCancelar.addEventListener("click", limpiarFormulario);

btnLimpiarConsulta.addEventListener("click", () => {
    formConsulta.reset();
    consultarNiveles();
});

// Carga inicial
consultarNiveles();