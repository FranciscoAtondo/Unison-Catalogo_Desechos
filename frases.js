const API_BASE = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api";

// Endpoints
const API_H = `${API_BASE}/FrasesH/Obtener`;
const API_P = `${API_BASE}/FrasesP/Obtener`;

// Elementos HTML
const mensaje = document.getElementById("mensaje");

const formConsultaH = document.getElementById("form-consulta-h");
const buscarIdH = document.getElementById("buscar-id-h");
const tablaH = document.getElementById("tabla-frases-h");
const limpiarH = document.getElementById("limpiar-h");

const formConsultaP = document.getElementById("form-consulta-p");
const buscarIdP = document.getElementById("buscar-id-p");
const tablaP = document.getElementById("tabla-frases-p");
const limpiarP = document.getElementById("limpiar-p");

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
async function solicitarAPI(url) {
    try {
        const respuesta = await fetch(url, {
            method: "GET",
            headers: {
                "Accept": "application/json"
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

// Consultar frases H
async function consultarFrasesH() {
    tablaH.innerHTML = `
        <tr><td colspan="5">Cargando registros...</td></tr>
    `;

    const parametros = new URLSearchParams();

    if (buscarIdH.value.trim()) {
        parametros.append("idFrasesH", buscarIdH.value.trim());
    }

    const url = parametros.toString()
        ? `${API_H}?${parametros.toString()}`
        : API_H;

    try {
        const datos = await solicitarAPI(url);

        const frases = Array.isArray(datos)
            ? datos
            : datos ? [datos] : [];

        mostrarFrases(frases, tablaH);

        if (frases.length === 0) {
            mostrarMensaje("No se encontraron frases H.", "info");
        }

    } catch (error) {
        tablaH.innerHTML = `
            <tr><td colspan="5">No fue posible cargar las frases H.</td></tr>
        `;

        mostrarMensaje(error.message, "error");
    }
}

// Consultar frases P
async function consultarFrasesP() {
    tablaP.innerHTML = `
        <tr><td colspan="5">Cargando registros...</td></tr>
    `;

    const parametros = new URLSearchParams();

    if (buscarIdP.value.trim()) {
        parametros.append("idFrasesP", buscarIdP.value.trim());
    }

    const url = parametros.toString()
        ? `${API_P}?${parametros.toString()}`
        : API_P;

    try {
        const datos = await solicitarAPI(url);

        const frases = Array.isArray(datos)
            ? datos
            : datos ? [datos] : [];

        mostrarFrases(frases, tablaP);

        if (frases.length === 0) {
            mostrarMensaje("No se encontraron frases P.", "info");
        }

    } catch (error) {
        tablaP.innerHTML = `
            <tr><td colspan="5">No fue posible cargar las frases P.</td></tr>
        `;

        mostrarMensaje(error.message, "error");
    }
}

// Mostrar frases en la tabla correspondiente
function mostrarFrases(frases, tabla) {
    tabla.innerHTML = "";

    if (frases.length === 0) {
        tabla.innerHTML = `
            <tr><td colspan="5">No hay registros disponibles.</td></tr>
        `;
        return;
    }

    frases.forEach(frase => {
        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>${escaparHTML(frase.idFrasesH ?? frase.idFrasesP)}</td>
            <td>${escaparHTML(frase.codigo)}</td>
            <td>${escaparHTML(frase.descripcion)}</td>
            <td>${escaparHTML(frase.categoria || "Sin categoría")}</td>
            <td>${frase.activo ? "Sí" : "No"}</td>
        `;

        tabla.appendChild(fila);
    });
}

// Eventos de consulta
formConsultaH.addEventListener("submit", evento => {
    evento.preventDefault();
    limpiarMensaje();
    consultarFrasesH();
});

formConsultaP.addEventListener("submit", evento => {
    evento.preventDefault();
    limpiarMensaje();
    consultarFrasesP();
});

// Limpiar filtros
limpiarH.addEventListener("click", () => {
    buscarIdH.value = "";
    limpiarMensaje();
    consultarFrasesH();
});

limpiarP.addEventListener("click", () => {
    buscarIdP.value = "";
    limpiarMensaje();
    consultarFrasesP();
});

// Carga inicial
consultarFrasesH();
consultarFrasesP();