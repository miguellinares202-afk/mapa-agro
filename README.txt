MAPA AGROINDUSTRIAL DE ICA

Actualización: selección de paradas de ruta desde la sección ZONAS ASIGNADAS.

Archivos:
- index.html
- style.css
- script.js
- datos.js
- README.txt

Uso:
1. Sube y reemplaza los cinco archivos en la raíz del repositorio mapa-agro.
2. Abre GitHub Pages y recarga con Ctrl+F5.
3. Asigna una zona con el botón Asignar Zona y guarda.
4. En ZONAS ASIGNADAS, marca las casillas de los establecimientos que deseas visitar.
5. Pulsa Ruta, elige el origen en el mapa y calcula la ruta optimizada.
6. La lista general ESTABLECIMIENTOS queda para consulta; ya no selecciona paradas.

La ruta usa OSRM público para trazar por carretera. El tiempo es estimado y no incorpora tráfico en tiempo real.
Las asignaciones se guardan localmente en el navegador.


Actualización del punto de referencia compartido:
- Al guardar una asignación, se guardan las coordenadas exactas del centro del radio.
- Esas mismas coordenadas se utilizan automáticamente como origen de la ruta en automóvil.
- Al volver a abrir la página, se recupera el punto de referencia guardado en ese navegador.
- «Borrar rutas» elimina el recorrido dibujado, pero conserva el punto de referencia y los establecimientos asignados/seleccionados.
- Para cambiar el origen, vuelve a Asignar Zona, mueve el marcador y guarda la nueva asignación.
