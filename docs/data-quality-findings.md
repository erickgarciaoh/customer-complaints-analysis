# Fase 2 — Hallazgos de exploración y calidad de datos

Verificación de las premisas del `EXPLORATION.md` (producido con otro modelo)
contra la fuente real ya cargada en `raw.complaints` (62.516 filas). Toda
afirmación aquí está respaldada por una query contra la BDD, no heredada.

**Dataset**: quejas CFPB sobre Bank of America. Grano = queja. Fuente:
`data/raw/Consumer_Complaints.xlsx` (hoja `Data`).

---

## 1. Verificación de premisas

| # | Premisa de la exploración | Veredicto | Evidencia (contra `raw.complaints`) |
|---|---|---|---|
| 1 | 62.516 quejas, `Complaint ID` PK única, 0 duplicados | ✅ Confirmado | `COUNT(*)=62.516`, `COUNT(DISTINCT complaint_id)=62.516`, 0 nulos |
| 2 | 12 columnas, cardinalidades (7 canales, 51 estados, 9 productos, 46 sub-prod, 76 issues, 158 sub-issues) | ✅ Confirmado | Coinciden exactamente |
| 3 | `Sub-issue` nulo ≈17,4% estructural | ✅ Confirmado | 10.858 nulos = 17,37%. **Estructural**: 73/76 issues son todo-o-nada (35 nunca tienen sub-issue, 38 siempre, solo 3 mixtos) |
| 4 | `Sub-product` casi completo (7 nulos) | ✅ Confirmado | 7 nulos exactos |
| 5 | `Timely response?` nulo = exactamente los "In progress" (1.494) | ✅ Confirmado | 1.494 nulos ⟺ 1.494 filas "In progress". Toda categoría cerrada tiene 0 nulos. Missing estructural |
| 6 | `Company public response` casi constante (96%) → sin señal | ✅ Confirmado | 96,47% un solo valor + 3,48% nulo. **Descartable** |
| 7 | Lag submitted→received: 0 negativos, mediana 0, media 1,2, max 275, 79% mismo día | ✅ Confirmado | min 0, max 275, media 1,23, 0 negativos, 79,39% mismo día |
| 8 | Outliers de lag concentrados en canales no-web | ⚠️ Matizado | El *grueso* del lag sí es no-web (Referral media 3,30d; Phone 1,79d; Web 0,68d). Pero el **max absoluto de 275 días es Web**, no un canal lento |
| 9 | Tasas de resolución (checking monetary 32%, credit reporting 3,5%; untimely debt-collection 6,4% vs mortgage 0,2%) | ✅ Confirmado | 32,35% / 3,54%; untimely 6,44% vs 0,24% (~27×). Global: monetary 23,5%, cualquier relief 31,9%, untimely 3,94% |
| 10 | Jerarquía "los valores de Issue dependen del Product" | ⚠️ Precisión de modelado | Cierto, pero **no es un árbol estricto**: 13 issues y 15 sub-issues reaparecen bajo >1 padre. `Sub-product` sí es limpio (0 cruza productos). Implica **claves naturales compuestas** en Fase 3, no label-como-PK |

---

## 2. Correcciones (premisas que la exploración pasó por alto o simplificó)

### 2.1 — Ambos extremos del período son años parciales, no solo 2023
`2017` arranca el **2017-05-01** (faltan ene–abr); `2023` corta el **2023-08-28**
(faltan sep–dic). La exploración solo marcó 2023. Esto invalida cualquier
comparación de conteos por año calendario crudo en **ambos** extremos.

### 2.2 — El crecimiento "+140%" es un artefacto de comparar ventanas desiguales
El +140% sale de comparar un 2017 parcial de 8 meses (5.394) contra un 2022
completo (12.953). Medido honestamente:

- **Año completo vs año completo** (2018 → 2022): **+64,6%**.
- **Ventana comparable May 1–Aug 28**, presente íntegra en los 7 años:
  2017→2023 = 2.721 → 4.569 = **+67,9%**.

La serie comparable además muestra que **2017–2019 fue plano/decreciente**
(2.721 → 2.527) y el crecimiento real arranca en 2021. El crecimiento existe y
es material (~+65%), pero es la mitad del titular y con otra forma temporal.

### 2.3 — La "temporada de quejas de julio" es mayormente un artefacto de borde
El pico de julio (6.474) del agregado mes-del-año crudo está inflado porque
**julio recibe 7 años de datos** (2017 y 2023 lo incluyen) mientras sep–dic
reciben solo 6 (sin 2023) y ene–abr solo 6 (sin 2017). Recalculado **solo sobre
años completos (2018–2022)**:

| Métrica | Mes-del-año crudo | Solo años completos (prom/año) |
|---|---|---|
| Pico | Julio 6.474 | Abril 866 · Agosto 860 |
| Valle | Feb 4.602 | Feb 702 |
| Amplitud | Julio destaca solo | Rango comprimido 702–866 (~23%) |

El pico de julio **desaparece**. La estacionalidad real es débil y con otra
forma (bumps suaves primavera/fin-de-verano, valle en febrero). Esto reencuadra
la pregunta de negocio P2 de "¿hay temporada?" a un resultado de tipo
*myth-busting*.

---

## 3. Reglas de limpieza (contrato para Fase 3)

1. **Casteo**: `complaint_id` → `INT` (PK del fact). `date_submitted`,
   `date_received` → `DATE` (formato ISO ya garantizado en la carga).
2. **Faltantes**: se almacenan como `NULL` real (no `''`). `sub_issue` /
   `sub_product` nulos son **estructurales** ("no aplica") — no imputar, no
   contar como missing de calidad.
3. **Timeliness**: denominador = filas con `timely_response IN ('Yes','No')`.
   Excluir los 1.494 "In progress". Nunca imputar.
4. **`company_public_response`**: sin señal → **fuera** del modelo estrella
   (permanece solo en `raw`).
5. **Comparaciones interanuales**: prohibido usar conteos de año calendario
   crudo. Usar años completos (2018–2022) o ventanas comparables. Al anualizar,
   declarar el límite de método ("techo de planificación, no pronóstico").
6. **Estacionalidad**: calcular solo sobre años completos o indexada dentro del
   año; declarar el artefacto de borde.
7. **Categoría legacy `Closed`** (n=8): residual; conservar tal cual en
   `dim_response`, sin agrupar (volumen despreciable).
8. **`lag_days`** = `DATEDIFF(day, date_submitted, date_received)`, validado ≥ 0.
9. **Geografía**: 51 = 50 estados + DC. Sin normalizar por población
   (enriquecimiento Census → backlog).

---

## 4. Implicaciones para el modelo (Fase 3 — estrella ligera)

- `fact_complaint` (grano = queja). Flags/medidas: `is_monetary_relief`,
  `is_any_relief`, `is_timely` (nullable), `lag_days`.
- `dim_date` con rol doble (submitted / received).
- `dim_product` (9).
- **`dim_taxonomy`** al grano `(product, issue, sub_issue)` con clave sustituta
  — porque Issue/Sub-issue se reutilizan entre padres (§1.10), un `dim_issue`
  con el label como PK sería incorrecto.
- `dim_channel` (7), `dim_state` (51), `dim_response` (5).

---

## 5. Preguntas de análisis propuestas (Fase 4) — pendientes de aprobación

Revisadas desde las 5 de la exploración, incorporando las correcciones.

- **Q1 — ¿El crecimiento de quejas es real o artefacto?** Serie sobre ventana
  comparable/años completos; descomponer cuánto del alza es efecto mix-de-canal
  (share Web en el tiempo) vs efecto producto. *(Corrige el +140% → ~+65%.)*
- **Q2 — ¿Existe una temporada de quejas?** Test de mes-del-año solo sobre años
  completos, controlando la tendencia. Historia de *myth-busting*: el pico de
  julio es sobre todo artefacto de borde.
- **Q3 — ¿Dónde pierde realmente el banco?** Matriz producto × issue rankeada no
  por volumen sino por tasa de resolución desfavorable y de monetary relief, con
  caveats de tamaño muestral (student loan n=39 vs checking n=24k).
- **Q4 — ¿Qué queja tiene precio?** Drivers producto×issue×canal de monetary
  relief. **En alcance (aprobado):** modelo logístico de propensión en Python
  contra la capa procesada, como pieza inferencial interpretable (odds ratios).
  Introduce Python en el pipeline (antes 100% SQL+HTML hasta Fase 6).
- **Q5 — ¿Quién recibe las respuestas fuera de plazo?** Drivers del untimely
  (producto/canal/estado/carga estacional) con intervalos de confianza dado el n
  chico de untimely (3,94% global).

**Estado**: aprobado por Erick (Q1–Q5). Q4 incluye el modelo logístico en Python.

**Backlog explícito**: benchmark geográfico normalizado por 100k hab. (requiere
Census); auditoría del lag/SLA como caso de proceso (pequeño, opcional).

---

*Sesgo declarado (no re-verificable con estos datos): solo mide quejas escaladas
a la CFPB, no insatisfacción total; un solo banco, sin comparativo competitivo;
sin texto libre. Ver EXPLORATION.md §7.*
