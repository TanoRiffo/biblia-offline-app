# Biblia Offline — Lector Bíblico Multi-Versión y Suite de Estudio

Aplicación móvil **100% offline** desarrollada en **React Native, Expo y TypeScript**, respaldada por una arquitectura dual de bases de datos **SQLite** y un pipeline ETL propio en **Node.js** para compilar, normalizar e indexar múltiples traducciones bíblicas.

![React Native](https://img.shields.io/badge/React_Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Offline_DB-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ETL_Pipeline-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)

---

## Probar la Aplicación

* **Descargar APK para Android (v1.0.0):** [Descargar BibliaApp-v1.0.0.apk](https://github.com/TanoRiffo/biblia-offline-app/releases/latest/download/BibliaApp-v1.0.0.apk)
* **Probar en Emulador Web (sin instalar):** [Abrir Demo en Appetize.io](https://appetize.io/app/b_2vd3bao6qhw2g34okvhhnxeidm)

---

## Características Principales

* **Funcionamiento 100% Offline:** Todas las traducciones, subtítulos de sección y herramientas de estudio operan sin conexión a internet con tiempos de respuesta inmediatos.
* **5 Traducciones Integradas:** Incluye **NVI** (Nueva Versión Internacional), **NTV** (Nueva Traducción Viviente), **RVA2015** (Reina-Valera Actualizada), **VBL** (Versión Biblia Libre) y **RV1909** (Reina-Valera 1909).
* **Sistema de Títulos Universales:** Las versiones con títulos editoriales propios muestran sus encabezados nativos, mientras que las versiones históricas sin subtítulos heredan automáticamente un catálogo universal sincronizado por pasaje.
* **Herramientas de Estudio Personal:**
  * **Resaltado tipo marcador:** Subrayado/resaltado en tiempo real con paleta de colores personalizable y contraste adaptado a modo claro/oscuro.
  * **Notas por versículo:** Creación y edición de apuntes vinculados a cada cita bíblica.
  * **Colecciones temáticas:** Organización de versículos en carpetas personalizadas para preparación de estudios o sermones.
* **Buscador Avanzado:** Búsqueda por palabra clave filtrable por Antiguo o Nuevo Testamento, más un índice de consulta rápida por temas.
* **Estadísticas y Versículo del Día:** Seguimiento diario/semanal/mensual/anual de capítulos leídos, tiempo de lectura y selección determinística diaria del versículo en $O(1)$.
* **Motor de Temas Dinámicos:** 7 paletas visuales (incluyendo modo oscuro puro con alto contraste) y ajuste dinámico de tipografía.

---

## Arquitectura del Sistema

El proyecto separa estrictamente los datos inmutables de las Escrituras (`biblia.db`) de los datos generados por el usuario (`user_data.db`). Esto permite actualizar traducciones o el esquema de la base bíblica sin comprometer nunca los favoritos, notas ni carpetas almacenadas en el dispositivo.

```mermaid
flowchart LR
    subgraph ETL["1. Pipeline de Compilación (Bible-Builder)"]
        SRC["Fuentes USFM / JSON / HTML"] --> BUILDER["build-db.js"]
        UNIV["universal-headings.json"] <--> BUILDER
        BUILDER --> META["bibliaMeta.ts"]
    end

    subgraph DB["2. Persistencia SQLite"]
        DB1[("biblia.db<br/>(Solo Lectura + Índices)")]
        DB2[("user_data.db<br/>(Favoritos, Notas, Carpetas)")]
    end

    subgraph APP["3. Cliente Móvil (BibliaApp)"]
        CTX["Context API (Settings & Reader)"]
        SCREENS["Inicio · Lector · Buscador · Guardados · Ajustes"]
        CTX --> SCREENS
    end

    BUILDER --> DB1
    META --> DB1
    DB1 <--> CTX
    DB2 <--> CTX
