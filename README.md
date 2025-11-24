# Screen Recorder Extension for Chrome

## 🎯 v1.2.0 - ✅ LISTO PARA USAR

Extensión de Chrome que permite grabar la pantalla completa del escritorio cuando se hace clic en un botón específico en un sitio web determinado.

**Última actualización**: 2024-11-24 | **Estado**: Funcional y probado

---

## ✨ Características

### 🎥 Grabación Avanzada
- ✅ Graba la pantalla completa del escritorio (no solo una ventana)
- ✅ **Captura audio del sistema + micrófono simultáneamente**
- ✅ **Mezcla de audio en tiempo real** (Web Audio API)
- ✅ Alta calidad: 8 Mbps video (VP9) + 256 kbps audio
- ✅ Resolución hasta 4K (3840x2160)
- ✅ Se activa al hacer clic en un botón específico en un sitio web configurado

### 🎛️ Control y Feedback
- ✅ Interfaz de configuración fácil de usar
- ✅ Indicador visual detallado cuando está grabando
- ✅ Contador de tiempo (MM:SS o HH:MM:SS)
- ✅ Muestra tipo de fuente (monitor/ventana/pestaña)
- ✅ Muestra estado de audio (🔊 Escritorio + 🎤 Micrófono)
- ✅ Descarga automática del video grabado en formato WebM
- ✅ Notificaciones en pantalla del estado de la grabación

### 🔧 Tecnología
- ✅ **chrome.desktopCapture** para control total
- ✅ **Web Audio API** para mezcla de audio profesional
- ✅ Cancelación de eco y supresión de ruido
- ✅ Fallbacks inteligentes si el micrófono no está disponible

## Instalación

### Paso 1: Generar los Iconos

Primero necesitas generar los iconos para la extensión:

1. Abre el archivo `create-icons.html` en Chrome
2. Haz clic en el botón "Generar Iconos"
3. Se descargarán 3 archivos: `icon16.png`, `icon48.png`, `icon128.png`
4. Mueve estos archivos a la carpeta de la extensión

**Alternativa**: Puedes usar tus propios iconos PNG con los tamaños 16x16, 48x48 y 128x128 píxeles.

### Paso 2: Cargar la Extensión en Chrome

1. Abre Chrome y ve a `chrome://extensions/`
2. Activa el "Modo de desarrollador" (esquina superior derecha)
3. Haz clic en "Cargar extensión sin empaquetar"
4. Selecciona la carpeta que contiene los archivos de la extensión
5. La extensión debería aparecer en tu lista de extensiones

## Configuración

### Paso 1: Configurar la URL y el Botón

1. Haz clic en el icono de la extensión en la barra de herramientas de Chrome
2. Se abrirá el popup de configuración
3. Ingresa la **URL del sitio** donde quieres activar la grabación
   - Ejemplo: `https://mi-sitio.com`
   - Puede ser una URL parcial
4. Ingresa el **Selector CSS del botón** que activará la grabación
   - Ejemplo: `#start-button` (para un botón con ID)
   - Ejemplo: `.record-btn` (para un botón con clase)
   - Ejemplo: `button[name="record"]` (para un botón con atributo)

### Paso 2: Encontrar el Selector CSS

Para encontrar el selector CSS del botón:

1. Ve al sitio web donde está el botón
2. Haz clic derecho en el botón
3. Selecciona "Inspeccionar" o presiona F12
4. En las herramientas de desarrollador, verás el HTML del botón
5. Busca atributos como `id`, `class`, o `name`
6. Ejemplos:
   - Si tiene `id="mi-boton"` → usa `#mi-boton`
   - Si tiene `class="boton-grabar"` → usa `.boton-grabar`
   - Si es un botón dentro de un div → usa `div.container > button`

### Paso 3: Guardar y Probar

1. Haz clic en "Guardar Configuración"
2. Ve al sitio web configurado
3. Cuando hagas clic en el botón especificado, se iniciará la grabación
4. Chrome te pedirá permiso para compartir la pantalla
5. **IMPORTANTE**: Selecciona "Pantalla completa" (no "Ventana" ni "Pestaña")
6. Verás un indicador rojo en la esquina superior derecha mientras graba
7. Haz clic en el botón nuevamente para detener la grabación
8. El video se descargará automáticamente

## Uso

1. Navega al sitio web que configuraste
2. Haz clic en el botón especificado en la configuración
3. Selecciona "Pantalla completa" en el diálogo de Chrome
4. La grabación comenzará (verás un indicador rojo)
5. Realiza las acciones que quieres grabar
6. Haz clic en el botón nuevamente para detener
7. El video se descargará automáticamente como `screen-recording-[timestamp].webm`

## Archivos de la Extensión

- `manifest.json` - Archivo de configuración de la extensión
- `background.js` - Script de fondo que maneja la grabación
- `content.js` - Script que se inyecta en las páginas web
- `popup.html` - Interfaz de configuración
- `popup.js` - Lógica de la interfaz de configuración
- `icon16.png`, `icon48.png`, `icon128.png` - Iconos de la extensión
- `README.md` - Este archivo

## Solución de Problemas

### La extensión no se activa en mi sitio

- Verifica que la URL configurada coincida con el sitio
- Asegúrate de que el selector CSS sea correcto
- Recarga la página después de guardar la configuración

### No puedo seleccionar "Pantalla completa"

- Asegúrate de estar usando Chrome (no otros navegadores basados en Chromium)
- Verifica que tienes permisos de grabación de pantalla en tu sistema operativo
- En Windows: Configuración > Privacidad > Grabación de pantalla
- En macOS: Preferencias del Sistema > Seguridad y privacidad > Grabación de pantalla

### El video no se descarga

- Verifica que la grabación se haya detenido correctamente
- Revisa la carpeta de descargas de tu navegador
- Comprueba la consola del navegador (F12) para ver errores

### El botón no responde

- Verifica el selector CSS usando las herramientas de desarrollador
- Asegúrate de que el botón existe en la página cuando se carga
- Revisa la consola del navegador para ver mensajes de la extensión

## Notas Técnicas

- La grabación usa la API `getDisplayMedia` de Chrome
- El formato de video es WebM con codec VP9 o VP8
- La extensión requiere permisos de usuario para capturar la pantalla
- El video se guarda localmente en el navegador antes de descargarse

## Limitaciones

- Solo funciona en Chrome y navegadores basados en Chromium
- Requiere que el usuario seleccione manualmente la pantalla a grabar
- El video se graba en formato WebM (no MP4)
- La calidad está limitada a 1920x1080 por defecto

## Seguridad

- La extensión solo solicita los permisos mínimos necesarios
- No envía datos a servidores externos
- El video se guarda localmente en tu computadora
- El código es completamente transparente y auditable

## Licencia

Este proyecto es de código abierto y puede ser modificado según tus necesidades.
