
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const {
  randomInt,
  randomUUID
} = require("crypto");

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
  sessionTimeout: 15 * 60 * 1000,
  cooldown: 1000,

  // Simulated drop rates.
  ghcChance: 0.0001,
  superGhcMultiplier: 4,
  phoenixFragmentChance: 0.0001
};

const sessions = new Map();
const activeUsers = new Map();

// ==========================================
// GACHA ITEMS
// ==========================================

const ITEMS = {
  gbc: {
    name: "Golden Booty Chest",
    color: 0xD4AF37
  },

  sgbc: {
    name: "Super Golden Booty Chest",
    color: 0xD4AF37
  },

  summer: {
    name: "Summer Surprise",
    color: 0xE9A84D
  },

  fireworks: {
    name: "Super Fireworks",
    color: 0xB74D4D
  }
};

// ==========================================
// REWARD HELPERS
// ==========================================

function reward(
  name,
  amount,
  weight,
  rarity = "Common"
) {
  return {
    name,
    amount,
    weight,
    rarity
  };
}

function chance(probability) {
  return randomInt(100000000) <
    Math.floor(probability * 100000000);
}

function weightedPick(pool) {
  const total = pool.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  let roll = randomInt(total);

  for (const item of pool) {
    roll -= item.weight;

    if (roll < 0) {
      return { ...item };
    }
  }

  return { ...pool[pool.length - 1] };
}

// ==========================================
// GOLDEN BOOTY CHEST
// ==========================================

const GBC_POOL = [

  // COMMON

  reward("Candy Heart", 1, 1000),
  reward("Chocolate Heart", 1, 1000),
  reward("Valentine", 1, 1000),
  reward("Valentine's Card", 1, 1000),
  reward("Love Potion #8", 1, 1000),
  reward("Sweet Lollipop", 1, 1000),
  reward("Perfume", 1, 1000),
  reward("Booty Chest", 1, 1000),
  reward("Teddy Bear Block", 1, 1000),
  reward("Valensign", 1, 1000),

  // UNCOMMON

  reward("Love Curtain", 2, 700, "Uncommon"),
  reward("Loveseat", 2, 700, "Uncommon"),
  reward("Pink Marble Arch", 10, 700, "Uncommon"),
  reward("Sour Lollipop", 10, 700, "Uncommon"),

  // RARE

  reward("Bear That Cares", 1, 150, "Rare"),
  reward("Bridal Dress with Train", 1, 150, "Rare"),
  reward("Cotton Candy Swirl", 1, 150, "Rare"),
  reward("Cotton Candy Swirl Background", 1, 150, "Rare"),
  reward("Dancing Candle", 1, 150, "Rare"),
  reward("Datemaster's Bling", 1, 150, "Rare"),
  reward("Datemaster's Rose", 1, 150, "Rare"),
  reward("Dating Dandy's Hair", 1, 150, "Rare"),
  reward("Dating Dandy's Suit", 1, 150, "Rare"),
  reward("Lovebird Pendant", 1, 150, "Rare"),
  reward("Love Bug", 1, 150, "Rare"),
  reward("Love Charged Hands", 1, 150, "Rare"),
  reward("Love Portal", 1, 150, "Rare"),
  reward("Rink of Love", 1, 150, "Rare"),
  reward("Romantic Pic-Nic Basket", 1, 150, "Rare"),
  reward("Rose Cape", 1, 150, "Rare"),
  reward("Rose Rifle", 1, 150, "Rare"),
  reward("Ruby Necklace", 1, 150, "Rare"),
  reward("Silk Scarf", 1, 150, "Rare"),
  reward("Strawberry Dress", 1, 150, "Rare"),
  reward("Strawberry Hair", 1, 150, "Rare"),
  reward("Tattooed Muscles", 1, 150, "Rare"),
  reward("Teeny Angel Wings", 1, 150, "Rare"),
  reward("Valentine Dress", 1, 150, "Rare"),

  // VERY RARE

  reward("Angel Wings", 1, 10, "Very Rare"),
  reward("Pegasus", 1, 10, "Very Rare"),
  reward("USMom's Talaria", 1, 10, "Very Rare")
];

// ==========================================
// SUPER GOLDEN BOOTY CHEST
// ==========================================

const SGBC_POOL = [
  ...GBC_POOL,

  reward("Angelic Circlet", 1, 150, "Rare"),
  reward("Crimson Thief Coat", 1, 150, "Rare"),
  reward("Crimson Thief Hair", 1, 150, "Rare"),
  reward("Crimson Thief Mask", 1, 150, "Rare"),
  reward("Crimson Thief Pants", 1, 150, "Rare"),
  reward("Heart Balloons", 1, 150, "Rare"),
  reward("Heartbreak Wings", 1, 150, "Rare"),
  reward("Formal Rose Necktie", 1, 150, "Rare"),
  reward("Formal Rose Shoulders", 1, 150, "Rare"),
  reward("Lace Parasol", 1, 150, "Rare"),
  reward("Mobile Suit Wings", 1, 150, "Rare"),
  reward("Sparkling Mallet", 1, 150, "Rare"),
  reward("Stained Glass Scepter", 1, 150, "Rare")
];

// ==========================================
// SUMMER SURPRISE
// ==========================================

const SUMMER_POOL = [

  reward("Sand", 10, 400),
  reward("Seaweed", 10, 400),
  reward("Coral", 5, 400),
  reward("Water Bucket", 5, 400),
  reward("Sand Palace", 3, 300),

  reward("Banana Caution Cone", 1, 100),
  reward("Beach Ball", 1, 100),
  reward("Beach Umbrella", 1, 100),
  reward("Blue Flip Flops", 1, 100),
  reward("Chinos - Pastel Blue", 1, 100),
  reward("Chinos - Pastel Orange", 1, 100),
  reward("Coconut Capsule", 1, 100),
  reward("Coconut Crown", 1, 100),
  reward("Coconut Mocktail", 1, 100),
  reward("Cow Skull", 1, 100),
  reward("Crab Wall Mount", 1, 100),
  reward("Deck Chair", 1, 100),
  reward("Swim Fins", 1, 100),
  reward("Swimming Cap", 1, 100),
  reward("Swimming Goggles", 1, 100),
  reward("Thermometer", 1, 100),
  reward("Tied-Up Towel", 1, 100),
  reward("Tiki Torch", 1, 100),
  reward("Women's Swimsuit", 1, 100),
  reward("Zinc", 1, 100),

  reward("Super Fireworks", 1, 40, "Rare")
];

// ==========================================
// SUPER FIREWORKS
// ==========================================

const FIREWORKS_POOL = [

  reward("Atomic Fireball", 1, 100),
  reward("Barbecue Grill", 1, 100),
  reward("Beach Ball", 1, 100),
  reward("Body Tattoos", 1, 100),
  reward("Bubble Machine", 1, 100),
  reward("Frangipani", 1, 100),

  reward("Beach Blast", 1, 20, "Rare")
];

// ==========================================
// ROLL GOLDEN BOOTY CHEST
// ==========================================

function rollGBC(superChest = false) {

  const probability =
    CONFIG.ghcChance *
    (
      superChest
        ? CONFIG.superGhcMultiplier
        : 1
    );

  if (chance(probability)) {
    return {
      name: "Golden Heart Crystal",
      amount: 1,
      rarity: "Jackpot",
      jackpot: true
    };
  }

  return weightedPick(
    superChest
      ? SGBC_POOL
      : GBC_POOL
  );
}

// ==========================================
// ROLL SUMMER SURPRISE
// ==========================================

function rollSummer() {

  const results = [];

  // Three independent rewards per opening.

  for (let i = 0; i < 3; i++) {

    if (chance(CONFIG.phoenixFragmentChance)) {

      results.push({
        name: "Ultra Red Phoenix Fragment",
        amount: 1,
        rarity: "Jackpot",
        jackpot: true
      });

    } else {

      results.push(
        weightedPick(SUMMER_POOL)
      );

    }
  }

  return results;
}

// ==========================================
// ROLL REWARDS
// ==========================================

function rollRewards(type) {

  switch (type) {

    case "gbc":
      return [rollGBC(false)];

    case "sgbc":
      return [rollGBC(true)];

    case "summer":
      return rollSummer();

    case "fireworks":
      return [
        weightedPick(FIREWORKS_POOL)
      ];

    default:
      throw new Error("Invalid gacha item.");
  }
}

// ==========================================
// COMBINE DUPLICATE ITEMS
// ==========================================

function combineRewards(rewards) {

  const combined = new Map();

  for (const item of rewards) {

    const key = item.name;

    if (combined.has(key)) {

      combined.get(key).amount += item.amount;

    } else {

      combined.set(key, { ...item });

    }
  }

  return [...combined.values()];
}

// ==========================================
// OPEN GACHA
// ==========================================

function openGacha(session) {

  const rewards = rollRewards(
    session.type
  );

  session.opened++;
  session.lastOpened = Date.now();
  session.updatedAt = Date.now();

  let bonus = null;

  // Every 100 GBCs grants one simulated SGBC.

  if (
    session.type === "gbc" &&
    session.opened % 100 === 0
  ) {

    bonus = rollGBC(true);
    session.superChests++;

  }

  for (const item of rewards) {

    session.totalItems += item.amount;

    if (item.jackpot) {
      session.jackpots++;
    }

  }

  if (bonus) {

    session.totalItems += bonus.amount;

    if (bonus.jackpot) {
      session.jackpots++;
    }

  }

  return {
    rewards: combineRewards(rewards),
    bonus
  };
}

// ==========================================
// FORMAT REWARDS
// ==========================================

function formatRewards(rewards) {

  return rewards.map(item => {

    let text =
      `**${item.name}** x${item.amount}`;

    if (item.jackpot) {
      text += " — Jackpot";
    }

    return text;

  }).join("\n");
}

// ==========================================
// BUILD EMBED
// ==========================================

function buildEmbed(session, result) {

  const item = ITEMS[session.type];

  const jackpot =
    result.rewards.some(r => r.jackpot) ||
    result.bonus?.jackpot === true;

  const embed = new EmbedBuilder()

    .setColor(
      jackpot
        ? 0xFFD700
        : item.color
    )

    .setTitle(item.name)

    .setDescription(
      `<@${session.userId}> opened a **${item.name}**.`
    )

    .addFields(
      {
        name: "Rewards",
        value: formatRewards(result.rewards),
        inline: false
      },
      {
        name: "Total Opened",
        value: String(session.opened),
        inline: true
      },
      {
        name: "Total Items",
        value: String(session.totalItems),
        inline: true
      },
      {
        name: "Jackpots",
        value: String(session.jackpots),
        inline: true
      }
    )

    .setFooter({
      text: "For luck testing only | Simulated drop rates"
    });

  if (session.type === "gbc") {

    embed.addFields(
      {
        name: "Super Golden Booty Chest Progress",
        value: `${session.opened % 100}/100`,
        inline: true
      },
      {
        name: "Super Chests Received",
        value: String(session.superChests),
        inline: true
      }
    );

  }

  if (result.bonus) {

    embed.addFields({
      name: "Bonus Super Golden Booty Chest",
      value: formatRewards([result.bonus]),
      inline: false
    });

  }

  if (jackpot) {

    embed.setTitle(
      `${item.name} — Jackpot`
    );

  }

  return embed;
}

// ==========================================
// BUILD BUTTONS
// ==========================================

function buildButtons(session) {

  return new ActionRowBuilder()
    .addComponents(

      new ButtonBuilder()

        .setCustomId(
          `gacha:open:${session.id}:${session.opened}`
        )

        .setLabel("Open Again")

        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()

        .setCustomId(
          `gacha:close:${session.id}:${session.opened}`
        )

        .setLabel("Close")

        .setStyle(ButtonStyle.Secondary)

    );
}

// ==========================================
// REMOVE SESSION
// ==========================================

function removeSession(session) {

  sessions.delete(session.id);

  if (
    activeUsers.get(session.userId) === session.id
  ) {
    activeUsers.delete(session.userId);
  }
}

// ==========================================
// /GACHA COMMAND
// ==========================================

async function execute(interaction) {

  const type = interaction.options.getString(
    "item",
    true
  );

  if (!ITEMS[type]) {

    return interaction.reply({
      content: "Invalid gacha item.",
      ephemeral: true
    });

  }

  const userId = interaction.user.id;

  const oldId = activeUsers.get(userId);

  const oldSession = sessions.get(oldId);

  if (oldSession?.busy) {

    return interaction.reply({
      content: "Please wait for your current opening.",
      ephemeral: true
    });

  }

  if (oldSession) {
    removeSession(oldSession);
  }

  const session = {
    id: randomUUID(),
    userId,
    type,

    opened: 0,
    totalItems: 0,
    jackpots: 0,
    superChests: 0,

    busy: true,

    lastOpened: 0,
    updatedAt: Date.now()
  };

  sessions.set(
    session.id,
    session
  );

  activeUsers.set(
    userId,
    session.id
  );

  try {

    await interaction.deferReply();

    const result = openGacha(session);

    await interaction.editReply({
      embeds: [
        buildEmbed(session, result)
      ],
      components: [
        buildButtons(session)
      ],
      allowedMentions: {
        parse: []
      }
    });

  } catch (error) {

    console.error(
      "[GACHA COMMAND]",
      error
    );

    removeSession(session);

    if (interaction.deferred) {

      await interaction.editReply({
        content: "Unable to open this item.",
        embeds: [],
        components: []
      }).catch(() => {});

    } else if (!interaction.replied) {

      await interaction.reply({
        content: "Unable to open this item.",
        ephemeral: true
      }).catch(() => {});

    }

  } finally {

    session.busy = false;

  }
}

// ==========================================
// GACHA BUTTON HANDLER
// ==========================================

async function handleButton(interaction) {

  if (!interaction.isButton()) return;

  if (
    !interaction.customId.startsWith("gacha:")
  ) return;

  const [
    prefix,
    action,
    sessionId,
    opening
  ] = interaction.customId.split(":");

  const session = sessions.get(
    sessionId
  );

  // SESSION VALIDATION

  if (
    !session ||
    Date.now() - session.updatedAt >
      CONFIG.sessionTimeout
  ) {

    if (session && !session.busy) {
      removeSession(session);
    }

    return interaction.reply({
      content: "This gacha session has expired. Use /gacha again.",
      ephemeral: true
    });

  }

  // OWNER VALIDATION

  if (
    interaction.user.id !== session.userId
  ) {

    return interaction.reply({
      content: "This gacha session belongs to another member.",
      ephemeral: true
    });

  }

  // DUPLICATE INTERACTION PROTECTION

  if (
    session.busy ||
    Number(opening) !== session.opened
  ) {

    return interaction.reply({
      content: "Please wait for the current opening.",
      ephemeral: true
    });

  }

  if (
    action !== "open" &&
    action !== "close"
  ) {

    return interaction.reply({
      content: "Invalid action.",
      ephemeral: true
    });

  }

  // OPENING COOLDOWN

  if (
    action === "open" &&
    Date.now() - session.lastOpened <
      CONFIG.cooldown
  ) {

    return interaction.reply({
      content: "Please wait a moment before opening again.",
      ephemeral: true
    });

  }

  session.busy = true;

  try {

    await interaction.deferUpdate();

    // CLOSE SESSION

    if (action === "close") {

      await interaction.editReply({
        components: []
      });

      removeSession(session);

      return;

    }

    // OPEN ANOTHER ITEM

    const result = openGacha(session);

    await interaction.editReply({

      embeds: [
        buildEmbed(session, result)
      ],

      components: [
        buildButtons(session)
      ],

      allowedMentions: {
        parse: []
      }

    });

  } catch (error) {

    console.error(
      "[GACHA BUTTON]",
      error
    );

    await interaction.followUp({
      content: "Unable to update the gacha session. Use /gacha to start again.",
      ephemeral: true
    }).catch(() => {});

    removeSession(session);

  } finally {

    session.busy = false;

  }
}

// ==========================================
// SESSION CLEANUP
// ==========================================

const cleanup = setInterval(() => {

  const now = Date.now();

  for (const session of sessions.values()) {

    if (session.busy) continue;

    if (
      now - session.updatedAt >
      CONFIG.sessionTimeout
    ) {

      removeSession(session);

    }

  }

}, 60000);

cleanup.unref();

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  execute,
  handleButton
};
