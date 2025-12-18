import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LINE_CHANNEL_ACCESS_TOKEN = process.env.LINE_OFFICIAL_ACCOUNT_ACCESS_TOKEN;
const BASE_URL = 'https://aperomvp-5z2qsgrk.manus.space';

if (!LINE_CHANNEL_ACCESS_TOKEN) {
  console.error('Error: LINE_OFFICIAL_ACCOUNT_ACCESS_TOKEN is not set');
  process.exit(1);
}

async function createRichMenu() {
  const richMenuData = {
    size: {
      width: 2560,
      height: 1686,
    },
    selected: true,
    name: 'Apero Rich Menu',
    chatBarText: 'メニュー',
    areas: [
      {
        bounds: {
          x: 0,
          y: 0,
          width: 1280,
          height: 1686,
        },
        action: {
          type: 'uri',
          uri: `${BASE_URL}/my-tickets`,
        },
      },
      {
        bounds: {
          x: 1280,
          y: 0,
          width: 1280,
          height: 1686,
        },
        action: {
          type: 'uri',
          uri: `${BASE_URL}/`,
        },
      },
    ],
  };

  try {
    // Create rich menu
    const createResponse = await fetch('https://api.line.me/v2/bot/richmenu', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`,
      },
      body: JSON.stringify(richMenuData),
    });

    if (!createResponse.ok) {
      const error = await createResponse.text();
      throw new Error(`Failed to create rich menu: ${error}`);
    }

    const { richMenuId } = await createResponse.json();
    console.log(`✅ Rich menu created: ${richMenuId}`);

    // Upload rich menu image
    const imagePath = path.join(__dirname, '../assets/line-rich-menu.png');
    const imageBuffer = fs.readFileSync(imagePath);

    const uploadResponse = await fetch(
      `https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          Authorization: `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`,
        },
        body: imageBuffer,
      }
    );

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      throw new Error(`Failed to upload rich menu image: ${error}`);
    }

    console.log('✅ Rich menu image uploaded');

    // Set as default rich menu
    const setDefaultResponse = await fetch(
      `https://api.line.me/v2/bot/user/all/richmenu/${richMenuId}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`,
        },
      }
    );

    if (!setDefaultResponse.ok) {
      const error = await setDefaultResponse.text();
      throw new Error(`Failed to set default rich menu: ${error}`);
    }

    console.log('✅ Rich menu set as default');
    console.log('\n🎉 Rich menu setup complete!');
    console.log(`Rich Menu ID: ${richMenuId}`);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createRichMenu();
