# 📝 Historial de Cambios

## [1.3.0] - 2024 - VUELTA A getDisplayMedia

### 🔄 CAMBIO MAYOR
- **Revertido a `navigator.mediaDevices.getDisplayMedia()`**
  - Eliminado uso de `chrome.desktopCapture` API
  - Simplificación del código y flujo de captura
  - Ya no requiere permiso `desktopCapture` en manifest.json
  - Compatibilidad mejorada con estándares web

### ✨ Ventajas de getDisplayMedia
- ✅ API estándar de web (no específica de Chrome)
- ✅ Código más simple y directo
- ✅ Menos permisos requeridos
- ✅ Diálogo de selección nativo del navegador
- ✅ Mismo nivel de calidad (8 Mbps VP9)

### 🔧 Cambios Técnicos
- Eliminada función `captureScreenWithStreamId`
- Nueva función `captureScreenWithGetDisplayMedia` más simple
- Eliminado proceso de obtención de streamId intermedio
- Captura directa con `getDisplayMedia({ video: true, audio: true })`
- Mantenida toda la funcionalidad de mezcla de audio

### 📋 Configuración de Video
```javascript
video: {
  displaySurface: 'monitor',
  width: { ideal: 1920, max: 3840 },
  height: { ideal: 1080, max: 2160 },
  frameRate: { ideal: 30, max: 60 }
}
```

### 🎤 Sistema de Audio Mantenido
- ✅ Captura de audio del escritorio
- ✅ Captura de audio del micrófono
- ✅ Mezcla en tiempo real con Web Audio API
- ✅ AudioContext con gain nodes
- ✅ Alta calidad: 48kHz, 2 canales
- ✅ Bitrate: 256 kbps

### 📝 Notas de Actualización
- **REQUIERE** recargar la extensión después de actualizar
- El permiso `desktopCapture` ha sido eliminado del manifest
- Todas las funcionalidades anteriores se mantienen
- El comportamiento para el usuario es idéntico

---

## [1.2.0] - 2024 - AUDIO MIXING: Escritorio + Micrófono

### 🎤 NUEVA CARACTERÍSTICA MAYOR
- **Captura y mezcla de audio del micrófono con audio del escritorio**
  - Web Audio API (AudioContext) para mezclar múltiples fuentes de audio
  - Captura simultánea de audio del sistema y micrófono
  - Merge automático en tiempo real sin latencia
  - Control de ganancia independiente para cada fuente (100% ambas)

### ✨ Características de Audio
- **Audio del escritorio**: Capturado con desktopCapture (audio del sistema)
- **Audio del micrófono**: Capturado con getUserMedia (entrada de micrófono)
- **Mezcla en tiempo real**: Web Audio API conecta ambas fuentes a un MediaStreamDestination
- **Alta calidad**: 48kHz, 2 canales, con cancelación de eco y supresión de ruido
- **Bitrate de audio**: 256 kbps (VP9), 192 kbps (VP8), 128 kbps (fallback)
- **Fallback inteligente**: Continúa grabando si el micrófono no está disponible

### 🔧 Implementación Técnica
```javascript
// Flujo de audio:
1. Captura audio del escritorio (desktopCapture + getUserMedia)
2. Captura audio del micrófono (getUserMedia con audio constraints)
3. Crea AudioContext para procesamiento
4. Conecta ambas fuentes con nodos de ganancia
5. Mezcla en MediaStreamDestination
6. Stream combinado: video + audio mezclado
```

### 📊 Configuración de Audio
- **Micrófono**:
  - Sample rate: 48000 Hz
  - Canales: 2 (estéreo)
  - Echo cancellation: Activado
  - Noise suppression: Activado
  - Auto gain control: Activado

- **Mixing**:
  - Escritorio gain: 1.0 (100%)
  - Micrófono gain: 1.0 (100%)
  - Sin latencia perceptible

### 🎯 Indicador Mejorado
Ahora muestra específicamente las fuentes de audio activas:
- `🔊 Escritorio` - Audio del sistema capturado
- `🎤 Micrófono` - Audio del micrófono capturado
- `🔊 Escritorio + 🎤 Micrófono` - Ambos mezclados

### 🔄 Limpieza de Recursos
- Cierre automático de AudioContext al detener grabación
- Detención de todos los streams (escritorio y micrófono)
- Liberación de recursos de audio correctamente

### 📝 Notas
- Si el micrófono no está disponible o se deniega, la grabación continúa solo con audio del escritorio
- Los dos streams de audio se mezclan en tiempo real sin afectar el rendimiento
- El usuario debe dar permiso tanto para pantalla como para micrófono

---

## [1.1.0] - 2024 - MIGRACIÓN A chrome.desktopCapture

### 🚀 CAMBIO MAYOR
- **Migrado de `getDisplayMedia` a `chrome.desktopCapture` API**
  - Mayor control sobre las fuentes de captura (screen, window, tab, audio)
  - Acceso directo al streamId para configuración avanzada
  - Mejor detección del tipo de fuente capturada
  - Control de calidad con bitrate configurable (8 Mbps VP9 / 5 Mbps VP8)

### ✨ Nuevas Características Avanzadas
- **Bitrate configurable**: 8 Mbps para VP9, 5 Mbps para VP8, 3 Mbps fallback
- **Resolución mejorada**: Soporte hasta 4K (3840x2160)
- **Frame rate avanzado**: 30-60 FPS con configuración opcional
- **Detección mejorada de fuente**: Analiza el label del track para identificar tipo
- **Logs detallados**: Información completa de configuración, codec y bitrate
- **Contador con horas**: Formato HH:MM:SS cuando la grabación supera 1 hora
- **Indicador rediseñado**: Muestra resolución exacta, tipo de fuente y tracks de audio

### 🔧 Mejoras Técnicas
- Uso de `getUserMedia` con `chromeMediaSource` y `chromeMediaSourceId`
- Configuración `mandatory` y `optional` para mayor control de calidad
- Mejor manejo de errores con tipos específicos (NotAllowedError, NotFoundError, AbortError)
- Transiciones suaves en indicadores visuales
- Tamaño del video mostrado en MB en los logs

### 📋 Ventajas sobre getDisplayMedia
- ✅ Mayor control programático sobre las fuentes
- ✅ Acceso al streamId antes de obtener el stream
- ✅ Configuración avanzada de video/audio
- ✅ Mejor integración con Chrome Extension APIs
- ✅ Más información de debugging

### ⚙️ Configuración Técnica
```javascript
// Fuentes disponibles
sources: ['screen', 'window', 'tab', 'audio']

// Configuración de video
maxWidth: 3840, maxHeight: 2160
minWidth: 1280, minHeight: 720
maxFrameRate: 60, minFrameRate: 30

// Bitrates
VP9: 8 Mbps, VP8: 5 Mbps, Fallback: 3 Mbps
```

### 📝 Notas de Actualización
- **REQUIERE** permiso `desktopCapture` en manifest.json (ya agregado)
- Recarga la extensión después de actualizar
- El diálogo de selección es el mismo que antes para el usuario
- Todas las funcionalidades anteriores se mantienen

---

## [1.0.2] - 2024 - MEJORAS DE CONTROL

### ✨ Nuevas Características
- **Contador de tiempo**: Muestra tiempo transcurrido durante la grabación (MM:SS)
- **Detección de tipo de pantalla**: Verifica si se seleccionó "Pantalla completa"
- **Advertencia visual**: Alerta si no se seleccionó pantalla completa
- **Monitoreo de detención manual**: Detecta si el usuario intenta detener la compartición fuera del botón
- **Estado de audio**: Muestra si el audio del sistema está siendo capturado
- **Indicador mejorado**: Muestra tipo de superficie, estado de audio y advertencias

### 🔒 Mejoras de Seguridad
- Preferencia forzada por `displaySurface: 'monitor'` (pantalla completa)
- Configuración `surfaceSwitching: 'exclude'` para evitar cambios durante grabación
- Configuración `monitorTypeSurfaces: 'include'` para incluir monitores
- Audio del sistema activado por defecto con `systemAudio: 'include'`
- Mensaje de advertencia si el usuario detiene la compartición manualmente

### 🎨 Mejoras de UX
- Indicador con más información (tipo, audio, tiempo)
- Animación de pulso mejorada
- Mensaje de finalización cuando se detiene correctamente
- Advertencias más claras y específicas
- Contador de tiempo en formato MM:SS

### 📋 Notas Importantes
- **LIMITACIÓN**: Chrome no permite forzar la selección de "Pantalla completa", solo sugerirla
- La extensión detectará y advertirá si se selecciona ventana o pestaña
- Si el usuario detiene manualmente, aparecerá una advertencia pero el video se guardará

---

## [1.0.1] - 2024 - ACTUALIZACIÓN CRÍTICA

### 🐛 Correcciones
- **CORREGIDO**: Error `Cannot read properties of undefined (reading 'getMediaStreamId')`
  - Eliminado uso de `chrome.tabCapture.getMediaStreamId` (deprecado en Manifest V3)
  - Implementado uso directo de `navigator.mediaDevices.getDisplayMedia`
  - La extensión ahora funciona correctamente en Chrome moderno

### ✨ Mejoras
- Mejores mensajes de error al usuario
- Indicador visual de grabación mejorado
- Mejor manejo de códecs de video (VP9/VP8 con opus)
- Nombres de archivo con timestamp más legibles
- Grabación en chunks de 1 segundo para mayor estabilidad
- Mensajes de consola más informativos para debugging

### 🔧 Cambios Técnicos
- Refactorizado `background.js` para Manifest V3
- Simplificado flujo de comunicación entre content script y background
- Eliminado código redundante de indicadores visuales
- Mejorado manejo de errores y permisos

### 📋 Notas
- **IMPORTANTE**: Recarga la extensión después de actualizar
  1. Ve a `chrome://extensions/`
  2. Encuentra la extensión
  3. Haz clic en el botón de recargar (🔄)

---

## [1.0.0] - 2024 - Lanzamiento Inicial

### ✨ Características Iniciales
- Grabación de pantalla completa del escritorio
- Activación mediante botón específico en sitios web
- Configuración flexible por URL y selector CSS
- Interfaz de configuración intuitiva
- Descarga automática de videos en formato WebM
- Sitio de prueba incluido
- Documentación completa en español

### 📦 Incluye
- Extensión de Chrome completa
- Sitio demo interactivo
- 8 documentos de ayuda
- Scripts de servidor local
- Iconos generados

---

## 🔮 Próximas Versiones Planeadas

### [1.1.0] - Mejoras Planeadas
- [ ] Contador de tiempo de grabación
- [ ] Opción de grabar solo audio del sistema
- [ ] Configuración de calidad de video
- [ ] Múltiples perfiles de configuración

### [1.2.0] - Características Avanzadas
- [ ] Hotkeys para iniciar/detener
- [ ] Conversión automática a MP4
- [ ] Marca de agua personalizable
- [ ] Recorte básico del video

---

## 📌 Versionado

Este proyecto usa [Semantic Versioning](https://semver.org/):
- **MAJOR** (X.0.0): Cambios incompatibles con versiones anteriores
- **MINOR** (0.X.0): Nuevas características compatibles
- **PATCH** (0.0.X): Correcciones de bugs

---

## 🆘 Reportar Problemas

Si encuentras un bug o tienes una sugerencia:
1. Verifica la sección "Solución de Problemas" en [README.md](README.md)
2. Revisa los logs de la consola (F12)
3. Documenta los pasos para reproducir el problema
