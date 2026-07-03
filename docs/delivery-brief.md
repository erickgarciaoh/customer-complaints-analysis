# Fase 5 — Brief de delivery (data-story HTML)

Mapeo historia→visual y layout para el data-story de Fase 6. Diseño derivado del
design system de marca (`personal-brand-design` v2.0), no inventado. Regla rectora:
**anti-bloatware — un punto por gráfico, el resto se recorta.**

## Formato y arco narrativo

**Formato**: data-story editorial de scroll vertical, una sola página HTML
autocontenida (GitHub Pages desde `/docs`). No es un dashboard con filtros: es una
narrativa lineal con ~9 gráficos, cada uno haciendo una afirmación.

**Tesis transversal** (lo que amarra las 5 preguntas):
> La ola de quejas de 2021 llegó por Web y tensó la capacidad de respuesta del
> banco; el dinero se concentra donde el banco reconoce culpa transaccional.

**Arco** (Hero → 5 actos → Coda):

| Sección | Beat narrativo | Pregunta |
|---|---|---|
| Hero | El caso: 62.516 quejas CFPB sobre BofA, 2017–2023 | — |
| Acto I | El crecimiento es real (~+65%), pero reciente y enteramente Web | Q1 |
| Acto II | La "temporada de julio" no existe — era artefacto de borde | Q2 |
| Acto III | El volumen no es el dolor | Q3 |
| Acto IV | Qué queja tiene precio (modelo de propensión) | Q4 |
| Acto V | Las respuestas tardías son de 2021, no de un producto | Q5 |
| Coda | Síntesis + método + límites (sesgo de selección, un solo banco) | — |

## Decisiones globales de diseño (tokens de marca)

- **Modo**: light-first (canvas cálido `#E7E5E0` / superficies `canvas-50`). Regla
  de marca: light = contenido público. Dark mode = diferido a backlog (toggle
  aditivo, no bloquea el entregable).
- **Tipografía**: Cormorant Garamond (display de titulares de acto), Barlow
  (cuerpo/UI), Barlow Thin (métricas KPI, `metric-xl/lg`), JetBrains Mono (el bloque
  SQL/metodología). Vía Google Fonts pero **auto-hospedadas o con fallback** para que
  Pages sea autocontenido.
- **Layout**: grid HTML de marca — 12 col, gap 24px, max-width 1280px centrado.
  Prosa a ancho de lectura (~680px); gráficos a ancho completo de columna. Ritmo
  vertical `space-20` (80px) entre actos.
- **Cards/charts**: `chart-container` light (bg `canvas-50`, border `canvas-300`,
  radius-md). KPI tiles del hero = `kpi-card` con `metric-lg` thin.
- **Densidad**: `comfortable` (documento público, táctil).
- **Motion**: entrada de series escalonada 40ms/serie; respeto a
  `prefers-reduced-motion`.

## Estrategia de color (validada con el script de la skill)

El validador **rechazó** la paleta categórica de marca como rotación de 7 vías
(4 colores bajo piso de croma; par adyacente rosa↔teal ΔE 8.2 en banda CVD; sage
contraste 2.44). Decisión en consecuencia:

- **Default = emphasis pattern de marca**: todo en un neutro apagado
  (`canvas-400`/`ink-500`) + **un ámbar focal `#C27C35`** para el dato que importa.
  Un hue vs neutro → sin problema CVD. Es la jugada firma del sistema y encaja con
  "un punto por gráfico".
- **Cuando haya que distinguir categorías** (mix de canal): máximo 2–3 slots
  no-adyacentes (`data-1` slate `#4A7FA5`, `data-7` clay `#9C6B4E`) **siempre con
  etiqueta directa** (encoding secundario que el validador exige en banda de piso).
- **Diverging** (crecimiento +/−, Acto I): par semántico error-rojo ↔ success-verde
  con gris medio; el signo ya está en la dirección de la barra (posición), color
  redundante → CVD-seguro.
- **Sequential** (heatmap, Acto III): rampa de marca `canvas→ink` ámbar, un hue
  monótono → pasa por construcción.
- Ámbar es **reservado**: solo emphasis, nunca decorativo (regla de marca).

## Mapeo gráfico por sección

Cada gráfico: tipo elegido desde la pregunta (guía dataviz), fuente JSON, y "el punto".

### Hero
- **KPI row** (`kpi-card` ×5): 62.516 quejas · 6,3 años · **+65%** crecimiento real ·
  **24%** reciben dinero · **3,9%** fuera de plazo. Sin gráfico; números thin grandes.

### Acto I — Q1 (3 gráficos)
- **1a. Línea de tendencia mensual** — `q1_monthly_trend.json`. Serie única ámbar
  (emphasis). Anotación de la ventana comparable. *Punto: el alza es reciente (2021+).*
- **1b. Barra apilada por año, Web vs resto** — `q1_channel_by_year.json` colapsado a
  2 series (Web ámbar emphasis / resto neutro). *Punto: todo el crecimiento neto es Web; no-web plano.*
- **1c. Barra divergente de crecimiento por producto 2018→2022** — derivado de
  `q1_product_by_year.json` (Δ). Verde crece / rojo cae; mortgage negativo.
  *Punto: crecen checking/tarjetas/credit-reporting; mortgage cae.*
- **Callout de corrección**: el "+140%" → +65% (comparaba 8 meses de 2017 vs 2022).

### Acto II — Q2 (1 gráfico)
- **2. Barra del índice estacional (años completos)** — `q2_seasonality.json`, con
  línea base en 100 y la barra de julio en ámbar. El pico crudo de julio (6.474) se
  muestra como "fantasma" tachado. *Punto: julio = 100.6 (promedio); no hay temporada.*

### Acto III — Q3 (2 gráficos)
- **3a. Scatter volumen × tasa sin-relief** — `q3_product_resolution.json`
  (x=`n_closed`, y=`no_relief_pct`, etiqueta=producto). Ámbar en el peor cuadrante.
  *Punto directo: volumen ≠ dolor (checking abajo-derecha; debt collection arriba-izquierda).*
- **3b. Heatmap producto × issue (no_relief_pct)** — `q3_product_issue_resolution.json`,
  rampa sequential; celdas `small_sample` en gris. *Punto: los bolsones de dolor concretos.*

### Acto IV — Q4 (1 gráfico + apoyo)
- **4a. Forest plot de odds ratios** — `q4_odds_ratios.json`. Dot + whiskers IC95,
  línea de referencia en OR=1 (baseline checking); niveles no fiables ocultos/grises.
  Ámbar en los extremos (credit reporting, debt collection). *Punto: vs checking, todo paga menos.*
- **4b. Barra de apoyo, monetary% por canal** — `q4_monetary_by_channel.json`.
  *Punto: Referral paga más que Web.*

### Acto V — Q5 (2 gráficos)
- **5a. Barra untimely por año con banda de Wilson** — `q5_untimely_by_year.json`.
  Barra 2021 en ámbar. *Punto: el pico de 10,98% en 2021 es operativo/temporal.*
- **5b. Barra untimely por producto con whiskers de Wilson** — `q5_untimely_by_product.json`,
  ordenada; student loan con IC ancho visible. *Punto: producto es secundario, y el rigor de los IC.*

### Coda
- Síntesis de la tesis + **nota de método** en bloque mono (star schema SQL, modelo
  logístico, IC de Wilson) + **límites** (solo quejas escaladas a CFPB = sesgo de
  selección; un solo banco; sin texto libre; 2021 anómalo).
- Footer: autor (wordmark EG), fuente (CFPB pública), stack, link GitHub.

## Inventario anti-bloatware
9 gráficos + 1 fila KPI para 5 preguntas. Sin pie, sin dual-axis, sin >4 categóricos,
sin gráfico sin afirmación. Cada JSON de `docs/data/` se consume ≥1 vez; ninguno sobra.

## Diferido (backlog de delivery)
- Dark mode toggle (aditivo).
- Interactividad de dashboard (filtros cruzados) — es Power BI (Fase 7), no aquí.
- Mapa coroplético por estado (requiere normalización Census — backlog de análisis).

## Criterio de aprobación
**Aprobado por Erick (2026-07-02):** Acto III usa el **scatter** volumen×tasa como
gancho (+ heatmap secundario); Fase 6 aplica además la skill `/impeccable` al diseño.
Este brief cierra la Fase 5. La Fase 6 construye exactamente este
mapa; ninguna decisión de contenido nueva en build (solo implementación + validación
de paleta en cada chart + QA visual con Playwright).
