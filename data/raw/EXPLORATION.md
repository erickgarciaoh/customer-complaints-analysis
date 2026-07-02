# Customer Complaints (CFPB / Bank of America) — Exploración

## 1. Contexto y origen
Quejas de consumidores sobre productos financieros de Bank of America registradas ante la CFPB (Consumer Financial Protection Bureau; base pública real). Un XLSX, hoja `Data`. **62.516 quejas**, ventana **2017-05-01 → 2023-08-28** (6,3 años — suficiente para estacionalidad y tendencia interanual, a diferencia del resto del batch).

## 2. Estructura
Tabla única, grano = **queja** (`Complaint ID` único, PK verificada). 12 columnas:

| Grupo | Columnas | Notas verificadas |
|---|---|---|
| Identidad/canal | `Complaint ID`, `Submitted via` (7 canales; Web 73%) | — |
| Fechas | `Date submitted` (a CFPB), `Date received` (enviada al banco) | Lag mediano 0 días, media 1,2, **max 275** — cola larga a investigar |
| Geografía | `State` (51) | CA 22%, FL 10%, TX 7% — sin normalizar por población |
| Taxonomía | `Product` (9) → `Sub-product` (46) → `Issue` (76) → `Sub-issue` (158) | Jerarquía dependiente: los valores de Issue dependen del Product |
| Resolución | `Company public response` (6), `Company response to consumer` (5), `Timely response?` | — |

## 3. Calidad de datos
- 0 duplicados; `Complaint ID` único.
- `Sub-issue` nulo en 17,4% — estructural (no todos los Issues tienen sub-issue), no es missing real. `Sub-product` casi completo (7 nulos).
- `Timely response?` nulo en 1.494 casos = exactamente los "In progress" — **missing estructural**: quejas aún abiertas al corte. Excluirlas del denominador de timeliness, no imputarlas.
- `Company public response` es casi constante (96% "chooses not to provide a public response") — columna sin señal, descartable.
- Lag submitted→received: 0 negativo (consistencia temporal OK); 79% mismo día; outliers hasta 275 días concentrados en canales no-web (hipótesis a verificar).
- Ojo interpretativo: el .txt de Maven invierte el sentido de las fechas; el dictionary de la CFPB es el correcto (`Date submitted` = recepción CFPB, `Date received` = envío al banco).

## 4. Preguntas de negocio (storytelling)
1. **¿Las quejas crecen porque el banco empeora o porque quejarse es más fácil?** Volumen anual: 5,4k (2017) → 13k (2022), +140%. ¿El mix de canal (Web 73%) explica el crecimiento? Separar efecto canal de efecto producto.
2. **¿Existe una "temporada de quejas"?** Julio es el pico de calendario (6.474) y sep–dic el valle. ¿Es estacionalidad real y estable año a año, o artefacto de eventos puntuales (p.ej. olas 2020-2021)?
3. **¿Dónde le duele al banco?** Checking/savings (40%) y tarjetas (26%) dominan, con "Managing an account" como issue top. Pero ¿qué producto tiene la peor *tasa de resolución desfavorable* y no solo el mayor volumen?
4. **¿Qué queja tiene precio?** La tasa de "monetary relief" va de 32% (checking) a 3,5% (credit reporting). ¿Qué combinación producto×issue predice compensación monetaria? ¿Qué dice eso de dónde el banco reconoce culpa?
5. **¿Qué tienen en común las respuestas fuera de plazo?** Untimely global 3,9%, pero 6,4% en debt collection vs 0,2% en mortgage — 30× de diferencia. ¿Producto, canal, estado o carga estacional?

## 5. Análisis de mayor valor (ranqueados)
1. **Descomposición de la tendencia 2017–2023** — serie mensual con descomposición estacional (6 ciclos anuales completos permiten STL con confianza) + break-down del crecimiento por producto y canal. Responde P1/P2; es el único dataset del batch con historia multianual real.
2. **Análisis de resolución como funnel de riesgo** — matriz producto × tipo de respuesta; tasas de monetary relief y untimely con intervalos de confianza (proporciones con n muy distintos: student loan n=39 vs checking n=24k — oportunidad de mostrar rigor con smoothing bayesiano o mínimos de muestra). Responde P3/P4/P5.
3. **Modelo de propensión a monetary relief** — regresión logística producto+issue+canal+estado → P(relief). Interpretable (odds ratios), no caja negra; demuestra estadística inferencial aplicada a negocio. Responde P4.
4. **Análisis del lag submitted→received** — distribución del retraso por canal/año; los outliers de 275 días como caso de auditoría de proceso. Pequeño pero demuestra pensamiento de proceso (el lag es el SLA interno CFPB→banco).
5. **Benchmark geográfico normalizado** — quejas por 100k habitantes por estado (requiere población externa del Census; enriquecimiento declarado). Sin normalizar, el ranking de estados es solo un mapa de población.

## 6. Recomendación de proyecto
- **Motor**: SQL Server — grano simple, taxonomía jerárquica que se modela limpia (dim_product_issue), y las métricas de tasas viven bien en vistas. El modelo de propensión en Python contra la capa procesada.
- **Consumo**: Power BI — es el caso de uso BI clásico (matriz producto×issue, decomposition tree, tendencia con forecast visual) y conecta con tu dominio de reportería de quejas/contact-center.
- **Perfil que demuestra**: análisis de servicio al cliente end-to-end con datos regulatorios reales — el puente más directo entre tu dominio actual (contact-center) y el portfolio. Storytelling natural: "dónde, cuándo y por qué pierde el banco frente a sus clientes".

## 7. Limitaciones
- **Solo quejas que llegaron a la CFPB**: sesgo de selección severo — no mide insatisfacción, mide insatisfacción escalada a regulador. Sin denominador de clientes/cuentas, no hay tasas de incidencia reales.
- Un solo banco: sin comparativo competitivo (la base CFPB completa lo permitiría — extensión natural).
- Sin texto libre de la queja (la base pública lo tiene opcional): el análisis semántico queda fuera con este extracto.
- 2023 incompleto (corta en agosto): anualizar o excluir de comparaciones interanuales.
