
 // ==========================================
 // CONFIGURACIÓN DE LA API
 // ==========================================

 const API_URL =
 "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Ubicacion";


// ==========================================
// ELEMENTOS HTML
// ==========================================

// Consulta
const formularioConsulta = document.getElementById("form-consulta");
const campoIdConsulta = document.getElementById("id-consulta");
const soloActivas = document.getElementById("solo-activas");
const botonConsultar = document.getElementById("btn-consultar");
const botonLimpiarConsulta = document.getElementById("btn-limpiar-consulta");

// Mensajes y tabla
const mensaje = document.getElementById("mensaje");
const tabla = document.getElementById("tabla-ubicaciones");

// Formulario de ubicación
const formulario = document.getElementById("form-ubicacion");
const campoId = document.getElementById("idubicacion");
const campoClave = document.getElementById("clave");
const campoNombre = document.getElementById("nombre");
const campoDescripcion = document.getElementById("descripcion");

const tituloFormulario = document.getElementById("titulo-formulario");
const botonGuardar = document.getElementById("btn-guardar");
const botonCancelar = document.getElementById("btn-cancelar");


// ==========================================
// EVENTOS
// ==========================================

formularioConsulta.addEventListener("submit", consultarUbicaciones);

botonLimpiarConsulta.addEventListener("click", () => {
 formularioConsulta.reset();
 consultarUbicaciones();
});

formulario.addEventListener("submit", guardarUbicacion);

botonCancelar.addEventListener("click", limpiarFormulario);


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function mostrarMensaje(texto, tipo = "info") {

 mensaje.textContent = texto;

 mensaje.className = `mensaje-${tipo}`;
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
                 error = "No se encontró la ubicación solicitada.";
                 break;

             case 405:
                 error = "El servidor no permite utilizar este método HTTP.";
                 break;

             case 415:
                 error = "El servidor no acepta el formato de los datos enviados.";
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
// GET: CONSULTAR UBICACIONES
// ==========================================

async function consultarUbicaciones(evento) {

 if (evento) {
     evento.preventDefault();
 }

 try {

     mostrarMensaje("Consultando ubicaciones...", "info");

     botonConsultar.disabled = true;
     tabla.replaceChildren();

     const id = campoIdConsulta.value.trim();

     let url = API_URL;

     // Consultar una ubicación específica.
     if (id !== "") {

         const idNumerico = Number(id);

         if (!Number.isInteger(idNumerico) || idNumerico <= 0) {
             throw new Error("El ID debe ser un entero positivo.");
         }

         url += `/${idNumerico}`;

     } else {

         // Consultar todas las ubicaciones.
         const parametros = new URLSearchParams();

         if (soloActivas.checked) {
             parametros.append("soloActivos", "true");
         }

         const query = parametros.toString();

         if (query !== "") {
             url += `?${query}`;
         }
     }

     const datos = await solicitarAPI(url);

     const ubicaciones = Array.isArray(datos) ? datos : [datos];

     mostrarUbicaciones(ubicaciones);

     if (ubicaciones.length === 0) {

         mostrarMensaje(
             "No se encontraron ubicaciones.",
             "info"
         );

     } else {

         mostrarMensaje(
             `${ubicaciones.length} ubicaciones encontradas.`,
             "exito"
         );
     }

 } catch (error) {

     console.error("Error al consultar ubicaciones:", error);

     mostrarMensaje(error.message, "error");

 } finally {

     botonConsultar.disabled = false;

 }
}


// ==========================================
// MOSTRAR UBICACIONES EN LA TABLA
// ==========================================

function mostrarUbicaciones(ubicaciones) {

 tabla.replaceChildren();

 console.log("Ubicaciones recibidas de la API:", ubicaciones);

 ubicaciones.forEach(ubicacion => {

     const fila = document.createElement("tr");

     // ID
     agregarCelda(fila, ubicacion.idUbicacion);

     // Clave
     agregarCelda(fila, ubicacion.clave);

     // Nombre
     agregarCelda(fila, ubicacion.nombre);

     // Descripción
     agregarCelda(fila, ubicacion.descripcion);

     // Estado
     agregarCelda(
         fila,
         ubicacion.activo ? "Activo" : "Inactivo"
     );

     // Acciones
     const celdaAcciones = document.createElement("td");

     // Modificar
     const botonEditar = document.createElement("button");

     botonEditar.type = "button";
     botonEditar.textContent = "Modificar";

     botonEditar.addEventListener("click", () => {
         editarUbicacion(ubicacion);
     });

     // Dar de baja
     const botonEliminar = document.createElement("button");

     botonEliminar.type = "button";
     botonEliminar.textContent = "Dar de baja";
     botonEliminar.disabled = !ubicacion.activo;

     botonEliminar.addEventListener("click", () => {
         eliminarUbicacion(ubicacion.idUbicacion);
     });

     celdaAcciones.append(botonEditar, botonEliminar);

     fila.appendChild(celdaAcciones);

     tabla.appendChild(fila);
 });
}


// ==========================================
// CREAR CELDAS DE LA TABLA
// ==========================================

function agregarCelda(fila, valor) {

 const celda = document.createElement("td");

 celda.textContent =
     valor === null || valor === undefined || valor === ""
         ? "—"
         : valor;

 fila.appendChild(celda);
}


// ==========================================
// CARGAR UBICACIÓN PARA MODIFICAR
// ==========================================

function editarUbicacion(ubicacion) {

 campoId.value = ubicacion.idUbicacion;

 campoClave.value = ubicacion.clave ?? "";

 campoNombre.value = ubicacion.nombre ?? "";

 campoDescripcion.value = ubicacion.descripcion ?? "";

 tituloFormulario.textContent = "Modificar ubicación";

 botonGuardar.textContent = "Guardar cambios";

 mostrarMensaje(
     `Modificando la ubicación con ID ${ubicacion.idUbicacion}.`,
     "info"
 );

 formulario.scrollIntoView({
     behavior: "smooth"
 });
}


// ==========================================
// POST: REGISTRAR O MODIFICAR UBICACIÓN
// ==========================================

async function guardarUbicacion(evento) {

 evento.preventDefault();

 try {

     mostrarMensaje("Guardando ubicación...", "info");

     const idTexto = campoId.value.trim();

     const clave = campoClave.value.trim();

     const nombre = campoNombre.value.trim();

     const descripcion = campoDescripcion.value.trim();

     const id = idTexto === "" ? null : Number(idTexto);

     if (!nombre) {
         throw new Error("Debes ingresar el nombre de la ubicación.");
     }

     if (id !== null && (!Number.isInteger(id) || id <= 0)) {
         throw new Error("El ID debe ser un entero positivo.");
     }

     // Modelo de solicitud definido en la sección 5.5.
     const datos = {
         idUbicacion: id,
         clave: clave || null,
         nombre: nombre,
         descripcion: descripcion || null
     };

     const resultado = await solicitarAPI(API_URL, {

         method: "POST",

         headers: {
             "Content-Type": "application/json"
         },

         body: JSON.stringify(datos)

     });

     limpiarFormulario();

     await consultarUbicaciones();

     mostrarMensaje(
         resultado.mensaje || "Ubicación guardada correctamente.",
         "exito"
     );

 } catch (error) {

     console.error("Error al guardar ubicación:", error);

     mostrarMensaje(error.message, "error");

 }
}


// ==========================================
// DELETE: BAJA LÓGICA
// ==========================================

async function eliminarUbicacion(id) {

 const confirmar = window.confirm(
     `¿Deseas dar de baja la ubicación con ID ${id}?`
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

     await consultarUbicaciones();

     mostrarMensaje(
         resultado.mensaje || "Ubicación dada de baja correctamente.",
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

 tituloFormulario.textContent = "Registrar ubicación";

 botonGuardar.textContent = "Guardar ubicación";
}


// ==========================================
// CONSULTA AUTOMÁTICA AL ABRIR LA PÁGINA
// ==========================================

consultarUbicaciones();
