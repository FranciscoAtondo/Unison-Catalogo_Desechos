// ==========================================
// CONFIGURACIÓN DE LA API
// ==========================================
const API_URL = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Pictograma";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const mensaje = document.getElementById("mensaje");
const tabla = document.getElementById("tabla-pictogramas");

const formulario = document.getElementById("form-pictograma");
const formularioConsulta = document.getElementById("form-consulta");

const campoId = document.getElementById("idPictograma");
const campoCodigo = document.getElementById("codigo");
const campoNombre = document.getElementById("nombre");
const campoImagen = document.getElementById("imagen");
const campoDescripcion = document.getElementById("descripcion");

const vistaPrevia = document.getElementById("vista-previa");

// Mostrar mensajes
function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = tipo;
}

// Escapar texto para evitar insertar HTML recibido de la API
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// Solicitudes a la API
async function solicitarAPI(url, metodo = "GET", datos = null) {
    const opciones = {
        method: metodo,
        headers: {
            "Accept": "application/json"
        }
    };

    if (datos !== null) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(datos);
    }

    let respuesta;

    try {
        respuesta = await fetch(url, opciones);
    } catch (error) {
        throw new Error(
            "No fue posible conectar con la API. Verifica tu conexión, los permisos CORS y que el servidor esté disponible."
        );
    }

    const texto = await respuesta.text();

    let resultado = null;

    if (texto) {
        try {
            resultado = JSON.parse(texto);
        } catch {
            resultado = texto;
        }
    }

    if (!respuesta.ok) {
        const detalle = typeof resultado === "object" && resultado !== null
            ? resultado.mensaje || resultado.title || resultado.detail
            : resultado;

        throw new Error(
            `Error HTTP ${respuesta.status}: ${detalle || respuesta.statusText}`
        );
    }

    return resultado;
}

// Obtener una imagen en formato compatible con <img>
function obtenerFuenteImagen(imagen) {
    if (!imagen || typeof imagen !== "string") {
        return "";
    }

    // Si la API ya devuelve una URL o un Data URL
    if (
        imagen.startsWith("data:image/") ||
        imagen.startsWith("http://") ||
        imagen.startsWith("https://")
    ) {
        return imagen;
    }

    // Si devuelve Base64 sin prefijo
    return `data:image/png;base64,${imagen}`;
}

// Consultar pictogramas
async function consultarPictogramas() {
    tabla.innerHTML = `
        <tr>
            <td colspan="7">Cargando registros...</td>
        </tr>
    `;

    const parametros = new URLSearchParams();

    const id = document.getElementById("buscar-id").value;
    const soloActivos = document.getElementById("solo-activos").checked;

    if (id) {
        parametros.append("idPictograma", id);
    }

    if (soloActivos) {
        parametros.append("soloActivos", "true");
    }

    const url = parametros.toString()
        ? `${API_URL}?${parametros.toString()}`
        : API_URL;

    try {
        const pictogramas = await solicitarAPI(url);

        mostrarPictogramas(pictogramas);

        mostrarMensaje(
            "Consulta realizada correctamente.",
            "mensaje-exito"
        );
    } catch (error) {
        tabla.innerHTML = `
            <tr>
                <td colspan="7">No fue posible cargar los registros.</td>
            </tr>
        `;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Mostrar pictogramas en la tabla
function mostrarPictogramas(pictogramas) {
    tabla.innerHTML = "";

    if (!Array.isArray(pictogramas) || pictogramas.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="7">No se encontraron registros.</td>
            </tr>
        `;
        return;
    }

    pictogramas.forEach(pictograma => {
        const fila = document.createElement("tr");

        const id = Number(pictograma.idPictograma);
        const urlImagen = `${API_URL}/${id}/imagen`;

        fila.innerHTML = `
            <td>${escaparHTML(id)}</td>
            <td>${escaparHTML(pictograma.codigo)}</td>
            <td>${escaparHTML(pictograma.nombre)}</td>
            <td>
                <img
                    src="${urlImagen}"
                    alt="${escaparHTML(pictograma.nombre)}"
                    style="width: 80px; height: 80px; object-fit: contain;"
                    onerror="this.outerHTML='Sin imagen'"
                >
            </td>
            <td>${escaparHTML(pictograma.descripcion)}</td>
            <td>${pictograma.activo ? "Sí" : "No"}</td>
            <td>
                <button type="button"
                    onclick="editarPictograma(${id})">
                    Editar
                </button>

                <button type="button"
                    onclick="eliminarPictograma(${id})">
                    Dar de baja
                </button>
            </td>
        `;

        tabla.appendChild(fila);
    });
}

// Consultar un pictograma por ID
async function obtenerPictograma(id) {
    return await solicitarAPI(`${API_URL}/${id}`);
}

// Cargar pictograma en el formulario
async function editarPictograma(id) {
    try {
        const pictograma = await obtenerPictograma(id);

        campoId.value = pictograma.idPictograma;
        campoCodigo.value = pictograma.codigo;
        campoNombre.value = pictograma.nombre;
        campoDescripcion.value = pictograma.descripcion || "";

        // No se puede asignar un archivo directamente a un input file.
        // Si no se selecciona otra imagen, se conserva la original.
        imagenOriginal = pictograma.imagen || null;

        if (imagenOriginal) {
    vistaPrevia.innerHTML = `
        <p>Imagen actual:</p>
        <img
            src="${API_URL}/${id}/imagen"
            alt="Imagen actual"
            style="width:100px; height:100px; object-fit:contain;"
            onerror="this.outerHTML='No fue posible cargar la imagen.'">
            `;
            } else {
                vistaPrevia.innerHTML = "Sin imagen registrada.";
            }

        document.getElementById("titulo-formulario").textContent =
            "Modificar pictograma";

        mostrarMensaje(
            "Pictograma cargado para edición.",
            "mensaje-info"
        );

        formulario.scrollIntoView({ behavior: "smooth" });

    } catch (error) {
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Imagen original al editar
let imagenOriginal = null;

// Convertir archivo a Base64
function convertirImagenBase64(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();

        lector.onload = () => {
            const resultado = lector.result;

            // Se elimina el encabezado data:image/...;base64,
            // dejando únicamente la cadena Base64.
            const base64 = resultado.split(",")[1];

            resolve(base64);
        };

        lector.onerror = () => {
            reject(new Error("No fue posible leer la imagen seleccionada."));
        };

        lector.readAsDataURL(archivo);
    });
}

// Vista previa de imagen
campoImagen.addEventListener("change", () => {
    const archivo = campoImagen.files[0];

    if (!archivo) {
        return;
    }

    if (!archivo.type.startsWith("image/")) {
        mostrarMensaje(
            "Selecciona un archivo de imagen válido.",
            "mensaje-error"
        );

        campoImagen.value = "";
        return;
    }

    const lector = new FileReader();

    lector.onload = () => {
        vistaPrevia.innerHTML = `
            <p>Vista previa:</p>
            <img src="${lector.result}"
                 alt="Vista previa"
                 style="width:100px; height:100px; object-fit:contain;">
        `;
    };

    lector.readAsDataURL(archivo);
});

// Registrar o modificar pictograma
formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    try {
        const archivo = campoImagen.files[0];

        let imagen = imagenOriginal;

        if (archivo) {
            imagen = await convertirImagenBase64(archivo);
        }

        if (!imagen) {
            mostrarMensaje(
                "Debes seleccionar una imagen para el pictograma.",
                "mensaje-error"
            );
            return;
        }

        const id = campoId.value;

        const datos = {
            idPictograma: id ? Number(id) : null,
            codigo: campoCodigo.value,
            nombre: campoNombre.value.trim(),
            imagen: imagen,
            descripcion: campoDescripcion.value.trim() || null
        };

        const resultado = await solicitarAPI(API_URL, "POST", datos);

        mostrarMensaje(
            resultado?.mensaje || "Pictograma guardado correctamente.",
            "mensaje-exito"
        );

        limpiarFormulario();
        consultarPictogramas();

    } catch (error) {
        mostrarMensaje(error.message, "mensaje-error");
    }
});

// Dar de baja un pictograma
async function eliminarPictograma(id) {
    if (!confirm("¿Estás seguro de que deseas dar de baja este pictograma?")) {
        return;
    }

    try {
        const resultado = await solicitarAPI(`${API_URL}/${id}`, "DELETE");

        mostrarMensaje(
            resultado?.mensaje || "Pictograma eliminado correctamente.",
            "mensaje-exito"
        );

        consultarPictogramas();

    } catch (error) {
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Limpiar formulario
function limpiarFormulario() {
    formulario.reset();

    campoId.value = "";
    imagenOriginal = null;

    vistaPrevia.innerHTML = "";

    document.getElementById("titulo-formulario").textContent =
        "Registrar pictograma";
}

// Botón cancelar edición
document.getElementById("cancelar-edicion").addEventListener("click", () => {
    limpiarFormulario();

    mostrarMensaje(
        "Formulario limpiado.",
        "mensaje-info"
    );
});

// Consultar
formularioConsulta.addEventListener("submit", (evento) => {
    evento.preventDefault();
    consultarPictogramas();
});

// Limpiar filtros
document.getElementById("limpiar-filtros").addEventListener("click", () => {
    document.getElementById("buscar-id").value = "";
    document.getElementById("solo-activos").checked = false;

    consultarPictogramas();
});

// Consulta inicial
consultarPictogramas();