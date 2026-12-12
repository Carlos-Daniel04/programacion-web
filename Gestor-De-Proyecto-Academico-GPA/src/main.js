import './style.css' // no borrar esta linea, es para que se cargue el css//

//aqui el motor de la pagina, aqui se va a cargar todo el Javascript que se va a ejecutar en la pagina//
// import './style.css'
/* ==========================================================
   GESTOR DE PROYECTOS ACADÉMICOS (GPA)
   Los datos se guardan solo en pantalla (variables).
   Al recargar la página se pierden.
   ========================================================== */

/* ---------- DATOS ---------- */
let proyectos = [];          // { id, nombre, descripcion, fecha }
let tareas = [];             // { id, proyectoId, nombre, descripcion, responsable, fecha, estado }
let proyectoActual = null;   // id del proyecto abierto en el detalle, donde ae asignan las tareas
let editando = false;        // true cuando se está editando un proyecto
const ESTADOS = ["Pendiente", "En proceso", "Completada"];

/* ---------- UTILIDADES ---------- */
function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function esc(texto) { // evita que lo escrito por el usuario rompa el HTML
  const d = document.createElement("div");
  d.textContent = texto || "";
  return d.innerHTML;
}

function formatearFecha(f) { // "2026-12-31" -> "31/12/2026"
  if (!f) return "";
  const [a, m, d] = f.split("-");
  return d + "/" + m + "/" + a;
}

function hoy() {
  return new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD
}

function mostrarVista(nombre) {
  document.querySelectorAll(".vista").forEach(v => v.classList.remove("visible"));
  document.getElementById("vista-" + nombre).classList.add("visible");
  document.querySelectorAll("nav button").forEach(b =>
    b.classList.toggle("activa", b.dataset.vista === nombre));

  if (nombre === "panel") renderPanel();
  if (nombre === "proyectos") renderProyectos();
  if (nombre === "crear") {
    if (editando) editando = false;      // ya viene llenado desde "Editar"
    else prepararFormulario(null);
  }
  if (nombre === "detalle") renderDetalle();
  if (nombre === "tareas") renderMisTareas();
}

/* ==========================================================
   MÓDULO 1: PANEL PRINCIPAL (RF-12)
   ========================================================== */
function renderPanel() {
  const cuenta = estado => tareas.filter(t => t.estado === estado).length;
  document.getElementById("res-proyectos").textContent = proyectos.length;
  document.getElementById("res-pendiente").textContent = cuenta("Pendiente");
  document.getElementById("res-proceso").textContent = cuenta("En proceso");
  document.getElementById("res-completada").textContent = cuenta("Completada");
}

/* ==========================================================
   MÓDULO 2: PROYECTOS (RF-01 a RF-04, RF-11)
   ========================================================== */
function renderProyectos() {
  const texto = document.getElementById("buscar-proyecto").value.trim().toLowerCase();
  const lista = document.getElementById("lista-proyectos");
  const filtrados = proyectos.filter(p => p.nombre.toLowerCase().includes(texto));

  if (filtrados.length === 0) {
    lista.innerHTML = '<p class="vacio">No hay proyectos para mostrar. Crea uno desde "Crear proyecto".</p>';
    return;
  }
  lista.innerHTML = filtrados.map(p => {
    const nTareas = tareas.filter(t => t.proyectoId === p.id).length;
    return `<article class="item">
      <h4>${esc(p.nombre)}</h4>
      <p>${esc(p.descripcion)}</p>
      <p>Entrega: ${formatearFecha(p.fecha)} · Tareas: ${nTareas}</p>
      <div class="acciones">
        <button data-accion="ver" data-id="${p.id}">Asignar tareas</button>
        <button data-accion="editar" data-id="${p.id}">Editar</button>
        <button data-accion="eliminar" data-id="${p.id}" class="peligro">Eliminar</button>
      </div>
    </article>`;
  }).join("");
}

function prepararFormulario(proyecto) {
  document.getElementById("form-proyecto").reset();
  document.getElementById("error-proyecto").textContent = "";
  document.getElementById("proyecto-id").value = proyecto ? proyecto.id : "";
  document.getElementById("titulo-form-proyecto").textContent = proyecto ? "Editar proyecto" : "Crear proyecto";
  if (proyecto) {
    document.getElementById("proyecto-nombre").value = proyecto.nombre;
    document.getElementById("proyecto-descripcion").value = proyecto.descripcion;
    document.getElementById("proyecto-fecha").value = proyecto.fecha;
  }
}

function guardarProyecto() {
  const id = document.getElementById("proyecto-id").value;
  const nombre = document.getElementById("proyecto-nombre").value.trim();
  const descripcion = document.getElementById("proyecto-descripcion").value.trim();
  const fecha = document.getElementById("proyecto-fecha").value;
  const error = document.getElementById("error-proyecto");

  if (nombre === "") { error.textContent = "Escribe el nombre del proyecto."; return; }  // RN-01
  if (fecha === "") { error.textContent = "Selecciona la fecha de entrega."; return; }   // RN-02

  if (id) {
    const p = proyectos.find(x => x.id === id);
    p.nombre = nombre;
    p.descripcion = descripcion;
    p.fecha = fecha;
  } else {
    proyectos.push({ id: nuevoId(), nombre, descripcion, fecha });
  }
  mostrarVista("proyectos");
}

function eliminarProyecto(id) {
  if (!confirm("¿Eliminar este proyecto y todas sus tareas?")) return;
  proyectos = proyectos.filter(p => p.id !== id);
  tareas = tareas.filter(t => t.proyectoId !== id);   // RN-08
  renderProyectos();
}

function renderDetalle() {
  const p = proyectos.find(x => x.id === proyectoActual);
  if (!p) { mostrarVista("proyectos"); return; }
  document.getElementById("info-proyecto").innerHTML =
    `<h2>${esc(p.nombre)}</h2>
     <p>${esc(p.descripcion)}</p>
     <p><strong>Entrega:</strong> ${formatearFecha(p.fecha)}</p>`;
  document.getElementById("form-tarea").reset();
  document.getElementById("error-tarea").textContent = "";
  renderTareasProyecto();
}

/* ==========================================================
   MÓDULO 3: TAREAS (RF-05 a RF-10)
   ========================================================== */
function htmlTarea(t, mostrarProyecto) {
  const proyecto = proyectos.find(p => p.id === t.proyectoId);
  const vencida = t.estado !== "Completada" && t.fecha < hoy();
  const opciones = ESTADOS.map(e =>
    `<option value="${e}" ${e === t.estado ? "selected" : ""}>${e}</option>`).join("");
  return `<article class="item">
    <h4>${esc(t.nombre)} <span class="etiqueta ${t.estado.replace(" ", "-")}">${t.estado}</span></h4>
    ${mostrarProyecto && proyecto ? `<p>Proyecto: ${esc(proyecto.nombre)}</p>` : ""}
    <p>${esc(t.descripcion)}</p>
    <p>Responsable: ${esc(t.responsable)}</p>
    <p class="${vencida ? "vencida" : ""}">Entrega: ${formatearFecha(t.fecha)}${vencida ? " (vencida)" : ""}</p>
    <div class="acciones">
      <label for="estado-${t.id}" class="sr">Estado</label>
      <select id="estado-${t.id}" data-accion="estado" data-id="${t.id}">${opciones}</select>
      <button data-accion="eliminar-tarea" data-id="${t.id}" class="peligro">Eliminar</button>
    </div>
  </article>`;
}

function renderTareasProyecto() {
  const lista = document.getElementById("lista-tareas-proyecto");
  const delProyecto = tareas.filter(t => t.proyectoId === proyectoActual);
  lista.innerHTML = delProyecto.length
    ? delProyecto.map(t => htmlTarea(t, false)).join("")
    : '<p class="vacio">Este proyecto aún no tiene tareas.</p>';
}

function renderMisTareas() {
  const filtro = document.getElementById("filtro-estado").value;
  const lista = document.getElementById("lista-mis-tareas");
  const filtradas = tareas.filter(t => filtro === "Todas" || t.estado === filtro);
  lista.innerHTML = filtradas.length
    ? filtradas.map(t => htmlTarea(t, true)).join("")
    : '<p class="vacio">No hay tareas con ese estado.</p>';
}

function agregarTarea() {
  const nombre = document.getElementById("tarea-nombre").value.trim();
  const descripcion = document.getElementById("tarea-descripcion").value.trim();
  const responsable = document.getElementById("tarea-responsable").value.trim();
  const fecha = document.getElementById("tarea-fecha").value;
  const error = document.getElementById("error-tarea");

  if (!proyectos.some(p => p.id === proyectoActual)) { error.textContent = "Selecciona un proyecto."; return; }  // RN-03
  if (nombre === "") { error.textContent = "Escribe el nombre de la tarea."; return; }       // RN-04
  if (responsable === "") { error.textContent = "Indica quién es el responsable."; return; } // RN-04
  if (fecha === "") { error.textContent = "Selecciona la fecha de entrega."; return; }       // RN-05

  tareas.push({
    id: nuevoId(),
    proyectoId: proyectoActual,
    nombre, descripcion, responsable, fecha,
    estado: "Pendiente"                                                                       // RN-06
  });
  document.getElementById("form-tarea").reset();
  error.textContent = "";
  renderTareasProyecto();
}

function manejarTarea(e) { // cambiar estado o eliminar (sirve para las dos listas)
  const el = e.target.closest("[data-accion]");
  if (!el) return;
  const tarea = tareas.find(t => t.id === el.dataset.id);
  if (!tarea) return;

  if (el.dataset.accion === "estado" && e.type === "change") {
    if (ESTADOS.includes(el.value)) tarea.estado = el.value;       // RN-07
  } else if (el.dataset.accion === "eliminar-tarea" && e.type === "click") {
    if (!confirm("¿Eliminar esta tarea?")) return;
    tareas = tareas.filter(t => t.id !== tarea.id);
  } else {
    return;
  }
  renderTareasProyecto();
  renderMisTareas();
}

/* ==========================================================
   ARRANQUE: conectar botones y formularios
   ========================================================== */
document.querySelectorAll("nav button").forEach(b =>
  b.addEventListener("click", () => mostrarVista(b.dataset.vista)));

// Proyectos
document.getElementById("form-proyecto").addEventListener("submit", e => {
  e.preventDefault();
  guardarProyecto();
});
document.getElementById("btn-cancelar-proyecto").addEventListener("click", () => mostrarVista("proyectos"));
document.getElementById("buscar-proyecto").addEventListener("input", renderProyectos);
document.getElementById("btn-volver").addEventListener("click", () => mostrarVista("proyectos"));
document.getElementById("lista-proyectos").addEventListener("click", e => {
  const boton = e.target.closest("button");
  if (!boton) return;
  const id = boton.dataset.id;
  if (boton.dataset.accion === "ver") {
    proyectoActual = id;
    mostrarVista("detalle");
  }
  if (boton.dataset.accion === "eliminar") eliminarProyecto(id);
  if (boton.dataset.accion === "editar") {
    prepararFormulario(proyectos.find(p => p.id === id));
    editando = true;
    mostrarVista("crear");
  }
});

// Tareas
document.getElementById("form-tarea").addEventListener("submit", e => {
  e.preventDefault();
  agregarTarea();
});
document.getElementById("filtro-estado").addEventListener("change", renderMisTareas);
["lista-tareas-proyecto", "lista-mis-tareas"].forEach(id => {
  const lista = document.getElementById(id);
  lista.addEventListener("change", manejarTarea);
  lista.addEventListener("click", manejarTarea);
});

// Pantalla inicial
mostrarVista("panel");