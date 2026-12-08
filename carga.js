// Pantalla de carga de la portada (va en el <head>, antes de pintar).
// Solo la primera vez por visita: tapa la página hasta que el video y las animaciones puedan arrancar juntos.
(function () {
  try { if (sessionStorage.getItem("mb:entro")) return; } catch (e) { /* sin almacenamiento: se muestra igual */ }
  if (navigator.connection && navigator.connection.saveData) return; // ahorro de datos: entra directo
  var html = document.documentElement;
  html.classList.add("con-carga");
  // Respaldo: si site.js no llega a terminar la carga, a los 12 s la página entra igual.
  setTimeout(function () { html.classList.add("carga-lista"); }, 12000);
})();
