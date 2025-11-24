// Almacenar el estado de la grabación
let isRecording = false;

// Escuchar mensajes desde content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'startRecording') {
    startScreenRecording(sender.tab.id)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Mantener el canal abierto para respuesta asíncrona
  }

  if (request.action === 'stopRecording') {
    stopScreenRecording()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'isRecording') {
    sendResponse({ isRecording: isRecording });
    return true;
  }
});

// Función para iniciar la grabación de pantalla usando getDisplayMedia
async function startScreenRecording(tabId) {
  try {
    // Inyectar script para capturar pantalla en el contexto de la página
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: captureScreenWithGetDisplayMedia
    });

    isRecording = true;
    console.log('Grabación iniciada con getDisplayMedia');
  } catch (error) {
    console.error('Error al iniciar la grabación:', error);
    throw error;
  }
}

// Función que se ejecuta en el contexto de la página
async function captureScreenWithGetDisplayMedia() {
  console.log('Iniciando captura con getDisplayMedia');

  try {
    // 1. Capturar pantalla/escritorio con audio del sistema
    const desktopStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        displaySurface: 'monitor', // Preferir monitor (pantalla completa)
        width: { ideal: 1920, max: 3840 },
        height: { ideal: 1080, max: 2160 },
        frameRate: { ideal: 30, max: 60 }
      },
      audio: true, // Capturar audio del sistema
      surfaceSwitching: 'exclude', // No permitir cambiar de pantalla durante grabación
      monitorTypeSurfaces: 'include' // Incluir monitores en las opciones
    });

    console.log('✅ Stream de escritorio obtenido');

    // 2. Capturar audio del micrófono
    let micStream = null;
    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 2
        }
      });
      console.log('✅ Stream de micrófono obtenido');
    } catch (micError) {
      console.warn('⚠️ No se pudo capturar micrófono:', micError.message);
      // Continuar sin micrófono si falla
    }

    // 3. Crear AudioContext para mezclar audio
    const audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();

    // Obtener tracks
    const videoTrack = desktopStream.getVideoTracks()[0];
    const desktopAudioTracks = desktopStream.getAudioTracks();
    const micAudioTracks = micStream ? micStream.getAudioTracks() : [];

    console.log('Tracks de audio del escritorio:', desktopAudioTracks.length);
    console.log('Tracks de audio del micrófono:', micAudioTracks.length);

    // 4. Conectar audio del escritorio al mixer
    if (desktopAudioTracks.length > 0) {
      const desktopAudioSource = audioContext.createMediaStreamSource(
        new MediaStream(desktopAudioTracks)
      );

      // Crear ganancia para audio del escritorio
      const desktopGain = audioContext.createGain();
      desktopGain.gain.value = 1.0; // Volumen 100%

      desktopAudioSource.connect(desktopGain);
      desktopGain.connect(destination);

      console.log('✅ Audio del escritorio conectado al mixer');
    }

    // 5. Conectar audio del micrófono al mixer
    if (micAudioTracks.length > 0) {
      const micAudioSource = audioContext.createMediaStreamSource(
        new MediaStream(micAudioTracks)
      );

      // Crear ganancia para audio del micrófono
      const micGain = audioContext.createGain();
      micGain.gain.value = 1.0; // Volumen 100%

      micAudioSource.connect(micGain);
      micGain.connect(destination);

      console.log('✅ Audio del micrófono conectado al mixer');
    }

    // 6. Crear stream combinado con video + audio mezclado
    const combinedStream = new MediaStream([
      videoTrack,
      ...destination.stream.getAudioTracks()
    ]);

    console.log('✅ Stream combinado creado');
    console.log('Tracks de video:', combinedStream.getVideoTracks().length);
    console.log('Tracks de audio mezclados:', combinedStream.getAudioTracks().length);

    // Guardar referencias para limpieza posterior
    window.screenRecordingStream = combinedStream;
    window.desktopStream = desktopStream;
    window.micStream = micStream;
    window.audioContext = audioContext;
    window.recordedChunks = [];

    // Obtener información del stream
    const settings = videoTrack.getSettings();
    const totalAudioTracks = desktopAudioTracks.length + micAudioTracks.length;

    console.log('Configuración de video:', settings);
    console.log('Total de fuentes de audio:', totalAudioTracks);
    console.log('Label del video track:', videoTrack.label);

    // Determinar el tipo de fuente
    let sourceType = 'desconocido';
    const label = videoTrack.label.toLowerCase();

    if (label.includes('screen') || label.includes('monitor')) {
      sourceType = 'monitor';
    } else if (label.includes('window')) {
      sourceType = 'window';
    } else if (label.includes('tab')) {
      sourceType = 'tab';
    }

    console.log('Tipo de fuente detectado:', sourceType);

    // Advertir si no es monitor/screen completo
    if (sourceType !== 'monitor') {
      const warning = document.createElement('div');
      warning.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 25px 35px;
        background-color: #ff9800;
        color: white;
        border-radius: 12px;
        font-family: Arial, sans-serif;
        font-size: 16px;
        z-index: 9999999;
        box-shadow: 0 10px 30px rgba(0,0,0,0.4);
        text-align: center;
        max-width: 450px;
      `;
      warning.innerHTML = `
        <strong style="font-size: 20px;">⚠️ ADVERTENCIA</strong><br>
        <span style="font-size: 14px; margin-top: 10px; display: block;">
          NO seleccionaste "Pantalla completa".<br>
          Tipo detectado: <strong>${sourceType}</strong><br>
          Se recomienda usar pantalla completa para mejor calidad.
        </span>
      `;
      document.body.appendChild(warning);
      setTimeout(() => warning.remove(), 6000);
    }

    // Monitorear si el stream se detiene manualmente
    combinedStream.getTracks().forEach(track => {
      track.addEventListener('ended', () => {
        console.warn('Track detenido:', track.kind, track.label);
        console.warn('Usuario detuvo la compartición manualmente');

        // Mostrar advertencia crítica
        const alert = document.createElement('div');
        alert.style.cssText = `
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          padding: 35px 45px;
          background-color: #f44336;
          color: white;
          border-radius: 15px;
          font-family: Arial, sans-serif;
          font-size: 18px;
          z-index: 99999999;
          box-shadow: 0 15px 40px rgba(0,0,0,0.6);
          text-align: center;
          max-width: 500px;
          border: 3px solid #d32f2f;
        `;
        alert.innerHTML = `
          <div style="font-size: 48px; margin-bottom: 15px;">⛔</div>
          <strong style="font-size: 22px;">GRABACIÓN INTERRUMPIDA</strong><br>
          <span style="font-size: 15px; margin-top: 15px; display: block; line-height: 1.5;">
            La compartición de pantalla fue detenida manualmente.<br>
            <strong style="color: #ffeb3b;">IMPORTANTE:</strong>
            Usa el botón configurado en el sitio para detener correctamente.
          </span>
        `;
        document.body.appendChild(alert);

        // Detener MediaRecorder si está activo
        if (window.mediaRecorder && window.mediaRecorder.state !== 'inactive') {
          window.mediaRecorder.stop();
        }

        // Limpiar timer
        if (window.recordingTimer) {
          clearInterval(window.recordingTimer);
          window.recordingTimer = null;
        }

        // Remover indicador
        const indicator = document.getElementById('screen-recording-indicator');
        if (indicator) {
          indicator.remove();
        }

        // Limpiar recursos de audio
        if (window.audioContext) {
          window.audioContext.close();
        }

        setTimeout(() => alert.remove(), 7000);
      });
    });

    // Configurar MediaRecorder con mejor calidad
    const options = {
      mimeType: 'video/webm;codecs=vp9,opus',
      videoBitsPerSecond: 8000000, // 8 Mbps para mejor calidad
      audioBitsPerSecond: 256000 // 256 kbps para audio de alta calidad
    };

    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      console.warn('VP9 no soportado, probando VP8...');
      options.mimeType = 'video/webm;codecs=vp8,opus';
      options.videoBitsPerSecond = 5000000; // 5 Mbps para VP8
      options.audioBitsPerSecond = 192000;

      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.warn('VP8 con opus no soportado, usando formato por defecto...');
        options.mimeType = 'video/webm';
        options.videoBitsPerSecond = 3000000;
        options.audioBitsPerSecond = 128000;
      }
    }

    console.log('Usando codec:', options.mimeType);
    console.log('Bitrate de video:', options.videoBitsPerSecond);
    console.log('Bitrate de audio:', options.audioBitsPerSecond);

    const mediaRecorder = new MediaRecorder(combinedStream, options);
    window.mediaRecorder = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        window.recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      console.log('Procesando grabación...');
      console.log('Total chunks:', window.recordedChunks.length);

      const blob = new Blob(window.recordedChunks, { type: options.mimeType });
      const url = URL.createObjectURL(blob);

      // Obtener tamaño del archivo
      const sizeInMB = (blob.size / (1024 * 1024)).toFixed(1);
      console.log('Tamaño total del video:', sizeInMB, 'MB');

      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `screen-recording-${new Date().toISOString().replace(/:/g, '-')}.webm`;
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);

      console.log('Video descargado:', a.download);

      // Detener streams
      if (window.desktopStream) {
        window.desktopStream.getTracks().forEach(track => {
          track.stop();
          console.log('Track de escritorio detenido:', track.kind, '-', track.label);
        });
      }

      if (window.micStream) {
        window.micStream.getTracks().forEach(track => {
          track.stop();
          console.log('Track de micrófono detenido:', track.kind);
        });
      }

      // Cerrar AudioContext
      if (window.audioContext) {
        window.audioContext.close();
        console.log('AudioContext cerrado');
      }

      // Limpiar chunks
      window.recordedChunks = [];

      // Remover indicador
      const indicator = document.getElementById('screen-recording-indicator');
      if (indicator) {
        indicator.remove();
      }

      // Limpiar timer
      if (window.recordingTimer) {
        clearInterval(window.recordingTimer);
        window.recordingTimer = null;
      }

      // Mostrar mensaje de éxito
      const successMsg = document.createElement('div');
      successMsg.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 30px 40px;
        background-color: #4caf50;
        color: white;
        border-radius: 12px;
        font-family: Arial, sans-serif;
        font-size: 18px;
        z-index: 9999999;
        box-shadow: 0 10px 30px rgba(0,0,0,0.4);
        text-align: center;
        max-width: 450px;
      `;
      successMsg.innerHTML = `
        <div style="font-size: 48px; margin-bottom: 10px;">✅</div>
        <strong style="font-size: 20px;">Grabación Finalizada</strong><br>
        <span style="font-size: 14px; margin-top: 10px; display: block;">
          Video guardado correctamente (${sizeInMB} MB)
        </span>
      `;
      document.body.appendChild(successMsg);
      setTimeout(() => successMsg.remove(), 4000);
    };

    mediaRecorder.onerror = (event) => {
      console.error('Error en MediaRecorder:', event.error);
    };

    // Iniciar grabación con chunks cada segundo
    mediaRecorder.start(1000);
    console.log('MediaRecorder iniciado');

    // Crear indicador visual mejorado
    const indicator = document.createElement('div');
    indicator.id = 'screen-recording-indicator';
    indicator.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 15px 25px;
      background: linear-gradient(135deg, #ff1744 0%, #f50057 100%);
      color: white;
      border-radius: 30px;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 16px;
      font-weight: 600;
      z-index: 9999998;
      box-shadow: 0 8px 20px rgba(255, 23, 68, 0.4);
      display: flex;
      align-items: center;
      gap: 12px;
      animation: slideIn 0.3s ease-out;
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.2);
    `;

    // Añadir estilos de animación
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from {
          transform: translateX(400px);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      .recording-pulse {
        animation: pulse 1.5s infinite;
      }
    `;
    document.head.appendChild(style);

    // Determinar el estado de audio para el indicador
    let audioStatus = '';
    if (desktopAudioTracks.length > 0 && micAudioTracks.length > 0) {
      audioStatus = '🔊 Escritorio + 🎤 Micrófono';
    } else if (desktopAudioTracks.length > 0) {
      audioStatus = '🔊 Escritorio';
    } else if (micAudioTracks.length > 0) {
      audioStatus = '🎤 Micrófono';
    } else {
      audioStatus = '❌ Sin audio';
    }

    indicator.innerHTML = `
      <span class="recording-pulse" style="font-size: 20px;">🔴</span>
      <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 4px;">
        <div style="font-size: 16px; font-weight: 700;">
          Grabando: <span id="recording-timer">00:00</span>
        </div>
        <div style="font-size: 11px; font-weight: 500; opacity: 0.95; display: flex; flex-direction: column; gap: 2px;">
          <div>🎯 ${sourceType}</div>
          <div>${audioStatus}</div>
          <div>📐 ${settings.width}x${settings.height}</div>
        </div>
      </div>
    `;
    document.body.appendChild(indicator);

    // Contador de tiempo
    let seconds = 0;
    window.recordingTimer = setInterval(() => {
      seconds++;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      const timerElement = document.getElementById('recording-timer');
      if (timerElement) {
        if (hours > 0) {
          timerElement.textContent =
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        } else {
          timerElement.textContent =
            `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
      }
    }, 1000);

  } catch (error) {
    console.error('Error al capturar pantalla:', error);

    // Mostrar mensaje de error al usuario
    const errorMsg = document.createElement('div');
    errorMsg.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      padding: 30px 40px;
      background-color: #f44336;
      color: white;
      border-radius: 12px;
      font-family: Arial, sans-serif;
      font-size: 16px;
      z-index: 9999999;
      box-shadow: 0 10px 30px rgba(0,0,0,0.4);
      text-align: center;
      max-width: 500px;
    `;

    let errorText = 'Error desconocido';
    if (error.name === 'NotAllowedError') {
      errorText = 'Permiso denegado. Debes permitir el acceso a la pantalla.';
    } else if (error.name === 'NotFoundError') {
      errorText = 'No se encontró ninguna pantalla para capturar.';
    } else if (error.name === 'AbortError') {
      errorText = 'Cancelaste la selección de pantalla.';
    } else {
      errorText = error.message || error.toString();
    }

    errorMsg.innerHTML = `
      <strong style="font-size: 20px;">❌ Error</strong><br>
      <span style="font-size: 14px; margin-top: 10px; display: block;">
        ${errorText}
      </span>
    `;
    document.body.appendChild(errorMsg);
    setTimeout(() => errorMsg.remove(), 5000);

    throw error;
  }
}

// Función para detener la grabación
async function stopScreenRecording() {
  try {
    // Inyectar script para detener la grabación en el contexto de la página
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tabId = tabs[0].id;

    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => {
        if (window.mediaRecorder && window.mediaRecorder.state !== 'inactive') {
          window.mediaRecorder.stop();
          console.log('MediaRecorder detenido manualmente');
        } else {
          console.warn('No hay grabación activa');
        }
      }
    });

    isRecording = false;
    console.log('Grabación detenida');
  } catch (error) {
    console.error('Error al detener la grabación:', error);
    throw error;
  }
}
