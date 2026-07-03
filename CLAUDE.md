# customer-complaints-analysis

## Objetivo
<!-- Una o dos líneas: qué análisis y para quién (portfolio + reclutadores). -->

## Método
Pipeline SQL-céntrico construido con loops agénticos: ejecutar SQL real contra la BDD → leer el resultado/error → corregir. Cada fase = un commit. No codear sin plan acordado (regla anti-abandono); no reiniciar ni cambiar de rumbo sin decisión explícita de Erick. Idea nueva a mitad de camino → clasificar (ahora / backlog / descarte) antes de tocar nada.

Primer paso de cualquier sesión de trabajo: verificar que el MCP de SQL responde con un `list_databases` (mostrará master/tempdb/model/msdb aunque no haya BDD de usuario). Sin esa herramienta el loop no cierra el ciclo.

## Plan por fases
<!-- Esqueleto estándar de la metodología. Ajustar descripciones al dataset; no quitar fases sin decisión explícita. -->

| Fase | Descripción | Criterio de éxito | Estado |
|---|---|---|---|
| 0 | Setup: estructura, git, CLAUDE.md con plan | Repo versionado | Hecho |
| 1 | Ingesta: BDD del proyecto + tabla raw (todo NVARCHAR) + SP importador del/los archivo(s) de data/raw/ (loop ejecutar→corregir) | `COUNT(*)` en raw == filas del archivo (sin truncamiento) | Hecho |
| 2 | Exploración + calidad de datos: perfilar, VERIFICAR premisas contra la fuente real, fijar reglas de limpieza/ventana temporal, y PROPONER las preguntas de análisis que el dataset soporta | Doc de hallazgos; premisas confirmadas o corregidas; lista de preguntas de análisis (Fase 4) propuesta y aprobada por Erick | Hecho |
| 3 | Transformación: SPs que limpian/castean y materializan el modelo procesado (estrella ligera: fact + dims) | Tablas core pobladas; conteos cuadran con raw | Hecho |
| 4 | Análisis: una vista por pregunta de negocio en esquema `analysis`; export a JSON estático; + modelo logístico de propensión (Python) para Q4 | Cada vista responde su pregunta; JSON generados; modelo Q4 con odds ratios | Hecho |
| 5 | Diseño de delivery: mapeo historia→visual, layout (anti-bloatware) | Brief de visualización aprobado | Hecho |
| 6 | HTML data-story en docs/ (front-end primario, hosteable en GitHub Pages), aplicando el design system de marca | Página carga, charts renderizan, usa tokens de marca | Hecho |
| 7 | Power BI: modelo + DAX + reporte PBIR + tema derivado de los tokens de marca + captura (capa aditiva) | Reporte abre y renderiza con el theme de marca; captura en powerbi/captures | Hecho |
| 8 | Landing/repo: README de portfolio + deploy a GitHub Pages | Data-story en vivo accesible por URL | Pendiente |

Regla de corte anti-abandono: las fases 1→6 forman una pieza de portfolio completa y publicable por sí sola. La 7 es aditiva; si baja la energía, parar en 6 con entregable terminado, no a medias.

### Preguntas de análisis (Fase 4)
Fijadas y aprobadas por Erick en Fase 2 (2026-07-02). Detalle y evidencia: `docs/data-quality-findings.md`.
- **Q1** — ¿El crecimiento de quejas es real o artefacto de bordes de año parcial? (corrige el +140% → ~+65%; descompone efecto canal vs producto). *core*
- **Q2** — ¿Existe temporada de quejas? (myth-busting: el pico de julio es artefacto; test sobre años completos). *core*
- **Q3** — ¿Dónde pierde el banco? (matriz producto×issue por tasa de resolución desfavorable/monetary relief, con caveats de n). *core*
- **Q4** — ¿Qué queja tiene precio? (drivers de monetary relief + **modelo logístico de propensión en Python**, odds ratios). *core, aprobado en alcance*
- **Q5** — ¿Quién recibe respuestas fuera de plazo? (drivers del untimely con IC dado n chico). *core*

## Backlog (explícitamente diferido)
- Benchmark geográfico normalizado por 100k hab. (requiere población del Census; enriquecimiento externo).
- Auditoría del lag submitted→received / SLA CFPB→banco como caso de proceso (pequeño; el max 275d es Web).
- Comparativo competitivo multi-banco (base CFPB completa) y análisis de texto libre (no está en este extracto).

### Backlog de pulido (post-Fase 7, diferido 2026-07-03)
- Formato numérico en-US en el reporte Power BI (`24.104` → `24,104`, `61,5%` → `61.5%`): es un cambio de *culture* del modelo, no por-visual. El data-story HTML ya está en en-US; el PBI quedó en es.
- Scatter de la página Resolution: acortar las etiquetas de producto (columna `product_short` en el modelo) para evitar el solape leve en el clúster central. Hoy legible + hover.

## Stack
- Motor de datos único: SQL Server, instancia `XTREMUS\DB001` (Windows Auth), vía MCP `sql-mcp-server`.
- Consumo primario: HTML/JS data-story (ECharts vía CDN, sin build; hosteable en GitHub Pages desde /docs).
- Consumo aditivo: Power BI + DAX (PBIR en repo + capturas + publish-to-web manual).
- Inferencia (Fase 4, Q4): Python (pandas + statsmodels/scikit-learn) leyendo la capa procesada vía pyodbc; salida = odds ratios export a JSON.
- Versionado: git local desde Fase 0.

## Diseño (marca) — input fijo
El diseño del data-story HTML y del reporte de Power BI DEBE basarse en el design system de marca personal en `D:\Dev\Projects\personal-brand-design`. No inventar paleta, tipografía ni espaciado: derivarlos de los tokens. Fuentes canónicas:
- Spec (referencia humana): `D:\Dev\Projects\personal-brand-design\src\PERSONAL_BRAND_DESIGN.md`.
- Tokens (fuente de verdad): construir con `pnpm build:tokens` en ese repo → `outputs\css\tokens.css` (+ `tokens.dark.css`) para el HTML, y `outputs\json\tokens.flat.json` para derivar el theme JSON de Power BI.
- Assets de marca (monograma): `D:\Dev\Projects\personal-brand-design\src\brand\`.
- Aplicación: copiar/importar los tokens CSS a docs/assets/ del proyecto (no enlazar fuera del repo, para que GitHub Pages sea autocontenido); el theme de Power BI en powerbi/theme/ se deriva de los mismos tokens.

## Datos
<!-- Rellenar tras Fase 1/2. -->
- Fuente(s) canónica(s) (versionadas): `data/raw/<archivo>`. <!-- delimitador, encoding, columnas, formatos (decimal, fecha) --> 
- Importar TODO como NVARCHAR a raw primero; castear en el SP de transformación (Fase 3), no en la carga.
- Calidad (Fase 2): <!-- nulos, duplicados, rangos, PK natural, ventana temporal --> 
- Modelo objetivo (Fase 3): estrella ligera — `fact_<grano>` + `dim_*`.
- Capa de consumo (Fase 4): esquema `analysis`, una vista por historia, exportada a docs/data/*.json.

## Convenciones
- SQL en src/ numerado por orden de ejecución (01_, 02_, ...). Comentarios e identificadores en inglés.
- Una vista analítica = una pregunta de negocio. Calcular desde el fact, no hardcodear.
- Declarar supuestos del analista como hipótesis en los entregables, no como hechos. En proyecciones/forecasts, declarar límites del método (ej. "techo de planificación, no pronóstico").
- **Idioma de los entregables públicos (data-story HTML, reporte Power BI): inglés** — la audiencia de portfolio es internacional (reclutadores). Formato numérico en-US (`62,516` / `3.9%`). Los docs internos (`docs/*.md`) y las conversaciones siguen en español.
