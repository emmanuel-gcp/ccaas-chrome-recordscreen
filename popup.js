// Cargar la configuración guardada al abrir el popup
document.addEventListener('DOMContentLoaded', () => {
  loadConfiguration();
  checkRecordingStatus();
});

// Cargar configuración desde el storage
function loadConfiguration() {
  chrome.storage.sync.get(['targetURL', 'buttonSelector'], (result) => {
    if (result.targetURL) {
      document.getElementById('targetURL').value = result.targetURL;
    }
    if (result.buttonSelector) {
      document.getElementById('buttonSelector').value = result.buttonSelector;
    }
  });
}

// Verificar el estado de grabación
function checkRecordingStatus() {
  chrome.runtime.sendMessage({ action: 'isRecording' }, (response) => {
    const statusDiv = document.getElementById('recordingStatus');
    if (response && response.isRecording) {
      statusDiv.textContent = '⏺ Estado: GRABANDO';
      statusDiv.className = 'recording-status active';
    } else {
      statusDiv.textContent = '⏹ Estado: Inactivo';
      statusDiv.className = 'recording-status inactive';
    }
  });

  // Actualizar cada segundo
  setTimeout(checkRecordingStatus, 1000);
}

// Guardar configuración
document.getElementById('saveBtn').addEventListener('click', () => {
  const targetURL = document.getElementById('targetURL').value.trim();
  const buttonSelector = document.getElementById('buttonSelector').value.trim();

  // Validar que ambos campos estén llenos
  if (!targetURL || !buttonSelector) {
    showStatus('Por favor completa ambos campos', 'error');
    return;
  }

  // Validar que la URL tenga un formato válido
  try {
    if (!targetURL.startsWith('http://') && !targetURL.startsWith('https://')) {
      throw new Error('La URL debe comenzar con http:// o https://');
    }
    new URL(targetURL);
  } catch (error) {
    showStatus('Por favor ingresa una URL válida', 'error');
    return;
  }

  // Validar que el selector CSS sea válido
  try {
    document.querySelector(buttonSelector);
  } catch (error) {
    // El selector podría ser válido aunque no exista en esta página
    // Solo verificamos que tenga un formato básico correcto
    if (!buttonSelector.match(/^[.#\[\]a-zA-Z0-9\s\-_>:,="'()]+$/)) {
      showStatus('El selector CSS parece tener un formato inválido', 'error');
      return;
    }
  }

  // Guardar en el storage
  chrome.storage.sync.set({
    targetURL: targetURL,
    buttonSelector: buttonSelector
  }, () => {
    showStatus('¡Configuración guardada correctamente!', 'success');

    // Recargar las pestañas que coincidan con la URL
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.url && tab.url.includes(targetURL)) {
          chrome.tabs.reload(tab.id);
        }
      });
    });
  });
});

// Mostrar mensaje de estado
function showStatus(message, type) {
  const statusDiv = document.getElementById('statusMessage');
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.style.display = 'block';

  // Ocultar después de 3 segundos
  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 3000);
}

// Permitir guardar con Enter en los inputs
document.querySelectorAll('input').forEach(input => {
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('saveBtn').click();
    }
  });
});
