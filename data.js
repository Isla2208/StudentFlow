"use strict";
// Datos iniciales (se guardan luego en localStorage). Las materias conservan el formato de Clase 5.
const SEED = {
  materias: [
    [1, 1, "Algoritmos", "ALG-101", "#63C66D", 4, true],
    [2, 1, "Inteligencia Artificial", "IA-202", "#74A7F7", 3, true],
    [3, 1, "Bases de Datos", "BD-203", "#A689F5", 3, true],
    [4, 1, "Desarrollo Web", "WEB-204", "#FFA33A", 4, true],
    [5, 1, "Matematicas Discretas", "MAT-205", "#F5629D", 3, true]
  ].map(([id, usuarioId, nombre, codigo, color, creditos, activa]) => ({ id, usuarioId, nombre, codigo, color, creditos, activa })),
  tareas: [
    [1, 1, "Leer capitulo 5", "Lectura base sobre arboles binarios.", "2026-08-19", "20:00", "baja", "entregada", 100],
    [2, 1, "Tarea 2 - Estructuras de datos", "Resolver ejercicios de listas, pilas y colas.", "2026-08-20", "23:00", "alta", "en_progreso", 56],
    [3, 2, "Ensayo: Inteligencia Artificial", "Redactar ensayo corto sobre sesgos en sistemas de IA.", "2026-08-22", "18:00", "media", "pendiente", 10],
    [4, 3, "Laboratorio 4 - Normalizacion", "Aplicar 1FN, 2FN y 3FN al caso propuesto.", "2026-08-25", "22:00", "alta", "pendiente", 0],
    [5, 5, "Taller de logica proposicional", "Resolver ejercicios de tablas de verdad y equivalencias.", "2026-08-26", "20:00", "media", "pendiente", 0],
    [6, 4, "Proyecto final - Entrega 1", "Entregar el avance inicial del proyecto web.", "2026-08-28", "23:00", "alta", "en_progreso", 35]
  ].map(([id, materiaId, titulo, descripcion, fecha, hora, prioridad, estado, progreso]) => ({ id, materiaId, titulo, descripcion, fecha, hora, prioridad, estado, progreso })),
  eventos: [
    [1, 1, "Clase de Algoritmos", "Clase", "2026-08-20", "08:00", "10:00"],
    [2, 4, "Asesoria de Desarrollo Web", "Reunión", "2026-08-21", "14:00", "15:00"],
    [3, 2, "Clase de IA", "Clase", "2026-08-22", "10:00", "12:00"],
    [4, 3, "Clase de Bases de Datos", "Clase", "2026-08-24", "11:00", "13:00"],
    [5, 5, "Clase de Matematicas Discretas", "Clase", "2026-08-25", "14:00", "16:00"]
  ].map(([id, materiaId, titulo, tipo, fecha, inicio, fin]) => ({ id, materiaId, titulo, tipo, fecha, inicio, fin }))
};
