
 // ==========================================
 // CONFIGURACIÓN DE LA API
 // ==========================================

 const API_URL =
 "https://ssi-test.unison.mx/Administrativo/SSPAmbiental/api/Login/Identidad";

const DOMINIO_INSTITUCIONAL = "@unison.mx";


// ==========================================
// ELEMENTOS HTML
// ==========================================

const formulario = document.getElementById("login-form");

const campoIdentidad = document.getElementById("identidad");

const campoPassword = document.getElementById("password");

const botonLogin = document.getElementById("login-button");

const botonIndex = document.getElementById("btn-index");

const mensaje = document.getElementById("mensaje");


// ==========================================
// EVENTOS
// ==========================================

formulario.addEventListener("submit", iniciarSesion);

botonIndex.addEventListener("click", () => {
 window.location.href = "index.html";
});


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function mostrarMensaje(texto, tipo = "info") {

 mensaje.textContent = texto;

 mensaje.className = `mensaje-${tipo}`;
}


// ==========================================
// VALIDAR CORREO INSTITUCIONAL
// ==========================================

function validarCorreoInstitucional(correo) {

 const correoNormalizado = correo.trim().toLowerCase();

 // Verificar que termine en @unison.mx.
 if (!correoNormalizado.endsWith(DOMINIO_INSTITUCIONAL)) {
     return false;
 }

 // Verificar que tenga una estructura de correo válida.
 const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

 return patronCorreo.test(correoNormalizado);
}


// ==========================================
// POST: AUTENTICAR IDENTIDAD
// ==========================================

async function iniciarSesion(evento) {

 evento.preventDefault();

 botonLogin.disabled = true;
 botonIndex.style.display = "none";

 try {

     mostrarMensaje("Validando credenciales...", "info");

     // Obtener los valores del formulario.
     const identidad = campoIdentidad.value.trim().toLowerCase();

     const password = campoPassword.value;

     // Validar que los campos no estén vacíos.
     if (!identidad || !password) {
         throw new Error("Debes ingresar tu correo y contraseña.");
     }

     // Validar el dominio institucional.
     if (!validarCorreoInstitucional(identidad)) {
         throw new Error(
             "Solo se permiten correos institucionales terminados en @unison.mx."
         );
     }

     // Preparar los datos solicitados por la API.
     const datos = {
         identidad: identidad,
         password: password
     };

     // Enviar solicitud POST.
     const respuesta = await fetch(API_URL, {

         method: "POST",

         headers: {
             "Content-Type": "application/json"
         },

         body: JSON.stringify(datos)

     });

     // Leer respuesta.
     const texto = await respuesta.text();

     let resultado = {};

     if (texto) {
         try {
             resultado = JSON.parse(texto);
         } catch {
             throw new Error(
                 "El servidor devolvió una respuesta no válida."
             );
         }
     }

     // Verificar errores HTTP.
     if (!respuesta.ok) {
         throw new Error(
             resultado.mensaje ||
             `Error HTTP: ${respuesta.status}`
         );
     }

     // La API puede responder HTTP 200 con exito=false.
     if (resultado.exito !== true) {

         throw new Error(
             resultado.mensaje ||
             "Las credenciales institucionales son incorrectas."
         );
     }

     // Inicio de sesión exitoso.
     mostrarMensaje(
         resultado.mensaje || "Inicio de sesión exitoso.",
         "exito"
     );

     // Limpiar contraseña del formulario.
     campoPassword.value = "";

     // Ocultar formulario y mostrar botón de acceso.
     formulario.style.display = "none";

     botonIndex.style.display = "inline-block";

 } catch (error) {

     console.error("Error de autenticación:", error);

     if (error instanceof TypeError) {

         mostrarMensaje(
             "No fue posible conectar con el servidor. Verifica tu conexión y los permisos CORS.",
             "error"
         );

     } else {

         mostrarMensaje(error.message, "error");

     }

 } finally {

     botonLogin.disabled = false;

 }
}
