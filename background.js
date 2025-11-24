// Almacenar el estado de la grabación
let isRecording = false;
let currentStreamId = null;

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

// Función para iniciar la grabación de pantalla usando desktopCapture
async function startScreenRecording(tabId) {
  try {
    // Usar chrome.desktopCapture para obtener un streamId
    // Este API es más potente y da más control sobre las fuentes
    const sources = ['screen', 'window', 'tab', 'audio'];

    // Obtener el tab completo
    const tab = await chrome.tabs.get(tabId);

    chrome.desktopCapture.chooseDesktopMedia(
      sources,
      tab,
      async (streamId, options) => {
        if (!streamId) {
          console.error('Usuario canceló la selección o ocurrió un error');
          return;
        }

        console.log('StreamId obtenido:', streamId);
        console.log('Opciones:', options);
        currentStreamId = streamId;

        // Inyectar script para capturar con el streamId
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          func: captureScreenWithStreamId,
          args: [streamId, options]
        });

        isRecording = true;
        console.log('Grabación iniciada con desktopCapture');
      }
    );
  } catch (error) {
    console.error('Error al iniciar la grabación:', error);
    throw error;
  }
}

// Función que se ejecuta en el contexto de la página con el streamId
async function captureScreenWithStreamId(streamId, captureOptions) {
  console.log('Iniciando captura con streamId:', streamId);
  console.log('Opciones de captura:', captureOptions);

  try {
    // 1. Capturar pantalla/escritorio con audio del sistema
    const desktopStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: streamId
        }
      },
      video: {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: streamId,
          maxWidth: 3840,
          maxHeight: 2160,
          minWidth: 1280,
          minHeight: 720
        },
        optional: [
          { maxFrameRate: 60 },
          { minFrameRate: 30 }
        ]
      }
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
      options.mimeType = 'video/webm;codecs=vp8,opus';
      options.videoBitsPerSecond = 5000000; // 5 Mbps
      options.audioBitsPerSecond = 192000; // 192 kbps

      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'video/webm;codecs=vp8';
        options.videoBitsPerSecond = 3000000; // 3 Mbps
        options.audioBitsPerSecond = 128000; // 128 kbps

        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options.mimeType = 'video/webm';
          delete options.videoBitsPerSecond;
          delete options.audioBitsPerSecond;
        }
      }
    }

    console.log('Configuración de MediaRecorder:', options);

    window.mediaRecorder = new MediaRecorder(combinedStream, options);

    window.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        window.recordedChunks.push(event.data);
        console.log('Chunk grabado:', event.data.size, 'bytes');
      }
    };

    window.mediaRecorder.onstop = () => {
      console.log('Procesando grabación...');
      console.log('Total chunks:', window.recordedChunks.length);

      const blob = new Blob(window.recordedChunks, { type: 'video/webm' });
      console.log('Tamaño total del video:', blob.size, 'bytes', '(' + (blob.size / 1024 / 1024).toFixed(2) + ' MB)');

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;

      // Generar nombre de archivo con fecha y hora
      const now = new Date();
      const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
      a.download = `screen-recording-${timestamp}.webm`;

      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);

      console.log('Video descargado:', a.download);

      // Detener todos los streams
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

      // Limpiar
      window.screenRecordingStream = null;
      window.desktopStream = null;
      window.micStream = null;
      window.audioContext = null;
      window.recordedChunks = [];
    };

    window.mediaRecorder.onerror = (event) => {
      console.error('Error en MediaRecorder:', event.error);

      const errorMsg = document.createElement('div');
      errorMsg.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        padding: 25px 35px;
        background-color: #f44336;
        color: white;
        border-radius: 12px;
        font-family: Arial, sans-serif;
        font-size: 16px;
        z-index: 999999;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        text-align: center;
      `;
      errorMsg.innerHTML = `
        <strong>❌ Error en la Grabación</strong><br>
        <span style="font-size: 14px; margin-top: 10px; display: block;">${event.error}</span>
      `;
      document.body.appendChild(errorMsg);
      setTimeout(() => errorMsg.remove(), 5000);
    };

    // Grabar en chunks cada segundo para mayor estabilidad
    window.mediaRecorder.start(1000);
    console.log('MediaRecorder iniciado');
    console.log('Estado:', window.mediaRecorder.state);
    console.log('Codec:', options.mimeType);
    console.log('Video Bitrate:', options.videoBitsPerSecond || 'automático');
    console.log('Audio Bitrate:', options.audioBitsPerSecond || 'automático');

    // Crear indicador visual detallado
    if (!document.getElementById('screen-recording-indicator')) {
      const indicator = document.createElement('div');
      indicator.id = 'screen-recording-indicator';
      indicator.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        padding: 18px 22px;
        background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
        color: white;
        border-radius: 12px;
        font-family: Arial, sans-serif;
        font-size: 13px;
        z-index: 999999;
        box-shadow: 0 6px 20px rgba(244, 67, 54, 0.5);
        animation: pulse 1.5s infinite;
        user-select: none;
        border: 2px solid rgba(255, 255, 255, 0.3);
        max-width: 280px;
      `;

      const audioStatus = [];
      if (desktopAudioTracks.length > 0) audioStatus.push('🔊 Escritorio');
      if (micAudioTracks.length > 0) audioStatus.push('🎤 Micrófono');
      const audioText = audioStatus.length > 0 ? audioStatus.join(' + ') : '❌ Sin audio';

      indicator.innerHTML = `
        <div style="font-weight: bold; font-size: 15px; margin-bottom: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
          ⏺ GRABANDO PANTALLA
        </div>
        <div style="font-size: 11px; opacity: 0.95; line-height: 1.7;">
          📺 Fuente: <strong>${sourceType}</strong><br>
          ${audioText}<br>
          🎥 ${settings.width}x${settings.height}<br>
          💾 ${(options.videoBitsPerSecond / 1000000).toFixed(1)} Mbps
        </div>
        <div style="font-size: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.3); opacity: 0.9; line-height: 1.5;">
          ⚠️ NO uses "Dejar de compartir"<br>
          ✅ Usa el botón del sitio
        </div>
      `;

      const style = document.createElement('style');
      style.textContent = `
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
            box-shadow: 0 6px 20px rgba(244, 67, 54, 0.5);
          }
          50% {
            opacity: 0.9;
            transform: scale(1.03);
            box-shadow: 0 8px 25px rgba(244, 67, 54, 0.7);
          }
        }
      `;
      document.head.appendChild(style);
      document.body.appendChild(indicator);

      // Contador de tiempo mejorado
      let seconds = 0;
      window.recordingTimer = setInterval(() => {
        seconds++;
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        let timeStr = '';
        if (hours > 0) {
          timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        } else {
          timeStr = `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }

        const timeDisplay = indicator.querySelector('.time-display') || (() => {
          const div = document.createElement('div');
          div.className = 'time-display';
          div.style.cssText = `
            font-size: 22px;
            font-weight: bold;
            margin-top: 10px;
            font-family: 'Courier New', monospace;
            text-align: center;
            background: rgba(0,0,0,0.2);
            padding: 6px;
            border-radius: 6px;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
          `;
          indicator.appendChild(div);
          return div;
        })();

        timeDisplay.textContent = timeStr;
      }, 1000);
    }

  } catch (error) {
    console.error('Error al capturar pantalla con desktopCapture:', error);

    // Mostrar error detallado al usuario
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
      z-index: 999999;
      box-shadow: 0 10px 30px rgba(0,0,0,0.4);
      text-align: center;
      max-width: 500px;
    `;

    if (error.name === 'NotAllowedError') {
      errorMsg.innerHTML = `
        <strong style="font-size: 20px;">❌ Permiso Denegado</strong><br>
        <span style="font-size: 14px; margin-top: 12px; display: block;">
          Debes permitir el acceso a la pantalla y/o micrófono para grabar.<br>
          <strong>IMPORTANTE:</strong> Selecciona "Pantalla completa" con audio del sistema.
        </span>
      `;
    } else if (error.name === 'NotFoundError') {
      errorMsg.innerHTML = `
        <strong style="font-size: 20px;">❌ Fuente No Encontrada</strong><br>
        <span style="font-size: 14px; margin-top: 12px; display: block;">
          No se detectó ninguna pantalla disponible para grabar.<br>
          El streamId puede haber expirado o ser inválido.
        </span>
      `;
    } else if (error.name === 'AbortError') {
      errorMsg.innerHTML = `
        <strong style="font-size: 20px;">❌ Captura Cancelada</strong><br>
        <span style="font-size: 14px; margin-top: 12px; display: block;">
          Usuario canceló la selección de pantalla.
        </span>
      `;
    } else {
      errorMsg.innerHTML = `
        <strong style="font-size: 20px;">❌ Error al Grabar</strong><br>
        <span style="font-size: 14px; margin-top: 12px; display: block;">
          ${error.name}: ${error.message}
        </span>
      `;
    }

    document.body.appendChild(errorMsg);
    setTimeout(() => errorMsg.remove(), 7000);
  }
}

// Función para detener la grabación
async function stopScreenRecording() {
  try {
    // Obtener la pestaña activa
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      throw new Error('No se encontró la pestaña activa');
    }

    // Inyectar script para detener la grabación
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (window.mediaRecorder && window.mediaRecorder.state !== 'inactive') {
          console.log('Deteniendo grabación...');
          window.mediaRecorder.stop();

          // Limpiar timer
          if (window.recordingTimer) {
            clearInterval(window.recordingTimer);
            window.recordingTimer = null;
          }

          // Actualizar indicador
          const indicator = document.getElementById('screen-recording-indicator');
          if (indicator) {
            indicator.style.animation = 'none';
            indicator.style.background = 'linear-gradient(135deg, #4CAF50 0%, #2e7d32 100%)';
            indicator.style.boxShadow = '0 6px 20px rgba(76, 175, 80, 0.5)';
            indicator.innerHTML = `
              <div style="font-weight: bold; font-size: 18px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                ✅ Grabación Finalizada
              </div>
              <div style="font-size: 14px; margin-top: 8px;">
                Procesando y descargando video...
              </div>
            `;

            setTimeout(() => {
              indicator.style.transition = 'opacity 0.5s, transform 0.5s';
              indicator.style.opacity = '0';
              indicator.style.transform = 'scale(0.8)';
              setTimeout(() => indicator.remove(), 500);
            }, 3000);
          }
        } else {
          console.warn('No hay grabación activa para detener');

          // Mostrar mensaje informativo
          const msg = document.createElement('div');
          msg.style.cssText = `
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
            z-index: 999999;
            box-shadow: 0 6px 20px rgba(255, 152, 0, 0.4);
            text-align: center;
          `;
          msg.innerHTML = `
            <strong style="font-size: 18px;">⚠️ No hay grabación activa</strong><br>
            <span style="font-size: 14px; margin-top: 10px; display: block;">
              Primero debes iniciar una grabación.
            </span>
          `;
          document.body.appendChild(msg);
          setTimeout(() => {
            msg.style.transition = 'opacity 0.5s';
            msg.style.opacity = '0';
            setTimeout(() => msg.remove(), 500);
          }, 3000);
        }
      }
    });

    isRecording = false;
    currentStreamId = null;
    console.log('Comando de detención enviado');

  } catch (error) {
    console.error('Error al detener la grabación:', error);
    throw error;
  }
}
