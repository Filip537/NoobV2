const fs = require("fs");
const path = require("path");
const dev = require("./dev.js");
const { SURGERY_ITEMS } = require("./level.js");
const {
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const {
  createCanvas,
  loadImage,
  GlobalFonts
} = require("@napi-rs/canvas");

// ==========================================
// FILE PATHS
// ==========================================

const levelsFile = path.join(
  __dirname, "..", "levels.json"
);

const itemBoxPath = path.join(
  __dirname, "..", "images", "itembox.png"
);

const wlPath = path.join(
  __dirname, "..", "images", "wl.png"
);

const dlPath = path.join(
  __dirname, "..", "images", "dl.png"
);

const fishingRodPath = path.join(
  __dirname, "..", "images", "rod.webp"
);

const wigglyWormPath = path.join(
  __dirname, "..", "images", "wiggly-worm.webp"
);

const fishFolder = path.join(
  __dirname, "..", "fish"
);

const cookingFolder = path.join(
  __dirname, "..", "images", "cooking"
);
const surgeryFolder = path.join(
  __dirname, "..", "images", "surgery"
);
const characterPath = path.join(
  __dirname,
  "..",
  "images",
  "125F2011-4DA5-4A99-8F28-54E0B0C343C9.png"
);  
const fontPath = path.join(
  __dirname, "..", "fonts", "Grobold.ttf"
);

// ==========================================
// COOKING ITEMS
// ==========================================

const COOKING_ITEM_IMAGES = {
  apple: "Apple.webp",
  avocado: "Avocado.webp",
  bacon: "Bacon.webp",
  bakingChocolate: "Baking_Chocolate.webp",
  blueberry: "Blueberry.webp",
  caramel: "Caramel.webp",
  cherry: "Cherry.webp",
  chickenMeat: "Chicken_Meat.webp",
  coconutMilk: "Coconut_Milk.webp",
  cornMeal: "Corn_Meal.webp",
  crushedIce: "Crushed_Ice.webp",
  dough: "Dough.webp",
  egg: "Egg.webp",
  fishChunk: "Fish_Chunk.webp",
  flour: "Flour.webp",
  groundBeef: "Ground_Beef.webp",
  groundNutmeg: "Ground_Nutmeg.webp",
  habaneroPepper: "Habanero_Pepper.webp",
  honey: "Honey.webp",
  lemon: "Lemon.webp",
  lettuce: "Lettuce.webp",
  marshmallow: "Marshmallow.webp",
  milk: "Milk.webp",
  onion: "Onion.webp",
  orangeJuice: "Orange_Juice.webp",
  pepper: "Pepper.webp",
  pineappleSlice: "Pineapple_Slice.webp",
  potato: "Potato.webp",
  rice: "Rice.webp",
  salsa: "Salsa.webp",
  salt: "Salt.webp",
  sprigOfMint: "Sprig_of_Mint.webp",
  sugar: "Sugar.webp",
  sweetPotatoMash: "Sweet_Potato_Mash.webp",
  sweetPotatoTots: "Sweet_Potato_Tots.webp",
  swissCheeseBlock: "Swiss_Cheese_Block.webp",
  tomato: "Tomato.webp",
  waterBucket: "Water_Bucket.webp",
  chipsAndGuacamole: "Chips_And_Guacamole.webp"
};

// ==========================================
// INVENTORY CONFIGURATION
// ==========================================

const BASE_EXTRA_SLOT_COST = 100;
const SLOTS_PER_PAGE = 11;
const SLOTS_PER_UPGRADE = 11;

const MYSTAT_CONFIG = {
  width: 1600,
  height: 800,

  columns: 5,
  rows: 5,

  slotSize: 142,
  slotGap: 9,

  inventoryX: 810,
  inventoryY: 27,

  characterCenterX: 390,
  characterY: 245,
  characterScale: 16,

  background: "#000000"
};

// ==========================================
// FONT
// ==========================================

try {
  if (fs.existsSync(fontPath)) {
    GlobalFonts.registerFromPath(
      fontPath,
      "Grobold"
    );
  }
} catch (error) {
  console.error(
    "[INVENTORY] Font error:",
    error.message
  );
}

// ==========================================
// DATABASE
// ==========================================

function loadLevels() {
  if (!fs.existsSync(levelsFile)) {
    fs.writeFileSync(levelsFile, "{}");
  }

  return JSON.parse(
    fs.readFileSync(levelsFile, "utf8")
  );
}

function saveLevels(data) {
  fs.writeFileSync(
    levelsFile,
    JSON.stringify(data, null, 2)
  );
}

// ==========================================
// HELPERS
// ==========================================

function shorten(text, max = 14) {
  if (!text) return "USER";

  return text.length > max
    ? text.slice(0, max - 2) + ".."
    : text;
}

function getTotalSlots(data) {
  const upgradeLevel = Number(
    data.extraBackpackLevel || 0
  );

  return (
    SLOTS_PER_PAGE +
    upgradeLevel * SLOTS_PER_UPGRADE
  );
}

function getNextUpgradeCost(data) {
  const upgradeLevel = Number(
    data.extraBackpackLevel || 0
  );

  return (
    BASE_EXTRA_SLOT_COST +
    upgradeLevel * 100
  );
}

function drawAmount(ctx, amount, x, y) {
  ctx.save();

  ctx.font = '30px "Grobold", Arial';
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#5f5f5f";

  ctx.strokeText(String(amount), x, y);
  ctx.fillText(String(amount), x, y);

  ctx.restore();
}

async function safeLoadImage(imagePath) {
  if (
    !imagePath ||
    !fs.existsSync(imagePath)
  ) {
    return null;
  }

  return loadImage(imagePath)
    .catch(() => null);
}

// ==========================================
// PIXEL RECTANGLE
// ==========================================

function pixelRect(
  ctx,
  x,
  y,
  width,
  height,
  color
) {
  ctx.fillStyle = color;

  ctx.fillRect(
    Math.round(x),
    Math.round(y),
    Math.round(width),
    Math.round(height)
  );
}

// ==========================================
// PIXEL BEVEL SHAPE
// ==========================================

function pixelShape(
  ctx,
  x,
  y,
  width,
  height,
  cut,
  color
) {
  ctx.fillStyle = color;

  ctx.beginPath();

  ctx.moveTo(x + cut, y);

  ctx.lineTo(
    x + width - cut,
    y
  );

  ctx.lineTo(
    x + width - cut,
    y + cut / 2
  );

  ctx.lineTo(
    x + width,
    y + cut / 2
  );

  ctx.lineTo(
    x + width,
    y + height - cut / 2
  );

  ctx.lineTo(
    x + width - cut,
    y + height - cut / 2
  );

  ctx.lineTo(
    x + width - cut,
    y + height
  );

  ctx.lineTo(
    x + cut,
    y + height
  );

  ctx.lineTo(
    x + cut,
    y + height - cut / 2
  );

  ctx.lineTo(
    x,
    y + height - cut / 2
  );

  ctx.lineTo(
    x,
    y + cut / 2
  );

  ctx.lineTo(
    x + cut,
    y + cut / 2
  );

  ctx.closePath();
  ctx.fill();
}

// ==========================================
// GROWTOPIA INVENTORY SLOT
// ==========================================

function drawInventorySlot(
  ctx,
  x,
  y,
  size
) {
  ctx.save();

  // Outer white border

  pixelShape(
    ctx,
    x,
    y,
    size,
    size,
    12,
    "#f5fbff"
  );

  // Subtle grey border

  pixelShape(
    ctx,
    x + 7,
    y + 7,
    size - 14,
    size - 14,
    8,
    "#b5d1dd"
  );

  // Inner dark blue bevel

  pixelShape(
    ctx,
    x + 12,
    y + 12,
    size - 24,
    size - 24,
    6,
    "#477f98"
  );

  // Dark inset

  pixelShape(
    ctx,
    x + 17,
    y + 17,
    size - 34,
    size - 34,
    5,
    "#092d3d"
  );

  // Main blue interior

  pixelShape(
    ctx,
    x + 23,
    y + 23,
    size - 46,
    size - 46,
    4,
    "#183b49"
  );

  // Top inner shadow

  pixelRect(
    ctx,
    x + 23,
    y + 18,
    size - 46,
    7,
    "#0c2633"
  );

  // Left inner shadow

  pixelRect(
    ctx,
    x + 18,
    y + 25,
    7,
    size - 50,
    "#102c3a"
  );

  // Bottom highlight

  pixelRect(
    ctx,
    x + 23,
    y + size - 23,
    size - 46,
    6,
    "#3c7c98"
  );

  // Right highlight

  pixelRect(
    ctx,
    x + size - 23,
    y + 25,
    6,
    size - 50,
    "#326b84"
  );

  ctx.restore();
}

// ==========================================
// INVENTORY BUTTONS
// ==========================================

function buildButtons(
  userId,
  page,
  data
) {
  const totalSlots = getTotalSlots(data);

  const maxPage = Math.max(
    1,
    Math.ceil(totalSlots / SLOTS_PER_PAGE)
  );

  const nextCost = getNextUpgradeCost(data);

  return new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(
          `inv_buy_${userId}_${page}`
        )
        .setLabel(
          `Upgrade Slots - ${nextCost} WL`
        )
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId(
          `inv_prev_${userId}_${page}`
        )
        .setLabel("<")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(page <= 1),

      new ButtonBuilder()
        .setCustomId(
          `inv_next_${userId}_${page}`
        )
        .setLabel(">")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(page >= maxPage)
    );
}

// ==========================================
// COLLECT INVENTORY ITEMS
// ==========================================

function getAllInventoryItems(data) {
  const items = [];

  const totalWl = Number(data.wl || 0);

  const dl = Math.floor(totalWl / 100);
  const wl = totalWl % 100;

  // Diamond Locks

  if (dl > 0) {
    items.push({
      type: "image",
      imagePath: dlPath,
      amount: dl
    });
  }

  // World Locks

  if (wl > 0) {
    items.push({
      type: "image",
      imagePath: wlPath,
      amount: wl
    });
  }

  // Fishing Rod

  if ((data.items?.fishingRod || 0) > 0) {
    items.push({
      type: "image",
      imagePath: fishingRodPath,
      amount: data.items.fishingRod
    });
  }

  // Wiggly Worm

  if ((data.items?.wigglyWorm || 0) > 0) {
    items.push({
      type: "image",
      imagePath: wigglyWormPath,
      amount: data.items.wigglyWorm
    });
  }

  // Cooking Items

  for (
    const [key, file] of Object.entries(
      COOKING_ITEM_IMAGES
    )
  ) {
    const amount = Number(
      data.items?.[key] || 0
    );

    if (amount <= 0) continue;

    items.push({
      type: "image",

      imagePath: path.join(
        cookingFolder,
        file
      ),

      amount
    });
  }

  // Fishing Items

  const fishes = Array.isArray(
    data.fishBackpack
  )
    ? data.fishBackpack
    : [];

  const mergedFish = new Map();

  for (const fish of fishes) {
    if (!fish?.file) continue;

    const amount = Number(
      fish.amount || 1
    );

    if (amount <= 0) continue;

    mergedFish.set(
      fish.file,
      (mergedFish.get(fish.file) || 0) +
        amount
    );
  }

  for (
    const [file, amount] of mergedFish
  ) {
    items.push({
      type: "image",

      imagePath: path.join(
        fishFolder,
        file
      ),

      amount
    });
  }

  
// ==========================================
// SURGERY REWARD ITEMS
// ==========================================

for (const item of SURGERY_ITEMS) {

  const amount = Number(
    data.items?.[item.key] || 0
  );

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    continue;
  }

  items.push({
    type: "image",
    key: item.key,
    name: item.name,
    rarity: item.rarity,
    category: "surgery",

    imagePath: path.join(
      surgeryFolder,
      `${item.key}.webp`
    ),

    amount
  });

}

  return items;
}

// ==========================================
// ORIGINAL INVENTORY CANVAS
// ==========================================

async function createInventoryCard(
  member,
  data,
  page = 1
) {
  const canvas = createCanvas(900, 515);
  const ctx = canvas.getContext("2d");

  const totalSlots = getTotalSlots(data);

  const maxPage = Math.max(
    1,
    Math.ceil(totalSlots / SLOTS_PER_PAGE)
  );

  page = Math.min(
    Math.max(page, 1),
    maxPage
  );

  ctx.fillStyle = "#000000";

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const username = shorten(
    member.displayName ||
    member.user.username,
    14
  ).toUpperCase();

  // Username

  ctx.font = '58px "Grobold", Arial';
  ctx.fillStyle = "#ffffff";

  ctx.fillText(
    `@${username} INV`,
    30,
    70
  );

  // Backpack Slots

  ctx.font = '40px "Grobold", Arial';

  ctx.fillText(
    `BP SLOTS: ${totalSlots}`,
    37,
    124
  );

  // Page

  ctx.font = '28px "Grobold", Arial';

  ctx.fillText(
    `PAGE ${page}/${maxPage}`,
    650,
    124
  );

  // Inventory Background

  ctx.fillStyle = "#8edbf0";
  ctx.fillRect(0, 162, 900, 350);

  ctx.fillStyle = "#164d5c";
  ctx.fillRect(6, 168, 888, 340);

  const itemBox = await safeLoadImage(
    itemBoxPath
  );

  const slotSize = 120;
  const gap = 7;
  const startX = 76;

  const slots = [];

  // First Row

  for (let i = 0; i < 6; i++) {
    slots.push({
      x: startX + i * (slotSize + gap),
      y: 230
    });
  }

  // Second Row

  for (let i = 0; i < 5; i++) {
    slots.push({
      x: startX + i * (slotSize + gap),
      y: 350
    });
  }

  // Draw Inventory Slots

  for (const slot of slots) {
    if (itemBox) {
      ctx.drawImage(
        itemBox,
        slot.x,
        slot.y,
        slotSize,
        slotSize
      );
    } else {
      drawInventorySlot(
        ctx,
        slot.x,
        slot.y,
        slotSize
      );
    }
  }

  // Draw Items

  const allItems = getAllInventoryItems(
    data
  );

  const startIndex =
    (page - 1) * SLOTS_PER_PAGE;

  const pageItems = allItems.slice(
    startIndex,
    startIndex + SLOTS_PER_PAGE
  );

  
let itemIndex = 0;

for (const item of pageItems) {

  if (!slots[itemIndex]) break;

  const slot = slots[itemIndex++];

  const image = await safeLoadImage(
    item.imagePath
  );

  ctx.save();

  ctx.imageSmoothingEnabled = false;

  if (image) {

    ctx.drawImage(
      image,
      slot.x + 14,
      slot.y + 12,
      92,
      92
    );

  } else {

    const name =
      item.name ||
      path.basename(
        item.imagePath || "Item"
      )
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]/g, " ");

    ctx.font = '14px "Grobold", Arial';
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";

    const words = name.split(" ");

    words.slice(0, 4).forEach(
      (word, index) => {

        ctx.fillText(
          word,
          slot.x + slotSize / 2,
          slot.y + 35 + index * 16,
          slotSize - 24
        );

      }
    );

  }

  ctx.textAlign = "right";

  drawAmount(
    ctx,
    item.amount,
    slot.x + slotSize - 12,
    slot.y + slotSize - 15
  );

  ctx.restore();

}

  return canvas.encode("png");
}

// ==========================================
// SEND ORIGINAL INVENTORY
// ==========================================

async function sendInventory(
  interaction,
  targetUser,
  page = 1,
  update = false
) {
  const member =
    await interaction.guild.members
      .fetch(targetUser.id)
      .catch(() => null) ||
    {
      displayName:
        targetUser.globalName ||
        targetUser.username,

      user: targetUser
    };

  const levels = loadLevels();

  const data = levels[targetUser.id] || {
    wl: 0,
    level: 1,
    xp: 0,
    items: {},
    fishBackpack: []
  };

  dev.applyDeveloperPerks(
    targetUser.id,
    data
  );

  const totalSlots = getTotalSlots(data);

  const maxPage = Math.max(
    1,
    Math.ceil(totalSlots / SLOTS_PER_PAGE)
  );

  page = Math.min(
    Math.max(page, 1),
    maxPage
  );

  const image = await createInventoryCard(
    member,
    data,
    page
  );

  const attachment = new AttachmentBuilder(
    image,
    {
      name: "inventory.png"
    }
  );

  const payload = {
    content:
      `${targetUser}, here's your inventory,`,

    files: [attachment],

    components: [
      buildButtons(
        targetUser.id,
        page,
        data
      )
    ],

    allowedMentions: {
      users: [targetUser.id]
    }
  };

  if (update) {
    payload.attachments = [];
  }

  if (update && !interaction.deferred) {
    return interaction.update(payload);
  }

  return interaction.editReply(payload);
}

// ==========================================
// /INVENTORY COMMAND
// ==========================================

async function executeInventory(interaction) {
  await interaction.deferReply();

  try {
    const targetUser =
      interaction.options.getUser("user") ||
      interaction.user;

    return await sendInventory(
      interaction,
      targetUser,
      1,
      false
    );

  } catch (error) {
    console.error(
      "[INVENTORY ERROR]",
      error
    );

    return interaction.editReply({
      content: "Could not load the inventory."
    }).catch(console.error);
  }
}

// ==========================================
// GROWTOPIA CHARACTER
// PROGRAMMATIC PIXEL ART
// ==========================================

async function drawGrowtopiaCharacter(
  ctx,
  centerX,
  startY
) {
  const image = await loadImage(characterPath);

  const height = 490;
  const width = height * (image.width / image.height);

  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(
    image,
    centerX - width / 2,
    startY,
    width,
    height
  );
}
// ==========================================
// DRAW DISCORD USERNAME
// ==========================================

function drawMyStatUsername(
  ctx,
  username,
  centerX
) {
  ctx.save();

  const name = String(
    username || "discord_user"
  ).slice(0, 32);

  let fontSize = 72;

  const maxWidth = 720;

  ctx.font =
    `bold ${fontSize}px Arial`;

  while (
    ctx.measureText(name).width > maxWidth &&
    fontSize > 24
  ) {
    fontSize -= 2;

    ctx.font =
      `bold ${fontSize}px Arial`;
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#ffffff";

  ctx.fillText(
    name,
    centerX,
    150
  );

  ctx.restore();
}

// ==========================================
// DRAW 5X5 EMPTY BACKPACK
// ==========================================

function drawMyStatBackpack(ctx) {
  const {
    columns,
    rows,
    slotSize,
    slotGap,
    inventoryX,
    inventoryY
  } = MYSTAT_CONFIG;

  // No surrounding background.
  // No equipment bar.
  // No scrollbar.
  // Individual squares only.

  for (let row = 0; row < rows; row++) {
    for (
      let col = 0;
      col < columns;
      col++
    ) {
      const x =
        inventoryX +
        col * (slotSize + slotGap);

      const y =
        inventoryY +
        row * (slotSize + slotGap);

      drawInventorySlot(
        ctx,
        x,
        y,
        slotSize
      );
    }
  }
}

// ==========================================
// NEW /MYSTAT CANVAS
// ==========================================

// ==========================================
// DRAW MYSTAT BACKPACK ITEMS
// ==========================================

async function drawMyStatItems(ctx, userId) {

  const levels = loadLevels();

  const data = levels[userId] || {
    wl: 0,
    items: {},
    fishBackpack: []
  };

  const allItems = getAllInventoryItems(data);

  const {
    columns,
    rows,
    slotSize,
    slotGap,
    inventoryX,
    inventoryY
  } = MYSTAT_CONFIG;

  const capacity = columns * rows;

  // Prioritize currency and surgery rewards.

  const currencyItems = allItems.filter(
    item =>
      item.imagePath === wlPath ||
      item.imagePath === dlPath
  );

  const surgeryItems = allItems.filter(
    item => item.category === "surgery"
  );

  const otherItems = allItems.filter(
    item =>
      item.imagePath !== wlPath &&
      item.imagePath !== dlPath &&
      item.category !== "surgery"
  );

  const items = [
    ...currencyItems,
    ...surgeryItems,
    ...otherItems
  ].slice(0, capacity);

  // Load all item images simultaneously.

  const images = await Promise.all(
    items.map(item =>
      safeLoadImage(item.imagePath)
    )
  );

  for (let i = 0; i < items.length; i++) {

    const item = items[i];
    const image = images[i];

    const column = i % columns;
    const row = Math.floor(i / columns);

    const x =
      inventoryX +
      column * (slotSize + slotGap);

    const y =
      inventoryY +
      row * (slotSize + slotGap);

    ctx.save();

    ctx.imageSmoothingEnabled = false;

    // ======================================
    // ITEM IMAGE
    // ======================================

    if (image) {

      const maxSize = slotSize - 48;

      const scale = Math.min(
        maxSize / image.width,
        maxSize / image.height
      );

      const width = image.width * scale;
      const height = image.height * scale;

      ctx.drawImage(
        image,
        x + (slotSize - width) / 2,
        y + (slotSize - height) / 2 - 5,
        width,
        height
      );

    } else {

      // Display item name if image is missing.

      let name = item.name;

      if (!name) {

        name = path.basename(
          item.imagePath || "Item"
        )
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]/g, " ")
          .replace(/([a-z])([A-Z])/g, "$1 $2");

      }

      if (item.imagePath === wlPath) {
        name = "World Lock";
      }

      if (item.imagePath === dlPath) {
        name = "Diamond Lock";
      }

      ctx.font = '17px "Grobold", Arial';
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const words = name.split(/\s+/);

      const lines = [];
      let line = "";

      for (const word of words) {

        const test = line
          ? `${line} ${word}`
          : word;

        if (
          ctx.measureText(test).width >
            slotSize - 40 &&
          line
        ) {

          lines.push(line);
          line = word;

        } else {

          line = test;

        }

      }

      if (line) lines.push(line);

      const visibleLines = lines.slice(0, 4);

      const startY =
        y + slotSize / 2 -
        ((visibleLines.length - 1) * 20) / 2 -
        10;

      visibleLines.forEach(
        (text, index) => {

          ctx.fillText(
            text,
            x + slotSize / 2,
            startY + index * 20,
            slotSize - 40
          );

        }
      );

    }

    // ======================================
    // ITEM QUANTITY
    // ======================================

    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";

    drawAmount(
      ctx,
      item.amount,
      x + slotSize - 23,
      y + slotSize - 23
    );

    ctx.restore();

  }

  // ======================================
  // ADDITIONAL STORED ITEMS
  // ======================================

  if (allItems.length > capacity) {

    ctx.save();

    ctx.font = '22px "Grobold", Arial';
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";

    ctx.fillText(
      `+${allItems.length - capacity} more item types`,
      MYSTAT_CONFIG.characterCenterX,
      775
    );

    ctx.restore();

  }

}

async function createMyStatCard(user) {
  const canvas = createCanvas(
    MYSTAT_CONFIG.width,
    MYSTAT_CONFIG.height
  );

  const ctx = canvas.getContext("2d");

  ctx.imageSmoothingEnabled = false;

  // ======================================
  // BLACK BACKGROUND
  // ======================================

  ctx.fillStyle =
    MYSTAT_CONFIG.background;

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  // ======================================
  // USERNAME ABOVE CHARACTER
  // ======================================

  drawMyStatUsername(
    ctx,
    user.username,
    MYSTAT_CONFIG.characterCenterX
  );

  // ======================================
  // CHARACTER ON LEFT
  // ======================================

  await drawGrowtopiaCharacter(
  ctx,
  MYSTAT_CONFIG.characterCenterX,
  MYSTAT_CONFIG.characterY
);

  // ======================================
  // 25 EMPTY BACKPACK SLOTS ON RIGHT
  // ======================================

drawMyStatBackpack(ctx);

await drawMyStatItems(
  ctx,
  user.id
);

  // ======================================
  // RETURN GENERATED PNG
  // ======================================

  return canvas.encode("png");
}

// ==========================================
// /MYSTAT COMMAND
// ==========================================

async function executeMyStat(interaction) {
  await interaction.deferReply();

  try {
    const image = await createMyStatCard(
      interaction.user
    );

    const attachment = new AttachmentBuilder(
      image,
      {
        name: "mystat.png"
      }
    );

    // Public image.
    // No buttons or extra messages.

    return await interaction.editReply({
      files: [attachment]
    });

  } catch (error) {
    console.error(
      "[MYSTAT ERROR]",
      error
    );

    return interaction.editReply({
      content:
        "Could not generate your backpack."
    }).catch(console.error);
  }
}

// ==========================================
// INVENTORY BUTTON HANDLER
// ==========================================

async function handleButton(interaction) {
  if (!interaction.isButton()) {
    return false;
  }

  if (
    !interaction.customId.startsWith("inv_")
  ) {
    return false;
  }

  const parts =
    interaction.customId.split("_");

  const action = parts[1];
  const ownerId = parts[2];

  const currentPage = Number(
    parts[3] || 1
  );

  // Owner-only button protection

  if (interaction.user.id !== ownerId) {
    await interaction.reply({
      content:
        "❌ This is not your inventory.",

      ephemeral: true
    });

    return true;
  }

  try {
    const levels = loadLevels();

    const data = levels[ownerId] || {
      wl: 0,
      level: 1,
      xp: 0,
      items: {},
      fishBackpack: []
    };

    if (!data.items) {
      data.items = {};
    }

    if (
      !Array.isArray(data.fishBackpack)
    ) {
      data.fishBackpack = [];
    }

    // ======================================
    // NEXT PAGE
    // ======================================

    if (action === "next") {
      await interaction.deferUpdate();

      const totalSlots = getTotalSlots(
        data
      );

      const maxPage = Math.max(
        1,
        Math.ceil(
          totalSlots / SLOTS_PER_PAGE
        )
      );

      const nextPage = Math.min(
        currentPage + 1,
        maxPage
      );

      await sendInventory(
        interaction,
        interaction.user,
        nextPage,
        true
      );

      return true;
    }

    // ======================================
    // PREVIOUS PAGE
    // ======================================

    if (action === "prev") {
      await interaction.deferUpdate();

      const prevPage = Math.max(
        currentPage - 1,
        1
      );

      await sendInventory(
        interaction,
        interaction.user,
        prevPage,
        true
      );

      return true;
    }

    // ======================================
    // BUY BACKPACK UPGRADE
    // ======================================

    if (action === "buy") {
      const cost = getNextUpgradeCost(
        data
      );

      if ((data.wl || 0) < cost) {
        await interaction.reply({
          content:
            `❌ You need **${cost} World Locks** to upgrade your backpack.\n` +
            `You currently have **${data.wl || 0} WL**.`,

          ephemeral: true
        });

        return true;
      }

      data.wl -= cost;

      data.extraBackpackLevel =
        Number(
          data.extraBackpackLevel || 0
        ) + 1;

      data.extraBackpack = true;

      levels[ownerId] = data;

      saveLevels(levels);

      await interaction.reply({
        content:
          `✅ Backpack upgraded for **${cost} WL**!\n` +
          `You now have **${getTotalSlots(data)} slots**.`,

        ephemeral: true
      });

      return true;
    }

    return false;

  } catch (error) {
    console.error(
      "[INVENTORY BUTTON ERROR]",
      error
    );

    const payload = {
      content:
        "Could not process your inventory action.",

      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp(
        payload
      ).catch(console.error);

    } else {
      await interaction.reply(
        payload
      ).catch(console.error);
    }

    return true;
  }
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  executeInventory,
  executeMyStat,
  handleButton
};
