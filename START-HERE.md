# 🚀 EMPIEZA AQUÍ - Guía Rápida

## ✅ Estado Actual

**Versión**: 1.2.0
**Último error corregido**: "Missing required property 'active'" ✅
**Estado**: **LISTO PARA USAR**

---

## ⚡ Inicio Rápido (5 minutos)

### 1️⃣ Recargar la Extensión

**MUY IMPORTANTE**: Primero recarga la extensión para aplicar la última corrección.

1. Abre: `chrome://extensions/`
2. Encuentra: "Screen Recorder for Specific Site"
3. Clic en: 🔄 (botón recargar)
4. Verifica: Debe decir "v1.2.0"

---

### 2️⃣ Probar con el Sitio Demo

#### Windows:
```bash
# Doble clic en:
test-site/START-SERVER.bat
```

#### Linux/Mac:
```bash
cd test-site
chmod +x start-server.sh
./start-server.sh
```

El servidor se iniciará en: `http://localhost:8080`

---

### 3️⃣ Configurar la Extensión

1. **Clic en el ícono** de la extensión en Chrome
2. **Configurar**:
   - **URL**: `http://localhost:8080`
   - **Selector CSS**: `#record-btn`
3. **Guardar**

---

### 4️⃣ Iniciar Grabación

1. Abre: `http://localhost:8080`
2. Clic en: **"🎥 Grabar Pantalla"**
3. En el diálogo que aparece:
   - Selecciona: **"Tu pantalla completa"** (primera opción)
   - Marca: ☑️ **"Compartir audio del sistema"**
   - Clic: **"Compartir"**
4. Otro diálogo aparecerá:
   - Clic: **"Permitir"** (para el micrófono)

---

### 5️⃣ Verificar que Está Grabando

Deberías ver en la **esquina superior derecha**:

```
🔴 Grabando: 00:15
🎯 monitor
🔊 Escritorio + 🎤 Micrófono
1920x1080
```

---

### 6️⃣ Detener y Descargar

1. Vuelve a la pestaña de `localhost:8080`
2. Clic en: **"⏹️ Detener Grabación"**
3. El video se descargará automáticamente

---

## 🎬 Reproducir el Video

1. Ve a tu carpeta de **Descargas**
2. Busca: `screen-recording-2024-11-24T[hora].webm`
3. Haz doble clic para reproducir
4. Verifica:
   - ✅ Se ve toda tu pantalla
   - ✅ Se escucha el audio del sistema
   - ✅ Se escucha tu voz del micrófono
   - ✅ Ambos audios mezclados

---

## ❓ ¿Algo No Funciona?

### Opción 1: Consultar Logs
1. Presiona **F12** (abre consola)
2. Pestaña: **Console**
3. Busca mensajes en **rojo** (errores)
4. Copia el error completo

### Opción 2: Consultar Documentación
- [TESTING-GUIDE.md](TESTING-GUIDE.md) - Guía completa de pruebas
- [LATEST-FIX.md](LATEST-FIX.md) - Última corrección aplicada
- [AUDIO-MIXING.md](AUDIO-MIXING.md) - Cómo funciona el audio
- [README.md](README.md) - Documentación completa

---

## 📋 Checklist Rápido

- [ ] ✅ Extensión recargada (v1.2.0)
- [ ] ✅ Servidor demo corriendo (`localhost:8080`)
- [ ] ✅ Extensión configurada (URL + Selector)
- [ ] ✅ Página demo abierta
- [ ] ✅ Clic en botón "Grabar Pantalla"
- [ ] ✅ Pantalla completa seleccionada
- [ ] ✅ Audio del sistema compartido
- [ ] ✅ Micrófono permitido
- [ ] ✅ Indicador de grabación visible
- [ ] ✅ Video descargado
- [ ] ✅ Video reproducible con ambos audios

---

## 🎯 Siguiente Paso: Tu Sitio Real

Una vez que funcione con el demo:

1. **Identifica tu botón**:
   ```javascript
   // En la consola de tu sitio (F12):
   document.querySelector('#tu-selector-aqui')
   // Debe devolver el elemento del botón
   ```

2. **Configura la extensión**:
   - URL: Tu sitio real
   - Selector: El selector que encontraste

3. **¡Prueba!**

---

## 💡 Tips Importantes

### Permisos
⚠️ La primera vez Chrome pedirá 2 permisos:
1. **Compartir pantalla** (obligatorio)
2. **Usar micrófono** (opcional, pero recomendado)

### Calidad
📊 Tamaño aproximado del video:
- **1 minuto** ≈ 60 MB (alta calidad)
- **5 minutos** ≈ 300 MB
- **10 minutos** ≈ 600 MB

### Audio
🎤 Si no quieres grabar micrófono:
- Deniega el permiso cuando Chrome lo pida
- La grabación continuará solo con audio del sistema

---

## 🆘 Problemas Comunes

### "No se detecta el botón"
```
Solución: Verifica el selector CSS
1. F12 → Console
2. document.querySelector('#tu-selector')
3. Debe devolver el botón
```

### "No aparece el diálogo de pantalla"
```
Solución: Recarga la extensión
1. chrome://extensions/
2. Clic en 🔄
3. Recarga la página del sitio
```

### "Error al iniciar la grabación"
```
Solución:
1. F12 → Console → Copia el error
2. Verifica que sea v1.2.0
3. Consulta TESTING-GUIDE.md
```

---

## 📞 Soporte

Si algo no funciona después de seguir esta guía:

1. **Lee los logs** (F12 → Console)
2. **Consulta** [TESTING-GUIDE.md](TESTING-GUIDE.md)
3. **Verifica** que sea versión 1.2.0
4. **Reporta** el error con:
   - Navegador y versión
   - URL donde probaste
   - Selector CSS usado
   - Logs de consola (F12)
   - Qué pantalla seleccionaste
   - Permisos otorgados

---

## ✅ Confirmación Final

Si completaste todos los pasos y el video se descargó con audio mezclado:

🎉 **¡FUNCIONÓ!** La extensión está lista para usar.

Ahora puedes:
- Configurarla para tu sitio real
- Ajustar el selector CSS según tu botón
- Grabar todas las pantallas que necesites

---

**Documento creado**: 2024-11-24
**Extensión versión**: 1.2.0
**Tiempo estimado**: 5 minutos

---

## 🔗 Enlaces Útiles

- [README.md](README.md) - Documentación completa
- [TESTING-GUIDE.md](TESTING-GUIDE.md) - Guía detallada de pruebas
- [LATEST-FIX.md](LATEST-FIX.md) - Última corrección aplicada
- [AUDIO-MIXING.md](AUDIO-MIXING.md) - Sistema de mezcla de audio
- [CHANGELOG.md](CHANGELOG.md) - Historial de cambios
- [VENTAJAS-DESKTOPCAPTURE.md](VENTAJAS-DESKTOPCAPTURE.md) - Por qué usamos desktopCapture
