// ==========================================
// CONFIGURACIÓN DE LA API
// ==========================================
const API_BASE = "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api";

const API_FRASES_H = `${API_BASE}/SustanciaFrasesH/Obtener`;
const API_FRASES_P = `${API_BASE}/SustanciaFrasesP/Obtener`;

const mensaje = document.getElementById("mensaje");

let relacionesH = [];
let relacionesP = [];

// Mostrar mensajes
function mostrarMensaje(texto, tipo) {
    mensaje.className = tipo;
    mensaje.textContent = texto;
}

// Escapar texto para mostrarlo en HTML
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// Solicitudes a la API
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
        const detalle = datos?.mensaje || datos?.title || texto;

        throw new Error(
            `Error HTTP ${respuesta.status}: ${detalle || respuesta.statusText}`
        );
    }

    return datos;
}

// Consultar relaciones H
async function consultarFrasesH(idSustancia = "") {
    const parametros = new URLSearchParams();

    if (idSustancia) {
        parametros.append("idSustancia", idSustancia);
    }

    const url = parametros.toString()
        ? `${API_FRASES_H}?${parametros}`
        : API_FRASES_H;

    try {
        const datos = await solicitarAPI(url);

        relacionesH = Array.isArray(datos) ? datos : [datos];

        mostrarFrases(relacionesH, "tabla-frases-h", "H");
    } catch (error) {
        console.error(error);
        document.getElementById("tabla-frases-h").innerHTML =
            `<tr><td colspan="7">Error al consultar las frases H.</td></tr>`;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Consultar relaciones P
async function consultarFrasesP(idSustancia = "") {
    const parametros = new URLSearchParams();

    if (idSustancia) {
        parametros.append("idSustancia", idSustancia);
    }

    const url = parametros.toString()
        ? `${API_FRASES_P}?${parametros}`
        : API_FRASES_P;

    try {
        const datos = await solicitarAPI(url);

        relacionesP = Array.isArray(datos) ? datos : [datos];

        mostrarFrases(relacionesP, "tabla-frases-p", "P");
    } catch (error) {
        console.error(error);
        document.getElementById("tabla-frases-p").innerHTML =
            `<tr><td colspan="7">Error al consultar las frases P.</td></tr>`;

        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Mostrar registros en sus respectivas tablas
function mostrarFrases(registros, tablaId, tipo) {
    const tabla = document.getElementById(tablaId);

    if (!registros.length) {
        tabla.innerHTML =
            `<tr><td colspan="7">No se encontraron relaciones.</td></tr>`;
        return;
    }

    const campoId = tipo === "H" ? "idFrasesH" : "idFrasesP";

    tabla.innerHTML = registros.map(registro => {
        const idSustancia = Number(registro.idSustancia);
        const idFrase = Number(registro[campoId]);

        return `
            <tr>
                <td>${escaparHTML(idSustancia)}</td>
                <td>${escaparHTML(idFrase)}</td>
                <td>${escaparHTML(registro.codigo)}</td>
                <td>${escaparHTML(registro.descripcion)}</td>
                <td>${escaparHTML(registro.categoria || "—")}</td>
                <td>${registro.activo ? "Sí" : "No"}</td>
                <td>
                    ${registro.activo ? `
                        <button
                            type="button"
                            class="btn-eliminar"
                            data-tipo="${tipo}"
                            data-sustancia="${idSustancia}"
                            data-frase="${idFrase}">
                            Desactivar
                        </button>
                    ` : "—"}
                </td>
            </tr>
        `;
    }).join("");
}

// Consultar ambos tipos de relaciones
async function consultarTodo() {
    const idSustancia =
        document.getElementById("buscar-sustancia").value.trim();

    await Promise.all([
        consultarFrasesH(idSustancia),
        consultarFrasesP(idSustancia)
    ]);
}

// Asociar frase H
document.getElementById("form-frase-h").addEventListener("submit", async event => {
    event.preventDefault();

    const idSustancia = Number(
        document.getElementById("id-sustancia-h").value
    );

    const idFrasesH = Number(
        document.getElementById("id-frase-h").value
    );

    const idUsuario = Number(
        document.getElementById("usuario-h").value
    );

    const datos = {
        idSustancia,
        idFrasesH,
        idUsuario
    };

    try {
        const respuesta = await solicitarAPI(API_FRASES_H, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta?.mensaje || "Frase H asociada correctamente.",
            "mensaje-exito"
        );

        event.target.reset();
        await consultarTodo();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "mensaje-error");
    }
});

// Asociar frase P
document.getElementById("form-frase-p").addEventListener("submit", async event => {
    event.preventDefault();

    const idSustancia = Number(
        document.getElementById("id-sustancia-p").value
    );

    const idFrasesP = Number(
        document.getElementById("id-frase-p").value
    );

    const idUsuario = Number(
        document.getElementById("usuario-p").value
    );

    const datos = {
        idSustancia,
        idFrasesP,
        idUsuario
    };

    try {
        const respuesta = await solicitarAPI(API_FRASES_P, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            respuesta?.mensaje || "Frase P asociada correctamente.",
            "mensaje-exito"
        );

        event.target.reset();
        await consultarTodo();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "mensaje-error");
    }
});

// Desactivar una relación
async function desactivarRelacion(tipo, idSustancia, idFrase) {
    const esH = tipo === "H";

    const endpoint = esH ? API_FRASES_H : API_FRASES_P;
    const campoFrase = esH ? "idFrasesH" : "idFrasesP";

    if (!confirm(`¿Deseas desactivar esta relación de frase ${tipo}?`)) {
        return;
    }

    const parametros = new URLSearchParams({
        idSustancia: idSustancia,
        [campoFrase]: idFrase
    });

    try {
        const respuesta = await solicitarAPI(
            `${endpoint}?${parametros}`,
            { method: "DELETE" }
        );

        mostrarMensaje(
            respuesta?.mensaje || "Relación desactivada correctamente.",
            "mensaje-exito"
        );

        await consultarTodo();

    } catch (error) {
        console.error(error);
        mostrarMensaje(error.message, "mensaje-error");
    }
}

// Eventos de los botones de desactivación
document.addEventListener("click", event => {
    const boton = event.target.closest(".btn-eliminar");

    if (!boton) return;

    desactivarRelacion(
        boton.dataset.tipo,
        boton.dataset.sustancia,
        boton.dataset.frase
    );
});

// Botón de consulta
document.getElementById("consultar-todo")
    .addEventListener("click", consultarTodo);

// Consulta inicial
consultarTodo();