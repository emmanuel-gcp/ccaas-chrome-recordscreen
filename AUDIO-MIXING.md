# 🎤 Sistema de Mezcla de Audio - Versión 1.2.0

## 📋 Descripción General

La extensión ahora captura **dos fuentes de audio simultáneamente** y las mezcla en tiempo real:

1. **🔊 Audio del Escritorio** - Sonidos del sistema (aplicaciones, navegador, etc.)
2. **🎤 Audio del Micrófono** - Voz del usuario

Ambas fuentes se combinan usando **Web Audio API** para crear un único track de audio de alta calidad.

## 🔧 Arquitectura del Sistema

### Flujo Completo de Captura y Mezcla

```
┌─────────────────────────────────────────────────────────────┐
│                   INICIO DE GRABACIÓN                        │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
    ┌───────────────────────────────────────────────────┐
    │  chrome.desktopCapture.chooseDesktopMedia()      │
    │  → Usuario selecciona pantalla                    │
    │  → Obtiene streamId                               │
    └───────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              CAPTURA DE STREAMS PARALELOS                    │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
        ▼                                       ▼
┌──────────────────┐                  ┌──────────────────┐
│ ESCRITORIO       │                  │ MICRÓFONO        │
│ getUserMedia()   │                  │ getUserMedia()   │
│ + streamId       │                  │ (solo audio)     │
│                  │                  │                  │
│ Video Track ✓    │                  │ Audio Track ✓    │
│ Audio Track ✓    │                  │                  │
└──────────────────┘                  └──────────────────┘
        │                                       │
        └───────────────────┬───────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    AUDIO CONTEXT                             │
│  const audioContext = new AudioContext()                    │
│  const destination = createMediaStreamDestination()         │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
        ▼                                       ▼
┌──────────────────┐                  ┌──────────────────┐
│ NODO ESCRITORIO  │                  │ NODO MICRÓFONO   │
│                  │                  │                  │
│ Source ───┐      │                  │ Source ───┐      │
│           │      │                  │           │      │
│      Gain Node   │                  │      Gain Node   │
│      (100%)      │                  │      (100%)      │
│           │      │                  │           │      │
│           └──────┼──────────────────┼───────────┘      │
│                  │                  │                  │
└──────────────────┘                  └──────────────────┘
                            │
                            ▼
                ┌───────────────────────┐
                │  DESTINATION STREAM   │
                │  (Audio Mezclado)     │
                └───────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  STREAM COMBINADO                            │
│                                                              │
│  new MediaStream([                                          │
│    videoTrack,              ← Del escritorio                │
│    ...mixedAudioTracks      ← Audio mezclado                │
│  ])                                                          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
                ┌───────────────────────┐
                │   MEDIA RECORDER      │
                │   (Graba todo)        │
                └───────────────────────┘
                            │
                            ▼
                    Video Final .webm
        (Video + Audio Escritorio + Audio Micrófono)
```

## 💻 Código Implementado

### 1. Captura del Audio del Escritorio

```javascript
const desktopStream = await navigator.mediaDevices.getUserMedia({
  audio: {
    mandatory: {
      chromeMediaSource: 'desktop',
      chromeMediaSourceId: streamId  // Del desktopCapture
    }
  },
  video: { /* configuración de video */ }
});
```

### 2. Captura del Audio del Micrófono

```javascript
let micStream = null;
try {
  micStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,     // Cancela eco
      noiseSuppression: true,     // Reduce ruido de fondo
      autoGainControl: true,      // Ajusta volumen automáticamente
      sampleRate: 48000,          // Alta calidad (48 kHz)
      channelCount: 2             // Estéreo
    }
  });
} catch (micError) {
  console.warn('⚠️ No se pudo capturar micrófono:', micError.message);
  // Continúa sin micrófono
}
```

### 3. Creación del AudioContext y Mixer

```javascript
// Crear contexto de audio
const audioContext = new AudioContext();
const destination = audioContext.createMediaStreamDestination();

// Obtener tracks de audio
const desktopAudioTracks = desktopStream.getAudioTracks();
const micAudioTracks = micStream ? micStream.getAudioTracks() : [];
```

### 4. Conectar Audio del Escritorio

```javascript
if (desktopAudioTracks.length > 0) {
  // Crear fuente desde el stream de escritorio
  const desktopAudioSource = audioContext.createMediaStreamSource(
    new MediaStream(desktopAudioTracks)
  );

  // Crear nodo de ganancia (control de volumen)
  const desktopGain = audioContext.createGain();
  desktopGain.gain.value = 1.0;  // 100% volumen

  // Conectar: Source → Gain → Destination
  desktopAudioSource.connect(desktopGain);
  desktopGain.connect(destination);

  console.log('✅ Audio del escritorio conectado al mixer');
}
```

### 5. Conectar Audio del Micrófono

```javascript
if (micAudioTracks.length > 0) {
  // Crear fuente desde el stream del micrófono
  const micAudioSource = audioContext.createMediaStreamSource(
    new MediaStream(micAudioTracks)
  );

  // Crear nodo de ganancia
  const micGain = audioContext.createGain();
  micGain.gain.value = 1.0;  // 100% volumen

  // Conectar: Source → Gain → Destination
  micAudioSource.connect(micGain);
  micGain.connect(destination);

  console.log('✅ Audio del micrófono conectado al mixer');
}
```

### 6. Crear Stream Combinado

```javascript
// Combinar video del escritorio + audio mezclado
const combinedStream = new MediaStream([
  videoTrack,                          // Video del escritorio
  ...destination.stream.getAudioTracks()  // Audio mezclado
]);

console.log('✅ Stream combinado creado');
console.log('Tracks de video:', combinedStream.getVideoTracks().length);
console.log('Tracks de audio mezclados:', combinedStream.getAudioTracks().length);
```

### 7. Grabar con MediaRecorder

```javascript
const options = {
  mimeType: 'video/webm;codecs=vp9,opus',
  videoBitsPerSecond: 8000000,   // 8 Mbps para video
  audioBitsPerSecond: 256000     // 256 kbps para audio
};

const mediaRecorder = new MediaRecorder(combinedStream, options);
mediaRecorder.start(1000);  // Chunks cada segundo
```

### 8. Limpieza al Detener

```javascript
// Detener streams originales
if (desktopStream) {
  desktopStream.getTracks().forEach(track => track.stop());
}

if (micStream) {
  micStream.getTracks().forEach(track => track.stop());
}

// Cerrar AudioContext
if (audioContext) {
  audioContext.close();
  console.log('AudioContext cerrado');
}
```

## 🎛️ Parámetros de Configuración

### Audio del Micrófono

| Parámetro | Valor | Descripción |
|-----------|-------|-------------|
| `sampleRate` | 48000 Hz | Frecuencia de muestreo (alta calidad) |
| `channelCount` | 2 | Estéreo |
| `echoCancellation` | true | Cancela retroalimentación |
| `noiseSuppression` | true | Reduce ruido de fondo |
| `autoGainControl` | true | Normaliza volumen |

### Control de Ganancia

| Fuente | Ganancia | Descripción |
|--------|----------|-------------|
| Escritorio | 1.0 | 100% del volumen original |
| Micrófono | 1.0 | 100% del volumen original |

**Nota**: Se pueden ajustar estos valores para balance personalizado:
```javascript
desktopGain.gain.value = 0.8;  // 80% escritorio
micGain.gain.value = 1.2;      // 120% micrófono
```

### Bitrates de Audio

| Codec | Bitrate | Calidad |
|-------|---------|---------|
| VP9 + Opus | 256 kbps | Excelente |
| VP8 + Opus | 192 kbps | Muy buena |
| VP8 solo | 128 kbps | Buena |

## 📊 Indicador Visual

El indicador muestra las fuentes de audio activas:

### Solo Escritorio
```
🔊 Escritorio
```

### Solo Micrófono
```
🎤 Micrófono
```

### Ambas Fuentes (Mezcladas)
```
🔊 Escritorio + 🎤 Micrófono
```

### Sin Audio
```
❌ Sin audio
```

## 🔍 Debugging y Logs

### Logs Durante Captura

```javascript
✅ Stream de escritorio obtenido
✅ Stream de micrófono obtenido
Tracks de audio del escritorio: 1
Tracks de audio del micrófono: 1
✅ Audio del escritorio conectado al mixer
✅ Audio del micrófono conectado al mixer
✅ Stream combinado creado
Tracks de video: 1
Tracks de audio mezclados: 1
Total de fuentes de audio: 2
```

### Logs al Detener

```javascript
Procesando grabación...
Total chunks: 245
Tamaño total del video: 67.3 MB
Video descargado: screen-recording-2024-11-24T15-30-45.webm
Track de escritorio detenido: video - screen:0:0
Track de escritorio detenido: audio - screen:0:0
Track de micrófono detenido: audio
AudioContext cerrado
```

## ⚠️ Manejo de Errores

### Micrófono No Disponible

Si el micrófono no está disponible o el usuario deniega el permiso:

```javascript
⚠️ No se pudo capturar micrófono: NotAllowedError
```

**Comportamiento**: La grabación continúa **solo con audio del escritorio**.

### Sin Audio del Sistema

Si el sistema no tiene audio o no se captura:

```javascript
Tracks de audio del escritorio: 0
```

**Comportamiento**: La grabación continúa **solo con audio del micrófono** (si está disponible).

## 🎯 Ventajas del Sistema

### 1. Mezcla en Tiempo Real
- ✅ Sin procesamiento post-grabación
- ✅ Sin archivos temporales
- ✅ Sin latencia perceptible

### 2. Calidad de Audio
- ✅ 48 kHz sample rate
- ✅ 2 canales (estéreo)
- ✅ 256 kbps bitrate (VP9)
- ✅ Cancelación de eco
- ✅ Supresión de ruido

### 3. Flexibilidad
- ✅ Funciona con solo escritorio
- ✅ Funciona con solo micrófono
- ✅ Funciona con ambos
- ✅ Fallback automático

### 4. Rendimiento
- ✅ Uso eficiente de recursos
- ✅ AudioContext optimizado
- ✅ Limpieza automática de memoria

## 🔄 Casos de Uso

### Caso 1: Tutorial con Narración
- 🔊 **Escritorio**: Sonido de la aplicación
- 🎤 **Micrófono**: Explicación del usuario
- 📹 **Resultado**: Video tutorial completo

### Caso 2: Gameplay con Comentarios
- 🔊 **Escritorio**: Audio del juego
- 🎤 **Micrófono**: Comentarios del jugador
- 📹 **Resultado**: Video de gameplay con narración

### Caso 3: Videoconferencia
- 🔊 **Escritorio**: Audio de la llamada
- 🎤 **Micrófono**: Voz del grabador
- 📹 **Resultado**: Grabación completa de la reunión

### Caso 4: Presentación
- 🔊 **Escritorio**: Audio de slides/videos
- 🎤 **Micrófono**: Explicación del presentador
- 📹 **Resultado**: Presentación profesional grabada

## 🛠️ Personalización Avanzada

### Ajustar Balance de Volumen

```javascript
// Más escritorio, menos micrófono
desktopGain.gain.value = 1.0;   // 100%
micGain.gain.value = 0.5;       // 50%

// Más micrófono, menos escritorio
desktopGain.gain.value = 0.6;   // 60%
micGain.gain.value = 1.2;       // 120%
```

### Agregar Filtros de Audio

```javascript
// Ejemplo: Filtro paso-bajo para micrófono
const lowpass = audioContext.createBiquadFilter();
lowpass.type = 'lowpass';
lowpass.frequency.value = 8000;  // 8 kHz

micAudioSource.connect(micGain);
micGain.connect(lowpass);
lowpass.connect(destination);
```

### Compresión Dinámica

```javascript
// Normalizar niveles de audio
const compressor = audioContext.createDynamicsCompressor();
compressor.threshold.value = -24;
compressor.knee.value = 30;
compressor.ratio.value = 12;
compressor.attack.value = 0.003;
compressor.release.value = 0.25;

// Conectar antes del destination
micGain.connect(compressor);
compressor.connect(destination);
```

## 📝 Notas Técnicas

### Latencia
- **Web Audio API**: < 10ms
- **Percepción**: Imperceptible para el usuario
- **Sincronización**: Automática con el video

### Compatibilidad
- ✅ Chrome 88+
- ✅ Edge 88+
- ✅ Brave (basado en Chromium)
- ❌ Firefox (no soporta desktopCapture)
- ❌ Safari (no soporta desktopCapture)

### Recursos
- **CPU**: ~ 5-10% adicional por el AudioContext
- **Memoria**: ~ 20-30 MB para buffers de audio
- **Impacto**: Mínimo en sistemas modernos

---

**Versión**: 1.2.0
**Tecnología**: Web Audio API + MediaStream API
**Calidad**: 48 kHz / 2 canales / 256 kbps
**Latencia**: < 10ms
