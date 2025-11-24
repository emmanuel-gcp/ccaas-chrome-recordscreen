# 🚀 Inicio Rápido - Screen Recorder Extension

## ⚡ 3 Pasos para Empezar

### 1️⃣ Genera los Iconos
Abre [create-icons.html](create-icons.html) en Chrome → Clic en "Generar Iconos" → Guarda los 3 PNG aquí

### 2️⃣ Instala la Extensión
`chrome://extensions/` → Modo desarrollador → Cargar extensión sin empaquetar → Selecciona esta carpeta

### 3️⃣ Prueba con el Sitio Demo

#### Opción A: Archivo Local
1. Abre `test-site/index.html` en Chrome
2. Copia la URL completa
3. Configura la extensión con esa URL y selector `#record-button`

#### Opción B: Servidor Local (Recomendado)

**Windows:**
```bash
cd test-site
START-SERVER.bat
```

**Linux/Mac:**
```bash
cd test-site
chmod +x start-server.sh
./start-server.sh
```

**Manual:**
```bash
cd test-site
python -m http.server 8000
```

Luego abre: http://localhost:8000

### 🎯 Configuración para el Sitio Demo

- **URL**: `http://localhost:8000`
- **Selector CSS**: `#record-button`

### ✅ Usar la Extensión

1. Haz clic en el **botón rojo grande** del sitio demo
2. Selecciona **"Pantalla completa"** cuando Chrome lo pida
3. Verás un **indicador rojo** arriba a la derecha
4. Interactúa con la página
5. Haz clic de nuevo en el **botón rojo** para detener
6. El video se descargará automáticamente

---

## 📁 Estructura del Proyecto

```
Record Screen Chrome/
├── manifest.json         # Configuración de la extensión
├── background.js         # Lógica de grabación
├── content.js           # Inyección en páginas
├── popup.html/js        # Interfaz de configuración
├── create-icons.html    # Generador de iconos
├── test-site/           # 🎬 Sitio de prueba completo
│   ├── index.html       # Página demo
│   ├── styles.css       # Estilos
│   ├── script.js        # Interactividad
│   ├── START-SERVER.bat # Servidor Windows
│   └── start-server.sh  # Servidor Linux/Mac
├── INSTRUCCIONES.txt    # Guía detallada
├── README.md           # Documentación completa
└── QUICK-START.md      # Este archivo
```

## 🎯 Para Usar en Tu Propio Sitio

1. **Encuentra el botón** que quieres usar
2. **Haz clic derecho** → Inspeccionar (F12)
3. **Busca el selector CSS**:
   - Si tiene `id="mi-boton"` → usa `#mi-boton`
   - Si tiene `class="boton"` → usa `.boton`
   - Si tiene `name="start"` → usa `button[name="start"]`
4. **Configura la extensión** con la URL y el selector
5. **Guarda y recarga** la página

## 💡 Tips

- ✅ Siempre selecciona "Pantalla completa" al grabar
- ✅ Recarga la página después de configurar
- ✅ Revisa la consola (F12) si algo no funciona
- ✅ El video se guarda en formato .webm

## 🐛 ¿Problemas?

Lee [INSTRUCCIONES.txt](INSTRUCCIONES.txt) o [README.md](README.md) para más detalles.

---

¡Listo para grabar! 🎬
