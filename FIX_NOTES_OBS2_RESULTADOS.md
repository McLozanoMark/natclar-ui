# Ajuste OBS2 - Resultados / Detalle de respuestas

Cambio aplicado sin parches visuales:

- Se dejó `Resumen` como bloque fijo, ya no como collapse.
- Se conservaron los filtros del Resumen: prueba, factor y solo fuera del valor esperado.
- Se reemplazó la tabla plana por una jerarquía limpia:
  - Pruebas psicológicas
    - Prueba
      - Factor
        - Preguntas y respuestas
- No se restauró la sección inferior duplicada.
- No se usó `display:none` para ocultar contenido sobrante.
- La primera observación de Episodios no se tocó.

Archivos modificados:

- resultados.html
- js/modules/resultados.js
- css/resultados.css

Validación:

- `node --check js/modules/resultados.js` ejecutado sin errores.
