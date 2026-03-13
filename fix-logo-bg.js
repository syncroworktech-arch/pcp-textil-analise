import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

async function fixLogo() {
  try {
    const inputPath = path.resolve('client/public/logo-syncrowork.png');
    const tempPath = path.resolve('client/public/logo-syncrowork-temp.png');
    
    console.log('Reading image:', inputPath);
    const { data, info } = await sharp(inputPath)
      .raw()
      .toBuffer({ resolveWithObject: true });
      
    console.log('Image dimensions:', info.width, 'x', info.height, 'Channels:', info.channels);
    
    // Convert to RGBA buffer if not already 4 channels
    const targetChannels = 4;
    const newData = Buffer.alloc(info.width * info.height * targetChannels);
    
    for (let i = 0; i < info.width * info.height; i++) {
        let r, g, b, a = 255;
        if (info.channels === 4) {
             r = data[i * 4];
             g = data[i * 4 + 1];
             b = data[i * 4 + 2];
             a = data[i * 4 + 3];
        } else if (info.channels === 3) {
             r = data[i * 3];
             g = data[i * 3 + 1];
             b = data[i * 3 + 2];
        }
        
        // Define 'dark' threshold to make transparent
        // Since we want the logo to be left and the dark box removed
        const brightness = (r + g + b) / 3;
        
        if (brightness < 40) {
            a = 0; // Transparent
        }
        
        newData[i * 4] = r;
        newData[i * 4 + 1] = g;
        newData[i * 4 + 2] = b;
        newData[i * 4 + 3] = a;
    }
    
    await sharp(newData, {
      raw: {
        width: info.width,
        height: info.height,
        channels: 4,
      }
    })
    .png()
    .toFile(tempPath);
    
    // Replace original
    fs.renameSync(tempPath, inputPath);
    console.log('Logo background removed successfully!');
  } catch (err) {
    console.error('Failed to fix logo:', err);
  }
}

fixLogo();
