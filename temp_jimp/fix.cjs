const { Jimp } = require("jimp");
const path = require("path");
const fs = require("fs");

async function removeBackground() {
  try {
    const inputPath = path.resolve('../client/public/logo-syncrowork.png');
    
    // Ler a imagem
    const image = await Jimp.read(inputPath);
    
    image.scan((x, y, idx) => {
      // Obter cores r, g, b, a
      const r = image.bitmap.data[idx + 0];
      const g = image.bitmap.data[idx + 1];
      const b = image.bitmap.data[idx + 2];
      
      // Se for muito escuro, tornar transparente
      const brightness = (r + g + b) / 3;
      if (brightness < 40) {
        image.bitmap.data[idx + 3] = 0; // Transparente
      }
    });

    // Salvar sobrescrevendo
    await image.write(inputPath);
    console.log("Fundo escuro removido e salvo com sucesso!");
  } catch (err) {
    console.error("Erro processando a imagem:", err);
  }
}

removeBackground();
