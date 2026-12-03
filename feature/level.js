const fs = require("fs");
const path = require("path");

const levelFile = path.join(__dirname, "..", "levels.json");
const migrationFile = path.join(__dirname, "..", "arcane-migration.json");

const GUILD_ID = "1411983843442823272";
const LEVEL_CHANNEL_ID = "1439934982847205490";
const ARCANE_CHANNEL_ID = "1439934982847205490";
const ARCANE_BOT_ID = "437808476106784770";
const LEVEL_5_ROLE_ID = "1485405233990467735";
const MAX_LEVEL = 150;

const LEVEL_ROLES = [
  { level: 5, roleId: "1485405233990467735" },
  { level: 10, roleId: "1551190845825220669" },
  { level: 20, roleId: "1451111483269447866" },
  { level: 40, roleId: "1451111522339389493" }
];

const XP_COOLDOWN = 60 * 1000;
const MIN_XP = 5;
const MAX_XP = 10;
const xpCooldowns = new Map();

let migrationPromise = null;
let migrationCompleted = false;

function loadLevels() {
  try {
    if (!fs.existsSync(levelFile)) {
      fs.writeFileSync(levelFile, "{}");
      return {};
    }

    const raw = fs.readFileSync(levelFile, "utf8").trim();

    if (!raw) {
      throw new Error("levels.json is empty");
    }

    const data = JSON.parse(raw);

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid level data");
    }

    return data;
  } catch (error) {
    console.error("[LEVEL] Failed to load data:", error);
    return null;
  }
}

function saveLevels(data) {
  try {
    const tempFile = `${levelFile}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2));
    fs.renameSync(tempFile, levelFile);
    return true;
  } catch (error) {
    console.error("[LEVEL] Failed to save data:", error);
    return false;
  }
}

function getXPNeeded(level) {
  const earlyLevels = {
    0: 15,
    1: 25,
    2: 40,
    3: 60,
    4: 100
  };

  if (level >= MAX_LEVEL) return 0;
  if (level < 5) return earlyLevels[level];

  return Math.floor(200 + Math.pow(level, 1.7) * 15);
}

function getRandomXP() {
  return Math.floor(Math.random() * (MAX_XP - MIN_XP + 1)) + MIN_XP;
}

function parseArcaneMessage(message) {
  if (message.author.id !== ARCANE_BOT_ID) return [];

  const parts = [message.content || ""];

  for (const embed of message.embeds || []) {
    parts.push(embed.title || "");
    parts.push(embed.description || "");

    for (const field of embed.fields || []) {
      parts.push(field.name || "");
      parts.push(field.value || "");
    }
  }

  const content = parts.join("\n")
    .replace(/\*/g, "")
    .replace(/`/g, "");

  const matches = content.matchAll(/<@!?(\d+)>\s+has reached level\s+(\d+)/gi);
  const results = [];

  for (const match of matches) {
    const userId = match[1];
    const level = Number(match[2]);

    if (!Number.isSafeInteger(level) || level < 1) continue;

    results.push({
      userId,
      level: Math.min(level, MAX_LEVEL)
    });
  }

  return results;
}

async function importArcaneLevels(client) {
  if (migrationCompleted) return true;
  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    try {
      if (fs.existsSync(migrationFile) && fs.existsSync(levelFile)) {
        const report = JSON.parse(fs.readFileSync(migrationFile, "utf8"));

        if (
          report.completed === true &&
          report.guildId === GUILD_ID &&
          report.channelId === ARCANE_CHANNEL_ID &&
          loadLevels() !== null
        ) {
          migrationCompleted = true;
          return true;
        }
      }

      console.log("[ARCANE] Starting level migration...");

      const guild = await client.guilds.fetch(GUILD_ID);
      const channel = await guild.channels.fetch(ARCANE_CHANNEL_ID);

      if (!channel || !channel.messages) {
        throw new Error("Arcane level channel not found");
      }

      const imported = new Map();
      let before;
      let scanned = 0;
      let matched = 0;

      while (true) {
        const messages = await channel.messages.fetch({
          limit: 100,
          cache: false,
          ...(before ? { before } : {})
        });

        if (!messages.size) break;

        for (const message of messages.values()) {
          scanned++;

          for (const result of parseArcaneMessage(message)) {
            matched++;
            const previous = imported.get(result.userId) || 0;
            imported.set(result.userId, Math.max(previous, result.level));
          }
        }

        before = messages.last().id;

        if (scanned % 1000 === 0) {
          console.log(`[ARCANE] Scanned ${scanned} messages...`);
        }

        if (messages.size < 100) break;
      }

      if (matched === 0) {
        throw new Error("No Arcane announcements matched. Check bot ID and message format.");
      }

      const arcaneLevels = new Map(imported);
      const members = await guild.members.fetch();
      let roleFallbacks = 0;

      for (const member of members.values()) {
        if (member.user.bot || !member.roles.cache.has(LEVEL_5_ROLE_ID)) continue;

        if ((imported.get(member.id) || 0) < 5) {
          imported.set(member.id, 5);
          roleFallbacks++;
        }
      }

      for (const userId of imported.keys()) {
        const member = members.get(userId);

        if (!member || member.user.bot) {
          imported.delete(userId);
        }
      }

      const levels = loadLevels();

      if (levels === null) {
        throw new Error("Unable to load existing levels.json");
      }

      const backupFile = `${levelFile}.backup-${Date.now()}`;
      fs.copyFileSync(levelFile, backupFile);

      let updated = 0;
      let preserved = 0;
      const reportUsers = {};

      for (const [userId, importedLevel] of imported) {
        if (!levels[userId]) {
          levels[userId] = { level: 0, xp: 0, wl: 0 };
        }

        const userData = levels[userId];

        if (
          !Number.isInteger(userData.level) ||
          userData.level < 0 ||
          !Number.isFinite(userData.xp) ||
          userData.xp < 0
        ) {
          throw new Error(`Invalid existing data: ${userId}`);
        }

        const previousLevel = userData.level;

        if (importedLevel > previousLevel) {
          userData.level = importedLevel;
          userData.xp = 0;
          updated++;
        } else {
          preserved++;
        }

        userData.arcaneLevel = arcaneLevels.get(userId) || 0;
        userData.importedLevel = importedLevel;
        userData.levelSource =
          arcaneLevels.has(userId) && arcaneLevels.get(userId) >= importedLevel
            ? "Arcane"
            : "Level 5 Role";

        reportUsers[userId] = {
          arcaneLevel: userData.arcaneLevel,
          importedLevel,
          previousLevel,
          finalLevel: userData.level,
          source: userData.levelSource
        };
      }

      if (!saveLevels(levels)) {
        throw new Error("Failed to save imported levels");
      }

      const report = {
        completed: true,
        guildId: GUILD_ID,
        channelId: ARCANE_CHANNEL_ID,
        completedAt: new Date().toISOString(),
        scannedMessages: scanned,
        matchedAnnouncements: matched,
        importedUsers: imported.size,
        roleFallbacks,
        updatedUsers: updated,
        preservedUsers: preserved,
        backupFile,
        users: reportUsers
      };

      fs.writeFileSync(migrationFile, JSON.stringify(report, null, 2));
      migrationCompleted = true;

      console.log("[ARCANE] Migration completed!");
      console.log(`[ARCANE] Messages scanned: ${scanned}`);
      console.log(`[ARCANE] Announcements matched: ${matched}`);
      console.log(`[ARCANE] Members imported: ${imported.size}`);
      console.log(`[ARCANE] Level 5 fallbacks: ${roleFallbacks}`);
      console.log(`[ARCANE] Levels updated: ${updated}`);
      console.log(`[ARCANE] Existing levels preserved: ${preserved}`);

      return true;
    } catch (error) {
      console.error("[ARCANE] Migration failed:", error);
      return false;
    }
  })();

  try {
    return await migrationPromise;
  } finally {
    migrationPromise = null;
  }
}

async function updateLevelRoles(member, level) {
  if (!member) return;

  for (const levelRole of LEVEL_ROLES) {
    if (level < levelRole.level) continue;

    try {
      const role = member.guild.roles.cache.get(levelRole.roleId);

      if (!role || member.roles.cache.has(levelRole.roleId)) continue;

      await member.roles.add(role, `Level ${levelRole.level} reward`);
      console.log(
        `[LEVEL] Granted level ${levelRole.level} role to ${member.user.username}`
      );
    } catch (error) {
      console.error("[LEVEL] Failed to update role:", error);
    }
  }
}

async function sendLevelUpMessage(message, level) {
  try {
    const channel = await message.guild.channels
      .fetch(LEVEL_CHANNEL_ID)
      .catch(() => null);

    if (!channel || !channel.isTextBased()) {
      console.error("[LEVEL] Announcement channel not found");
      return;
    }

    await channel.send({
      content: `<@${message.author.id}> has reached level **${level}**. GG!`,
      allowedMentions: {
        parse: [],
        users: [message.author.id],
        roles: [],
        repliedUser: false
      }
    });
  } catch (error) {
    console.error("[LEVEL] Announcement failed:", error);
  }
}

async function handleLevelXP(message) {
  if (!message.guild || message.guild.id !== GUILD_ID) return;
  if (message.author.bot || message.webhookId) return;
  if (message.channel.id === LEVEL_CHANNEL_ID) return;

  const ready = await importArcaneLevels(message.client);
  if (!ready) return;

  const userId = message.author.id;
  const now = Date.now();
  const lastXP = xpCooldowns.get(userId);

  if (lastXP && now - lastXP < XP_COOLDOWN) return;

  const levels = loadLevels();
  if (levels === null) return;

  if (!levels[userId]) {
    levels[userId] = { level: 0, xp: 0, wl: 0 };
  }

  const userData = levels[userId];

  if (
    !Number.isInteger(userData.level) ||
    userData.level < 0 ||
    !Number.isFinite(userData.xp) ||
    userData.xp < 0
  ) {
    console.error(`[LEVEL] Invalid data for ${userId}`);
    return;
  }

  xpCooldowns.set(userId, now);

  const cooldownTimer = setTimeout(() => {
    if (xpCooldowns.get(userId) === now) {
      xpCooldowns.delete(userId);
    }
  }, XP_COOLDOWN);

  cooldownTimer.unref();

  if (userData.level >= MAX_LEVEL) {
    await updateLevelRoles(message.member, userData.level);
    return;
  }

  const previousLevel = userData.level;
  userData.xp += getRandomXP();

  while (userData.level < MAX_LEVEL && userData.xp >= getXPNeeded(userData.level)) {
    userData.xp -= getXPNeeded(userData.level);
    userData.level++;
  }

  if (userData.level >= MAX_LEVEL) {
    userData.xp = 0;
  }

  if (!saveLevels(levels)) {
    xpCooldowns.delete(userId);
    return;
  }

  await updateLevelRoles(message.member, userData.level);

  if (userData.level > previousLevel) {
    await sendLevelUpMessage(message, userData.level);
  }
}

function getUserLevel(userId) {
  const levels = loadLevels();
  const userData = levels?.[userId] || { level: 0, xp: 0, wl: 0 };

  return {
    ...userData,
    requiredXP: getXPNeeded(userData.level)
  };
}

async function handleTestLevel(interaction) {
  if (interaction.commandName !== "testlevel") return;

  if (interaction.guildId !== GUILD_ID || !interaction.memberPermissions?.has(8n)) {
    return interaction.reply({
      content: "Administrator only.",
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const user = interaction.options.getUser("user", true);

    if (!migrationCompleted) {
      return interaction.editReply({
        content:
          "Arcane migration has not completed yet. " +
          "Check the bot console or wait for the import to finish."
      });
    }

    const levels = loadLevels();

    if (levels === null) {
      throw new Error("Unable to read levels.json");
    }

    const data = levels[user.id];

    if (!data) {
      return interaction.editReply({
        content: "No saved level data found for this member."
      });
    }

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const requiredXP = getXPNeeded(data.level);
    const remainingXP = Math.max(0, requiredXP - data.xp);
    const estimatedMessages = Math.ceil(remainingXP / ((MIN_XP + MAX_XP) / 2));
    const importedLevel = data.importedLevel || 0;
    const verified = importedLevel > 0 && data.level >= importedLevel;

    const status = verified
      ? "Imported level verified"
      : importedLevel > 0
        ? "Imported level mismatch"
        : "No imported level recorded";

    const eligibleRoles = LEVEL_ROLES.filter(reward => data.level >= reward.level);

    const roleStatus = eligibleRoles.length
      ? eligibleRoles.map(reward => {
          const hasRole = member?.roles.cache.has(reward.roleId);
          return `${hasRole ? "✅" : "❌"} Level ${reward.level}: <@&${reward.roleId}>`;
        }).join("\n")
      : "No reward roles unlocked yet.";

    await interaction.editReply({
      embeds: [{
        title: "Level System Test",
        color: verified ? 0x57F287 : 0xFEE75C,
        thumbnail: { url: user.displayAvatarURL() },
        fields: [
          { name: "Member", value: `<@${user.id}>` },
          {
            name: "Arcane Level",
            value: data.arcaneLevel ? String(data.arcaneLevel) : "Not found",
            inline: true
          },
          {
            name: "Imported Level",
            value: importedLevel ? String(importedLevel) : "Not found",
            inline: true
          },
          {
            name: "Current NoobV2 Level",
            value: String(data.level),
            inline: true
          },
          {
            name: "Current XP",
            value: `${data.xp.toLocaleString()} XP`,
            inline: true
          },
          {
            name: "XP Until Next Level",
            value: `${remainingXP.toLocaleString()} XP`,
            inline: true
          },
          {
            name: "Estimated Messages",
            value: estimatedMessages.toLocaleString(),
            inline: true
          },
          {
            name: "Next Level",
            value: data.level >= MAX_LEVEL
              ? "Maximum level reached"
              : String(data.level + 1),
            inline: true
          },
          {
            name: "Level Source",
            value: data.levelSource || "NoobV2",
            inline: true
          },
          { name: "Reward Roles", value: roleStatus },
          { name: "Status", value: status }
        ],
        footer: { text: "Read-only test | No XP or levels modified" },
        timestamp: new Date().toISOString()
      }],
      allowedMentions: { parse: [] }
    });
  } catch (error) {
    console.error("[TESTLEVEL]", error);

    await interaction.editReply({
      content: `Level test failed: ${error.message}`
    }).catch(console.error);
  }
}

function chargeSurgeryXP(userId, guildId) {
  const COST = 50;

  if (guildId !== GUILD_ID) {
    return {
      success: false,
      message: "The XP system is unavailable in this server."
    };
  }

  const levels = loadLevels();

  if (levels === null) {
    return {
      success: false,
      message: "Unable to access the XP database."
    };
  }

  if (!levels[userId]) {
    levels[userId] = {
      level: 0,
      xp: 0,
      wl: 0
    };
  }

  const data = levels[userId];

  if (!Number.isFinite(data.xp) || data.xp < 0) {
    return {
      success: false,
      message: "Invalid XP balance."
    };
  }

  const firstUse = data.freeSurgeryUsed !== true;
  const cost = firstUse ? 0 : COST;

  if (data.xp < cost) {
    return {
      success: false,
      message:
        `You need **50 XP** to select a malady.\n` +
        `Current XP: **${data.xp} XP**\n` +
        `Missing: **${cost - data.xp} XP**`
    };
  }

  data.xp -= cost;
  data.freeSurgeryUsed = true;

  if (!saveLevels(levels)) {
    return {
      success: false,
      message: "Unable to save your XP balance."
    };
  }

  return {
    success: true,
    free: firstUse,
    cost,
    remainingXP: data.xp
  };
}


// ==========================================
// SURGERY ECONOMY
// ==========================================

const SURGERY_REWARDS = {
  0:   { wl: 0,   xp: 10 },
  5:   { wl: 8,   xp: 15 },
  10:  { wl: 16,  xp: 20 },
  25:  { wl: 40,  xp: 35 },
  50:  { wl: 80,  xp: 50 },
  100: { wl: 160, xp: 75 }
};

// Custom simulated surgery item rewards.

const SURGERY_ITEMS = [
  {
    key: "surgicalMask",
    name: "Surgical Mask",
    rarity: "Common",
    weight: 2200
  },
  {
    key: "surgicalCap",
    name: "Surgical Cap",
    rarity: "Common",
    weight: 2200
  },
  {
    key: "surgicalGown",
    name: "Surgical Gown",
    rarity: "Common",
    weight: 2100
  },
  {
    key: "hospitalBed",
    name: "Hospital Bed",
    rarity: "Uncommon",
    weight: 1250
  },
  {
    key: "medicalScarf",
    name: "Medical Scarf",
    rarity: "Uncommon",
    weight: 1250
  },
  {
    key: "surgeonMask",
    name: "Surgeon Mask",
    rarity: "Rare",
    weight: 400
  },
  {
    key: "surgeonCap",
    name: "Surgeon Cap",
    rarity: "Rare",
    weight: 400
  },
  {
    key: "surgeryCollectible",
    name: "Surgery Collectible",
    rarity: "Epic",
    weight: 190
  },
  {
    key: "thingamabob",
    name: "Thingamabob",
    rarity: "Legendary",
    weight: 10
  }
];

function rollSurgeryItem() {
  const total = SURGERY_ITEMS.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  let roll = require("crypto").randomInt(total);

  for (const item of SURGERY_ITEMS) {
    roll -= item.weight;

    if (roll < 0) {
      return { ...item, amount: 1 };
    }
  }

  return {
    ...SURGERY_ITEMS[0],
    amount: 1
  };
}

// ==========================================
// START SURGERY PAYMENT
// ==========================================

function startSurgeryPayment(
  userId,
  guildId,
  sessionId,
  amount = 0,
  customMalady = false
) {
  amount = Number(amount);

  if (guildId !== GUILD_ID) {
    return {
      success: false,
      message: "Surgery rewards are unavailable in this server."
    };
  }

  if (!Object.hasOwn(SURGERY_REWARDS, amount)) {
    return {
      success: false,
      message: "Invalid surgery amount."
    };
  }

  const levels = loadLevels();

  if (!levels) {
    return {
      success: false,
      message: "Unable to access your balance."
    };
  }

  if (!levels[userId]) {
    levels[userId] = {
      level: 0,
      xp: 0,
      wl: 0,
      items: {}
    };
  }

  const data = levels[userId];

  const balance = Number(data.wl || 0);
  const xp = Number(data.xp || 0);

  if (
    !Number.isSafeInteger(balance) ||
    balance < 0 ||
    !Number.isFinite(xp) ||
    xp < 0
  ) {
    return {
      success: false,
      message: "Invalid account balance."
    };
  }

  if (balance < amount) {
    return {
      success: false,
      message:
        `You do not have enough World Locks.\n` +
        `Required: ${amount} WLs\n` +
        `Balance: ${balance} WLs`
    };
  }

  const freeSelection =
    customMalady &&
    data.freeSurgeryUsed !== true;

  const xpCost =
    customMalady && !freeSelection
      ? 50
      : 0;

  if (xp < xpCost) {
    return {
      success: false,
      message:
        `You need ${xpCost} XP to select this malady.\n` +
        `Current XP: ${xp}`
    };
  }

  data.surgeryPayments ??= {};

  if (data.surgeryPayments[sessionId]) {
    return {
      success: false,
      message: "This surgery has already been started."
    };
  }

  data.wl = balance - amount;
  data.xp = xp - xpCost;

  if (customMalady) {
    data.freeSurgeryUsed = true;
  }

  data.surgeryPayments[sessionId] = {
    amount,
    xpCost,
    freeSelection,
    status: "active",
    createdAt: Date.now()
  };

  if (!saveLevels(levels)) {
    return {
      success: false,
      message: "Unable to save your surgery payment."
    };
  }

  return {
    success: true,
    amount,
    xpCost,
    freeSelection,
    balance: data.wl,
    remainingXP: data.xp
  };
}

// ==========================================
// REFUND FAILED INITIALIZATION
// ==========================================

function refundSurgeryPayment(userId, sessionId) {
  const levels = loadLevels();

  if (!levels) return false;

  const data = levels[userId];

  const payment =
    data?.surgeryPayments?.[sessionId];

  if (!payment || payment.status !== "active") {
    return false;
  }

  data.wl =
    Number(data.wl || 0) + payment.amount;

  data.xp =
    Number(data.xp || 0) + payment.xpCost;

  if (payment.freeSelection) {
    data.freeSurgeryUsed = false;
  }

  payment.status = "refunded";
  payment.finishedAt = Date.now();

  return saveLevels(levels);
}

// ==========================================
// COMPLETE SURGERY
// ==========================================

function completeSurgeryPayment(
  userId,
  sessionId,
  successful
) {
  const levels = loadLevels();

  if (!levels) {
    return {
      success: false,
      message: "Unable to access the reward database."
    };
  }

  const data = levels[userId];

  const payment =
    data?.surgeryPayments?.[sessionId];

  if (!payment) {
    return {
      success: false,
      message: "Surgery payment record not found."
    };
  }

  // Prevent duplicate rewards.

  if (payment.status === "completed") {
    return {
      success: true,
      duplicate: true,
      ...payment.result
    };
  }

  if (payment.status !== "active") {
    return {
      success: false,
      message: "This surgery is no longer active."
    };
  }

  if (!successful) {
    payment.status = "failed";
    payment.finishedAt = Date.now();

    return {
      success: saveLevels(levels),
      lost: payment.amount
    };
  }

  const reward =
    SURGERY_REWARDS[payment.amount];

  const item = rollSurgeryItem();

  const oldLevel = Number(data.level || 0);

  data.level = oldLevel;

  data.wl =
    Number(data.wl || 0) + reward.wl;

  data.xp =
    Number(data.xp || 0) + reward.xp;

  data.items ??= {};

  data.items[item.key] =
    Number(data.items[item.key] || 0) + 1;

  // Process level progression.

  while (data.level < MAX_LEVEL) {
    const needed = getXPNeeded(data.level);

    if (needed <= 0 || data.xp < needed) {
      break;
    }

    data.xp -= needed;
    data.level++;
  }

  if (data.level >= MAX_LEVEL) {
    data.level = MAX_LEVEL;
    data.xp = 0;
  }

  const result = {
    wl: reward.wl,
    xp: reward.xp,
    profit: reward.wl - payment.amount,
    amount: payment.amount,
    balance: data.wl,
    oldLevel,
    newLevel: data.level,
    item
  };

  payment.status = "completed";
  payment.finishedAt = Date.now();
  payment.result = result;

  if (!saveLevels(levels)) {
    return {
      success: false,
      message: "Unable to save surgery rewards."
    };
  }

  return {
    success: true,
    ...result
  };
}


module.exports = {
  handleLevelXP,
  handleMessage: handleLevelXP,
  getUserLevel,
  getXPNeeded,
  updateLevelRoles,
  importArcaneLevels,
  handleTestLevel,
  chargeSurgeryXP,

  startSurgeryPayment,
  refundSurgeryPayment,
  completeSurgeryPayment,

  SURGERY_REWARDS,
  SURGERY_ITEMS,

  MAX_LEVEL
};
