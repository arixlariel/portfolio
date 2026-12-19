# Portfolio · 19 de diciembre de 2026

## Objetivo
Integrar la versión bilingüe en main y verificar la publicación en Vercel.

## Decisiones
- La raíz es la versión de trabajo. La copia experimental permanece fuera de Git.
- Rutas / y /es/ con SEO localizado, selector sin recarga y CV en el idioma activo.
- Perfil y CV comparten la frase «usando agentes».
- El pie se adapta al ancho disponible. Separación de LEÓN fluida y clip desplazado hacia el interior del tablón.
- LEÓN conserva el cromo fijo y tres destellos opacos animados.
- Cintas inclinadas en móvil y escritorio. Los cinco botones de Chaos vuelven por Animation.finished.
- El mareo requiere 200 px en 1400 ms y ocho inversiones o cuatro vueltas.
- Contacto mantiene el fondo nocturno con el brillo del contorno al 55 %.
- Asunto opcional y límite compartido de tres solicitudes por IP cada 15 minutos.
- Upstash Free conectado a producción en Fráncfort. Respaldo en memoria por instancia.
- Derechos reservados sobre el trabajo original. Sin analítica propia.

## Evidencias previas a la publicación
- Check, 15 pruebas unitarias, build completo, build de Vercel y E2E correctos.
- SEO EN/ES y Lighthouse local al 100 en móvil y escritorio en las cuatro categorías.
- Nueve miniaturas, OG 1200×630 y dos CV de dos páginas A4.
- Dos instancias contra Upstash real permitieron tres solicitudes y rechazaron la cuarta.
- Sin solapamientos entre controles durante Chaos a 320, 390 y 1440 px.

## Verificación de cada publicación
Revisar CI, Vercel, ambas rutas, las tarjetas sociales y la sincronización de README.
Probar entregas reales de correo solo con autorización.

## Ajuste local de proyectos
- Resúmenes EN/ES compartidos en todas las filas. La tarjeta abierta muestra el texto completo y centra el scroll.
- README en ambos idiomas y reglas del proyecto actualizados. Se conservan las miniaturas del build anterior.
- Check, 15 unitarias, build:vercel, E2E y auditoría SEO y visual EN/ES a 390 y 1440 px correctos.

## Auditoría local
- Volver y el título de Proyectos quedan bajo la cabecera fija cuando centrar la tarjeta los taparía. Las filas desplazadas recuperan el foco al cerrar.
- Se sincronizan las descripciones sociales al cambiar de idioma. Retirados estilos del visor antiguo y campos de miniaturas sin uso.
- 252 aperturas en Chrome con 14 tamaños, 9 proyectos y 2 idiomas. Regresión táctil a 320 × 568, teclado y metadatos en E2E.
- Verificados check, 15 unitarias, build:vercel, E2E, SEO EN/ES y dos PDF A4 de dos páginas.

## CV y proyectos en local
- «Salido de un meteorito!», alien al 110 %, tarjetas con punto final y sin porcentajes.
- CV Editorial ES/EN activo en dos páginas A4 en grises. El perfil comparte «formación y empleo» con la web.
- Build de CV verificado, con controles de márgenes, imágenes y proyectos fijados. Regeneración en main configurada en el flujo diario.
- 16 unitarias, check, E2E, SEO, 252 aperturas y descargas ES/EN correctas.
- Tarjetas ajustadas al texto en ambos idiomas (124–187 px). El exportador comprueba el borde inferior del contenido.
- README y CV sincronizados. Vercel sirvió 41e3079 y los PDF coincidieron con Git. Sin impresión física ni envío de correo real.
- CI usa DPR 0,5 en escritorio con WebGL por software. Verificar el E2E remoto tras cada push.
- Contacto EN/ES en tres líneas con la segunda en cursiva y color atenuado. Portada adaptable y posición de lectura estable al cambiar de idioma.
- Verificados 28 diseños, SEO, check, 16 unitarias y E2E. Comprobar CI, sincronización de CV y SHA de producción tras publicar.
