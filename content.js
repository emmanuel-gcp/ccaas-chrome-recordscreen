// Configuración - URL del sitio y selector del botón
let targetURL = '';
let buttonSelector = '';
let isRecording = false;

// Cargar la configuración desde el storage
chrome.storage.sync.get(['targetURL', 'buttonSelector'], (result) => {
  targetURL = result.targetURL || '';
  buttonSelector = result.buttonSelector || '';

  if (targetURL && buttonSelector) {
    initializeExtension();
  }
});

// Escuchar cambios en la configuración
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync') {
    if (changes.targetURL) {
      targetURL = changes.targetURL.newValue;
    }
    if (changes.buttonSelector) {
      buttonSelector = changes.buttonSelector.newValue;
    }
    initializeExtension();
  }
});

function initializeExtension() {
  // Verificar si estamos en el sitio correcto
  if (!targetURL || !window.location.href.includes(targetURL)) {
    return;
  }

  console.log('Extensión de grabación activada en este sitio');

  // Buscar el botón objetivo
  findAndAttachToButton();

  // Observar cambios en el DOM por si el botón se carga dinámicamente
  const observer = new MutationObserver(() => {
    findAndAttachToButton();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

function findAndAttachToButton() {
  if (!buttonSelector) return;

  try {
    const button = document.querySelector(buttonSelector);

    if (button && !button.hasAttribute('data-recording-attached')) {
      button.setAttribute('data-recording-attached', 'true');

      // Agregar listener al botón
      button.addEventListener('click', handleButtonClick, true);

      console.log('Listener de grabación adjunto al botón:', buttonSelector);

      // Agregar indicador visual
      addRecordingIndicator();
    }
  } catch (error) {
    console.error('Error al buscar el botón:', error);
  }
}

function handleButtonClick(event) {
  // Prevenir el comportamiento por defecto temporalmente
  event.preventDefault();
  event.stopPropagation();

  if (!isRecording) {
    startRecording();
  } else {
    stopRecording();
  }

  // Ejecutar el comportamiento original del botón después de un pequeño delay
  setTimeout(() => {
    // Si el botón tiene un href, navegar
    if (event.target.href) {
      window.location.href = event.target.href;
    }
    // Si tiene un formulario padre, enviarlo
    else if (event.target.form) {
      event.target.form.submit();
    }
  }, 100);
}

function startRecording() {
  chrome.runtime.sendMessage({ action: 'startRecording' }, (response) => {
    if (response && response.success) {
      isRecording = true;
      showNotification('Grabación iniciada', 'Selecciona tu pantalla en el diálogo de Chrome');
    } else {
      showNotification('Error', 'No se pudo iniciar la grabación: ' + (response?.error || 'Error desconocido'), true);
    }
  });
}

function stopRecording() {
  chrome.runtime.sendMessage({ action: 'stopRecording' }, (response) => {
    if (response && response.success) {
      isRecording = false;
      showNotification('Grabación detenida', 'El video se descargará automáticamente');
    } else {
      showNotification('Error', 'No se pudo detener la grabación', true);
    }
  });
}

function showNotification(title, message, isError = false) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 50px;
    right: 10px;
    padding: 15px 20px;
    background-color: ${isError ? '#f44336' : '#4CAF50'};
    color: white;
    border-radius: 5px;
    font-family: Arial, sans-serif;
    font-size: 14px;
    z-index: 999999;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    max-width: 300px;
  `;
  notification.innerHTML = `<strong>${title}</strong><br>${message}`;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.transition = 'opacity 0.5s';
    notification.style.opacity = '0';
    setTimeout(() => notification.remove(), 500);
  }, 3000);
}
