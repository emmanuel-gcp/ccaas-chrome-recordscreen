// Script Node.js para generar iconos PNG
// Requiere: npm install canvas

const fs = require('fs');

// Si no tienes node-canvas instalado, usa este método alternativo
// que crea SVGs que Chrome puede usar directamente

function createSVGIcon(size) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="#f44336"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size/4}" fill="white"/>
</svg>`;

  fs.writeFileSync(`icon${size}.svg`, svg);
  console.log(`icon${size}.svg creado`);
}

// Intentar usar canvas para crear PNG
try {
  const { createCanvas } = require('canvas');

  function createPNGIcon(size) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Fondo circular rojo
    ctx.fillStyle = '#f44336';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    // Círculo blanco en el centro (símbolo de grabación)
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 4, 0, Math.PI * 2);
    ctx.fill();

    // Guardar como PNG
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(`icon${size}.png`, buffer);
    console.log(`icon${size}.png creado`);
  }

  // Crear los tres tamaños
  createPNGIcon(16);
  createPNGIcon(48);
  createPNGIcon(128);
  console.log('Todos los iconos PNG han sido creados exitosamente!');

} catch (error) {
  console.log('No se pudo usar canvas. Creando iconos SVG en su lugar...');
  console.log('Para crear PNG, instala canvas con: npm install canvas');

  // Crear SVGs como alternativa
  createSVGIcon(16);
  createSVGIcon(48);
  createSVGIcon(128);
  console.log('Iconos SVG creados. Nota: Chrome requiere PNG para extensiones.');
  console.log('Abre create-icons.html en Chrome para generar los PNG.');
}
