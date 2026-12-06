"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = "studentflow.v1";
let db; try { db = JSON.parse(localStorage.getItem(KEY)); } catch { }
db = db || structuredClone(SEED);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { } };
const nid = a => Math.max(0, ...a.map(x => x.id)) + 1;
const mat = id => db.materias.find(m => m.id === id) || { nombre: "—", color: "#94a3b8" };
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fecha = d => { const [y, m, x] = d.split("-"); return `${+x}/${+m}/${y}`; };
const corta = d => { const [, m, x] = d.split("-"); return `${+x} de ${MES[m - 1]}`; };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ESTADO = { pendiente: "Pendiente", en_progreso: "En Progreso", entregada: "Entregada" };
const hoy = () => new Date().toISOString().slice(0, 10);
let route = "dashboard", Q = "", ST = "";

/* ---------- Entidades y formularios ---------- */
const MO = () => db.materias.map(m => [m.id, m.nombre]);
const ENT = {
  materia: { col: "materias", nw: "Nueva materia", ed: "Editar materia", del: "esta materia y sus tareas y eventos",
    blank: () => ({ nombre: "", codigo: "", color: "#63c66d", creditos: 3, activa: true, usuarioId: 1 }),
    f: () => [{ n: "nombre", l: "Nombre de la materia", r: 1 }, { n: "codigo", l: "Código", r: 1 }, { n: "color", l: "Color", t: "color" }, { n: "creditos", l: "Créditos", t: "number", x: 'min="1" max="10"' }] },
  tarea: { col: "tareas", nw: "Nueva tarea", ed: "Editar tarea", del: "esta tarea",
    blank: () => ({ titulo: "", materiaId: db.materias[0]?.id, descripcion: "", fecha: "", hora: "23:00", prioridad: "media", estado: "pendiente", progreso: 0 }),
    f: () => [{ n: "titulo", l: "Título", r: 1 }, { n: "materiaId", l: "Materia", t: "select", o: MO() }, { n: "fecha", l: "Fecha de entrega", t: "date", r: 1 }, { n: "hora", l: "Hora", t: "time" },
      { n: "prioridad", l: "Prioridad", t: "select", o: [["alta", "Alta"], ["media", "Media"], ["baja", "Baja"]] }, { n: "estado", l: "Estado", t: "select", o: Object.entries(ESTADO) },
      { n: "progreso", l: "Avance (%)", t: "number", x: 'min="0" max="100"' }, { n: "descripcion", l: "Descripción", t: "textarea" }] },
  evento: { col: "eventos", nw: "Nuevo evento", ed: "Editar evento", del: "este evento",
    blank: () => ({ titulo: "", materiaId: db.materias[0]?.id, tipo: "Clase", fecha: "", inicio: "08:00", fin: "10:00" }),
    f: () => [{ n: "titulo", l: "Título", r: 1 }, { n: "materiaId", l: "Materia", t: "select", o: MO() }, { n: "tipo", l: "Tipo", t: "select", o: ["Clase", "Reunión", "Estudio"].map(x => [x, x]) },
      { n: "fecha", l: "Fecha", t: "date", r: 1 }, { n: "inicio", l: "Inicio", t: "time" }, { n: "fin", l: "Fin", t: "time" }] }
};

function form(title, fields, vals, ok) {
  const d = $("#dlg");
  d.innerHTML = `<form class="dform"><h3>${title}</h3>${fields.map(f => `<label>${f.l}${
    f.t === "select" ? `<select name="${f.n}">${f.o.map(([v, l]) => `<option value="${esc(v)}" ${String(vals[f.n]) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`
    : f.t === "textarea" ? `<textarea name="${f.n}" rows="3">${esc(vals[f.n])}</textarea>`
    : `<input name="${f.n}" type="${f.t || "text"}" value="${esc(vals[f.n])}" ${f.r ? "required" : ""} ${f.x || ""}>`}</label>`).join("")}
    <div class="fact"><button type="button" class="btn ghost" id="cx">Cancelar</button><button class="btn">Guardar</button></div></form>`;
  d.showModal();
  $("#cx").onclick = () => d.close();
  $("form", d).onsubmit = e => { e.preventDefault(); ok(Object.fromEntries(new FormData(e.target))); d.close(); };
}

function upsert(k, id, v) {
  const col = db[ENT[k].col];
  ["materiaId", "progreso", "creditos"].forEach(n => { if (n in v) v[n] = Number(v[n]); });
  if (k === "tarea" && v.estado === "entregada") v.progreso = 100;
  if (id) Object.assign(col.find(x => x.id === id), v); else col.push({ ...ENT[k].blank(), ...v, id: nid(col) });
  save(); refresh();
}

/* ---------- Vistas ---------- */
const head = (t, s, k) => `<div class="ph"><div><h1>${t}</h1><p>${s}</p></div><button class="btn" data-a="new" data-e="${k.k}">${k.l}</button></div>`;

const V = {
  dashboard: {
    ph: "Buscar tareas o eventos…",
    render() {
      const n = e => db.tareas.filter(t => t.estado === e).length, h = hoy(), q = Q.toLowerCase();
      const stats = [["Tareas pendientes", n("pendiente"), "Por completar"], ["En progreso", n("en_progreso"), "Con avance registrado"],
        ["Materias activas", db.materias.length, "Este semestre"], ["Eventos próximos", db.eventos.filter(e => e.fecha >= h).length, "Clases y actividades"]];
      const items = [...db.tareas.filter(t => t.estado !== "entregada").map(t => ({ k: "Tarea", ...t })),
        ...db.eventos.filter(e => e.fecha >= h).map(e => ({ k: "Evento", ...e }))]
        .filter(i => i.titulo.toLowerCase().includes(q)).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 6);
      const prog = db.materias.map(m => { const ts = db.tareas.filter(t => t.materiaId === m.id);
        const p = ts.length ? Math.round(ts.reduce((s, t) => s + t.progreso, 0) / ts.length) : 0;
        return `<div class="pg"><div><b>${esc(m.nombre)}</b><span>${p}%</span></div><div class="track"><i style="width:${p}%;background:${m.color}"></i></div></div>`; }).join("");
      return head("¡Hola, Estudiante!", "Este es el panorama de tu vida académica.", { k: "tarea", l: "+ Nueva tarea" }) +
        `<div class="stats">${stats.map(([a, b, c]) => `<div class="card stat"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join("")}</div>
        <div class="grid2"><section class="card"><div class="ch"><h2>Próximas entregas y eventos</h2><a href="#calendario">Ver calendario</a></div>
        ${items.map(i => `<div class="item"><span class="bar" style="background:${mat(i.materiaId).color}"></span><div><b>${esc(i.titulo)}</b><small>${i.k} · ${esc(mat(i.materiaId).nombre)} · ${corta(i.fecha)}</small></div>${i.prioridad ? `<span class="pill ${i.prioridad}">${i.prioridad}</span>` : ""}</div>`).join("") || '<div class="empty">Sin entregas ni eventos próximos</div>'}</section>
        <section class="card"><div class="ch"><h2>Progreso por materia</h2><a href="#materias">Ver materias</a></div>${prog}</section></div>`;
    }
  },
  materias: {
    ph: "Buscar tareas, materias o eventos…", burger: 1,
    render() {
      return `<div class="dashed">${head("Materias", "Organiza tus asignaturas y asígnales un color.", { k: "materia", l: "+ Nueva materia" })}
        <section class="card"><div class="ch"><h2>Listado de materias</h2><input class="field" id="mq" type="search" placeholder="Buscar materia…" style="width:293px;height:32px;border-radius:16px"></div>
        <div class="mrow th"><span>Materia</span><span>Código</span><span>Color</span><span>Acciones</span></div><div id="list">${this.list()}</div></section></div>`;
    },
    list() {
      const q = Q.toLowerCase();
      return db.materias.filter(m => (m.nombre + m.codigo).toLowerCase().includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map(m => `<div class="mrow"><div class="mn"><i class="dot" style="background:${m.color}"></i>${esc(m.nombre)}</div><span>${esc(m.codigo)}</span><span><i class="dot" style="background:${m.color}"></i></span>
        <div class="acts"><button class="ib" data-a="edit" data-e="materia" data-id="${m.id}" aria-label="Editar">✎</button><button class="ib del" data-a="del" data-e="materia" data-id="${m.id}" aria-label="Eliminar">🗑</button></div></div>`).join("") || '<div class="empty">No se encontraron materias</div>';
    }
  },
  tareas: {
    ph: "Buscar una tarea…",
    render() {
      return head("Tareas", "Planifica, actualiza y completa tus entregas.", { k: "tarea", l: "+ Nueva tarea" }) +
        `<section class="card"><div class="ch"><h2>Listado de tareas</h2><select class="field" id="fst" style="height:56px;border-radius:14px"><option value="">Todos los estados</option>${Object.entries(ESTADO).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></div><div id="list">${this.list()}</div></section>`;
    },
    list() {
      const q = Q.toLowerCase();
      return db.tareas.filter(t => (!ST || t.estado === ST) && t.titulo.toLowerCase().includes(q)).sort((a, b) => a.fecha.localeCompare(b.fecha))
        .map(t => { const m = mat(t.materiaId); return `<div class="trow"><button class="radio ${t.estado === "entregada" ? "on" : ""}" style="--c:${m.color}" data-a="toggle" data-id="${t.id}" aria-label="Marcar entregada"></button>
        <div class="tb"><b>${esc(t.titulo)}</b><small>${esc(m.nombre)} · Entrega: ${fecha(t.fecha)}</small><p>${esc(t.descripcion)}</p></div>
        <div class="tr"><span class="pill ${t.estado}">${ESTADO[t.estado]}</span><button class="lk" data-a="edit" data-e="tarea" data-id="${t.id}">Editar</button><button class="lk red" data-a="del" data-e="tarea" data-id="${t.id}">Eliminar</button></div></div>`; }).join("") || '<div class="empty">No hay tareas</div>';
    }
  },
  calendario: {
    render() {
      const all = [...db.eventos.map(e => ({ ...e, ev: 1, h: e.inicio })), ...db.tareas.filter(t => t.estado !== "entregada").map(t => ({ ...t, tipo: "Entrega", h: t.hora }))]
        .sort((a, b) => (a.fecha + a.h).localeCompare(b.fecha + b.h));
      return head("Calendario", "Consulta y organiza tus actividades académicas.", { k: "evento", l: "+ Nuevo evento" }) +
        `<section class="card"><div class="ch"><h2>Agenda</h2><span class="cnt">${all.length} actividades</span></div>
        ${all.map(a => `<div class="item"><span class="bar" style="background:${mat(a.materiaId).color}"></span><div><b>${esc(a.titulo)}</b><small>${esc(mat(a.materiaId).nombre)} · ${fecha(a.fecha)} · ${a.ev ? `${a.inicio}–${a.fin}` : a.hora}</small></div>
        <span class="pill">${esc(a.tipo)}</span>${a.ev ? `<button class="sb" data-a="edit" data-e="evento" data-id="${a.id}">Editar</button><button class="sb" data-a="del" data-e="evento" data-id="${a.id}">Eliminar</button>` : ""}</div>`).join("") || '<div class="empty">Sin actividades</div>'}</section>`;
    }
  }
};

/* ---------- Navegación y eventos ---------- */
const main = $("#main");
function go() {
  const r = location.hash.slice(1); route = V[r] ? r : "dashboard"; Q = ""; ST = "";
  const v = V[route];
  $$(".nl").forEach(a => a.classList.toggle("on", a.dataset.r === route));
  $("#extra").innerHTML = route === "materias" ? '<div class="info"><b>Cada materia tendrá un color</b><p>Ese color identificará tareas, bloques de estudio y eventos dentro de StudentFlow.</p></div>' : "";
  $("#top").innerHTML = `<span class="logo">SF</span><div class="hb"><b>StudentFlow</b><small>Gestor de vida académica</small></div>${v.burger ? '<button id="burger" aria-label="Menú">☰</button>' : ""}
    ${v.ph ? `<input class="gs" id="gq" type="search" placeholder="${v.ph}">` : ""}<div class="user"><span class="av">E</span><span>Estudiante</span></div>`;
  document.body.classList.remove("nav"); main.innerHTML = v.render(); scrollTo(0, 0);
}
function refresh() { const l = $("#list"); l ? (l.innerHTML = V[route].list()) : (main.innerHTML = V[route].render()); }

addEventListener("hashchange", go);
document.addEventListener("input", e => { if (e.target.matches("#gq,#mq")) { Q = e.target.value; refresh(); } });
document.addEventListener("change", e => { if (e.target.id === "fst") { ST = e.target.value; refresh(); } });
document.addEventListener("click", ev => {
  if (ev.target.closest("#burger")) return document.body.classList.toggle("nav");
  const b = ev.target.closest("[data-a]"); if (!b) return;
  const { a, e: k, id: i } = b.dataset, id = +i, E = ENT[k];
  if (a === "new") { if (k !== "materia" && !db.materias.length) return alert("Primero crea una materia."); form(E.nw, E.f(), E.blank(), v => upsert(k, 0, v)); }
  if (a === "edit") form(E.ed, E.f(), db[E.col].find(x => x.id === id), v => upsert(k, id, v));
  if (a === "del" && confirm(`¿Eliminar ${E.del}?`)) {
    db[E.col] = db[E.col].filter(x => x.id !== id);
    if (k === "materia") { db.tareas = db.tareas.filter(t => t.materiaId !== id); db.eventos = db.eventos.filter(e => e.materiaId !== id); }
    save(); refresh();
  }
  if (a === "toggle") { const t = db.tareas.find(x => x.id === id); const d = t.estado === "entregada"; t.estado = d ? "pendiente" : "entregada"; t.progreso = d ? 0 : 100; save(); refresh(); }
});
go();
