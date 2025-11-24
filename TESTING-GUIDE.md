# 🧪 Guía de Pruebas - Extensión de Grabación v1.2.0

## ✅ Estado Actual

**Versión**: 1.2.0
**Último Error Corregido**: "Missing required property 'active'" - ✅ RESUELTO
**Estado**: Listo para probar

---

## 🔧 Antes de Probar

### 1. Recargar la Extensión

**MUY IMPORTANTE**: Debes recargar la extensión después de la última corrección.

1. Abre Chrome y ve a: `chrome://extensions/`
2. Busca la extensión "Screen Recorder for Specific Site"
3. Haz clic en el botón de **recargar** (🔄)
4. Verifica que aparezca "v1.2.0" en la tarjeta de la extensión

### 2. Verificar Permisos

La extensión debería tener estos permisos:
- ✅ Tabs
- ✅ Active Tab
- ✅ Storage
- ✅ Scripting
- ✅ Desktop Capture

---

## 🎯 Pasos para Probar

### Opción A: Usar el Sitio de Prueba Incluido

1. **Iniciar el servidor de prueba**:
   - Windows: Doble clic en `test-site/START-SERVER.bat`
   - Linux/Mac: Ejecuta `./test-site/start-server.sh`

2. **Abrir el navegador**:
   - Ve a: `http://localhost:8080`
   - Deberías ver el sitio de prueba con botones de ejemplo

3. **Configurar la extensión**:
   - Haz clic en el ícono de la extensión en Chrome
   - Configura:
     - URL: `http://localhost:8080`
     - Selector CSS: `#record-btn` (o cualquier otro botón de prueba)
   - Guarda la configuración

4. **Hacer clic en el botón configurado**:
   - Haz clic en el botón "🎥 Grabar Pantalla" (o el que configuraste)
   - Debería aparecer el diálogo de Chrome para seleccionar pantalla

5. **Seleccionar pantalla**:
   - Selecciona "Tu pantalla completa" (no una ventana ni pestaña)
   - Marca "Compartir audio del sistema" si está disponible
   - Haz clic en "Compartir"

6. **Permiso del micrófono**:
   - Aparecerá otro diálogo pidiendo permiso para el micrófono
   - Haz clic en "Permitir" para grabar ambos audios
   - (Opcional) Haz clic en "Bloquear" si solo quieres audio del escritorio

7. **Verificar indicadores**:
   - Deberías ver en la parte superior derecha:
     ```
     🔴 Grabando: 00:05
     🎯 monitor
     🔊 Escritorio + 🎤 Micrófono
     1920x1080
     ```

8. **Detener grabación**:
   - Vuelve al sitio de prueba
   - Haz clic en el mismo botón (ahora dice "⏹️ Detener Grabación")
   - El video se descargará automáticamente

### Opción B: Usar tu Propio Sitio Web

1. **Abrir tu sitio web**
2. **Configurar la extensión**:
   - URL: La URL de tu sitio (ej: `https://tu-sitio.com/pagina`)
   - Selector CSS: El selector del botón (ej: `#mi-boton-grabar`)
3. Continúa desde el paso 4 de la Opción A

---

## 🔍 Verificaciones de Calidad

### Durante la Grabación

Abre la Consola del Navegador (F12) y verifica estos logs:

```
✅ Logs esperados:
StreamId obtenido: [número]
Opciones: { canRequestAudioTrack: true }
Iniciando captura con streamId: [número]
✅ Stream de escritorio obtenido
✅ Stream de micrófono obtenido
Tracks de audio del escritorio: 1
Tracks de audio del micrófono: 1
✅ Audio del escritorio conectado al mixer
✅ Audio del micrófono conectado al mixer
✅ Stream combinado creado
Tracks de video: 1
Tracks de audio mezclados: 1
Label del video track: screen:0:0
Tipo de fuente detectado: monitor
Usando codec: video/webm;codecs=vp9,opus
Bitrate: 8000000
Total de fuentes de audio: 2
```

### Al Detener

```
✅ Logs esperados:
Procesando grabación...
Total chunks: [número]
Tamaño total del video: [X.X] MB
Video descargado: screen-recording-[fecha].webm
Track de escritorio detenido: video - screen:0:0
Track de escritorio detenido: audio - screen:0:0
Track de micrófono detenido: audio
AudioContext cerrado
```

---

## 🎬 Verificar el Video Descargado

1. **Ubicación**: Carpeta de Descargas de Chrome
2. **Nombre**: `screen-recording-2024-11-24T[hora].webm`
3. **Formato**: WebM (VP9 + Opus)

### Reproducir y Verificar:

✅ **Video**:
- Deberías ver toda tu pantalla grabada
- Resolución clara (HD o superior)
- Sin cortes ni saltos

✅ **Audio del Escritorio**:
- Reproduce música o un video durante la grabación
- Verifica que se escuche en el video final

✅ **Audio del Micrófono**:
- Habla durante la grabación
- Verifica que tu voz se escuche en el video final
- Ambos audios deben escucharse simultáneamente

---

## ⚠️ Problemas Comunes y Soluciones

### 1. "Error al iniciar la grabación"

**Solución**:
- Recarga la extensión (`chrome://extensions/` → 🔄)
- Actualiza la página del sitio web
- Vuelve a intentar

### 2. "No se detecta el botón"

**Solución**:
- Verifica que el selector CSS sea correcto
- Abre la consola (F12) y prueba: `document.querySelector('TU_SELECTOR')`
- Debe devolver el elemento del botón

### 3. "No se captura audio del sistema"

**Causas posibles**:
- Windows: Puede requerir drivers de audio especiales
- No seleccionaste "Compartir audio del sistema" en el diálogo
- Tu monitor/pantalla no tiene salida de audio virtual

**Solución**:
- En el diálogo de compartir, asegúrate de marcar "Compartir audio del sistema"
- Si no aparece la opción, el audio del micrófono seguirá funcionando

### 4. "No se captura audio del micrófono"

**Causas posibles**:
- No diste permiso en el segundo diálogo
- Tu micrófono está deshabilitado/desconectado

**Solución**:
- Verifica permisos en `chrome://settings/content/microphone`
- La grabación continuará solo con audio del escritorio

### 5. "Solo se escucha uno de los dos audios"

**Solución**:
- Verifica los logs en consola para confirmar qué audio fue capturado
- Si solo aparece "Audio del escritorio conectado" → El micrófono no se capturó
- Si solo aparece "Audio del micrófono conectado" → El escritorio no tiene audio

---

## 📊 Escenarios de Prueba

### Escenario 1: Ambos Audios ✅
- **Acción**: Reproduce música + habla al micrófono
- **Esperado**: Ambos audios mezclados en el video
- **Indicador**: `🔊 Escritorio + 🎤 Micrófono`

### Escenario 2: Solo Escritorio ✅
- **Acción**: Deniega micrófono, reproduce música
- **Esperado**: Solo audio del sistema en el video
- **Indicador**: `🔊 Escritorio`

### Escenario 3: Solo Micrófono ⚠️
- **Acción**: No reproducir nada, solo hablar
- **Esperado**: Solo tu voz en el video
- **Indicador**: `🎤 Micrófono`

### Escenario 4: Sin Audio ⚠️
- **Acción**: Deniega micrófono, sin sonido del sistema
- **Esperado**: Video sin audio
- **Indicador**: `❌ Sin audio`

### Escenario 5: Grabación Larga (>1 hora) ⏱️
- **Acción**: Graba por más de 1 hora
- **Esperado**: Contador muestra formato HH:MM:SS
- **Ejemplo**: `01:23:45`

---

## 🐛 Cómo Reportar Problemas

Si encuentras un error:

1. **Abre la consola** (F12)
2. **Copia todos los logs y errores en rojo**
3. **Describe qué estabas haciendo**:
   - URL del sitio
   - Selector CSS usado
   - Qué pantalla seleccionaste
   - Permisos otorgados
4. **Adjunta el error completo**

Ejemplo de reporte útil:
```
URL: http://localhost:8080
Selector: #record-btn
Pantalla seleccionada: Monitor principal
Permisos: Escritorio ✅ | Micrófono ✅

Error en consola:
[El error completo aquí]
```

---

## ✅ Checklist de Prueba Completa

Marca cada elemento después de probarlo:

- [ ] Extensión recargada en `chrome://extensions/`
- [ ] Sitio de prueba funcionando en `localhost:8080`
- [ ] Configuración guardada correctamente
- [ ] Botón detectado (clic funciona)
- [ ] Diálogo de pantalla aparece
- [ ] Pantalla completa seleccionada
- [ ] Audio del sistema compartido
- [ ] Permiso de micrófono otorgado
- [ ] Indicador de grabación visible
- [ ] Contador de tiempo funcionando
- [ ] Detención correcta
- [ ] Video descargado
- [ ] Video reproducible
- [ ] Audio del escritorio se escucha
- [ ] Audio del micrófono se escucha
- [ ] Ambos audios mezclados correctamente
- [ ] Sin errores en consola

---

## 🎓 Siguiente Paso

Una vez que hayas verificado todo funciona correctamente:

1. **Configura tu sitio real**:
   - Cambia la URL a tu sitio de producción
   - Identifica el selector CSS correcto de tu botón

2. **Prueba en tu sitio real**:
   - Sigue los mismos pasos de verificación

3. **Documenta cualquier ajuste necesario**

---

## 📝 Notas Finales

- **Calidad del video**: 8 Mbps (VP9) = ~60 MB por minuto
- **Calidad del audio**: 256 kbps = Alta calidad estéreo
- **Compatibilidad**: Solo Chrome/Edge (no Firefox/Safari)
- **Permisos**: Necesita permisos de pantalla Y micrófono
- **Limitación**: No puede forzar selección de pantalla (solo sugerirla)

---

**Versión de la Guía**: 1.0
**Fecha**: 2024-11-24
**Estado de la Extensión**: v1.2.0 - Lista para probar
