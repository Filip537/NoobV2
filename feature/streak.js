const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

// ==========================================
// CONFIGURATION
// ==========================================

const STREAK_CHANNEL = "1440699324739621066";
const NOTIFICATION_CHANNEL = "1577150826747797605";

const TIMEZONE = "Asia/Vientiane";

const DATA_FILE = path.join(
  __dirname,
  "../data/streaks.json"
);

const MAX_RESTORE_TIME = 24 * 60 * 60 * 1000;

const locks = new Set();
const initialized = new WeakSet();

// ==========================================
// DATABASE
// ==========================================

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    return {
      users: {},
      images: {}
    };
  }

  const data = JSON.parse(
    fs.readFileSync(DATA_FILE, "utf8")
  );

  data.users ||= {};
  data.images ||= {};

  return data;
}

function saveData(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), {
    recursive: true
  });

  const temp = DATA_FILE + ".tmp";

  fs.writeFileSync(
    temp,
    JSON.stringify(data, null, 2)
  );

  fs.renameSync(temp, DATA_FILE);
}

// ==========================================
// DATE SYSTEM
// ==========================================

function getDay(timestamp = Date.now()) {
  const parts = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }
  ).formatToParts(new Date(timestamp));

  const get = type =>
    parts.find(p => p.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function getMonth() {
  return getDay().slice(0, 7);
}

function dayDifference(first, second) {
  return Math.round(
    (
      Date.parse(second + "T00:00:00Z") -
      Date.parse(first + "T00:00:00Z")
    ) / 86400000
  );
}

// ==========================================
// USER DATA
// ==========================================

function getUser(data, userId) {
  if (!data.users[userId]) {
    data.users[userId] = {
      streak: 0,
      best: 0,
      lastDay: null,
      restores: 0,
      restoreMonth: getMonth(),
      pending: null
    };
  }

  const user = data.users[userId];

  user.streak = Number(user.streak || 0);
  user.best = Number(user.best || 0);

  if (user.restoreMonth !== getMonth()) {
    user.restoreMonth = getMonth();
    user.restores = 0;
  }

  user.restores = Number(user.restores || 0);

  return user;
}

function getRestoreLimit(streak) {
  if (streak >= 100) return 6;
  if (streak >= 50) return 5;
  if (streak >= 20) return 4;

  return 3;
}

// ==========================================
// SCREENSHOT DETECTION
// ==========================================

function isScreenshot(attachment) {
  const type = String(
    attachment.contentType || ""
  ).toLowerCase();

  const name = String(
    attachment.name || ""
  ).toLowerCase();

  return (
    type.startsWith("image/") ||
    /\.(png|jpe?g|jfif|webp|gif|bmp|heic|heif|tiff?|avif|ico)$/i.test(name)
  );
}

async function getImageHash(attachment) {
  const response = await fetch(
    attachment.url,
    {
      signal: AbortSignal.timeout(20000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `Screenshot download failed: ${response.status}`
    );
  }

  const buffer = Buffer.from(
    await response.arrayBuffer()
  );

  return crypto
    .createHash("sha256")
    .update(buffer)
    .digest("hex");
}

// ==========================================
// REACTIONS
// ==========================================

async function react(message, emoji) {
  try {
    await message.react(emoji);
  } catch (error) {
    console.error(
      "[STREAK] Reaction failed:",
      error.message
    );
  }
}

// ==========================================
// NOTIFICATION SYSTEM
// ==========================================

async function sendNotification(
  client,
  userId,
  user,
  type,
  components = []
) {
  const channel = await client.channels.fetch(
    NOTIFICATION_CHANNEL
  );

  if (!channel || !channel.isTextBased()) {
    throw new Error(
      "Invalid streak notification channel."
    );
  }

  let title;
  let description;
  let color;

  switch (type) {
    case "first":
      title = "🔥 Streak Started!";
      description =
        `<@${userId}> has started a rating streak!`;
      color = 0xff9500;
      break;

    case "continued":
      title = "🔥 Streak Continued!";
      description =
        `<@${userId}> has successfully continued their streak!`;
      color = 0xff6600;
      break;

    case "restore":
      title = "🔥 Streak Restored!";
      description =
        `<@${userId}> has successfully restored their streak!`;
      color = 0x57f287;
      break;

    case "broken":
      title = "💔 Streak Broken";
      description =
        `<@${userId}> missed their daily streak.\n\n` +
        "You can restore your streak using the button below.";
      color = 0xed4245;
      break;

    case "reset":
      title = "🔥 New Streak Started";
      description =
        `<@${userId}> has started a new streak.`;
      color = 0xff9500;
      break;

    default:
      title = "Rating Streak";
      description = `<@${userId}>`;
      color = 0xff9500;
  }

  const limit = getRestoreLimit(user.streak);

  const remaining = Math.max(
    0,
    limit - user.restores
  );

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setDescription(description)
    .setColor(color)
    .addFields(
      {
        name: "Current Streak",
        value: `🔥 **${user.streak}**`,
        inline: true
      },
      {
        name: "Highest Streak",
        value: `**${user.best}**`,
        inline: true
      },
      {
        name: "Restores Remaining",
        value: `**${remaining}/${limit}**`,
        inline: true
      }
    )
    .setFooter({
      text: "NoobV2 • Rating Streaks"
    })
    .setTimestamp();

  const sent = await channel.send({
    content: `<@${userId}>`,
    embeds: [embed],
    components,
    allowedMentions: {
      users: [userId],
      roles: [],
      repliedUser: false
    }
  });

  console.log(
    `[STREAK] Notification sent: ${sent.id}`
  );

  return sent;
}

// ==========================================
// SAFE NOTIFICATION FALLBACK
// ==========================================

async function notify(
  client,
  message,
  user,
  type,
  components = []
) {
  try {
    return await sendNotification(
      client,
      message.author.id,
      user,
      type,
      components
    );
  } catch (error) {
    console.error(
      "[STREAK] Notification failed:",
      error
    );

    // Fallback if notification channel fails
    try {
      return await message.reply({
        content:
          `🔥 Current streak: **${user.streak}**\n` +
          (
            type === "broken"
              ? "Your streak is eligible for restoration."
              : "Your screenshot has been accepted."
          ),
        components,
        allowedMentions: {
          repliedUser: true
        }
      });
    } catch (fallbackError) {
      console.error(
        "[STREAK] Fallback failed:",
        fallbackError
      );
    }
  }
}

// ==========================================
// RESTORE BUTTONS
// ==========================================

function restoreButtons(userId, token) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(
          `ratingstreak_restore_${userId}_${token}`
        )
        .setLabel("Restore Streak")
        .setEmoji("🔥")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId(
          `ratingstreak_reset_${userId}_${token}`
        )
        .setLabel("Start Over")
        .setStyle(ButtonStyle.Secondary)
    )
  ];
}

// ==========================================
// SCREENSHOT SUBMISSION
// ==========================================

async function handleMessage(client, message) {
  if (!message.guild) return;
  if (message.author.bot) return;

  if (message.channel.id !== STREAK_CHANNEL) {
    return;
  }

  const attachments = [
    ...message.attachments.values()
  ].filter(isScreenshot);

  // Ignore messages without screenshot files
  if (!attachments.length) return;

  const userId = message.author.id;

  if (locks.has(userId)) return;

  locks.add(userId);

  try {
    const hashes = [];

    for (const attachment of attachments) {
      hashes.push(
        await getImageHash(attachment)
      );
    }

    const data = loadData();
    const user = getUser(data, userId);
    const today = getDay();

    // Already submitted today
    if (user.lastDay === today) {
      await react(message, "☑️");

      await message.reply({
        content:
          "You have already submitted your streak today.",
        allowedMentions: {
          repliedUser: false
        }
      });

      return;
    }

    // Prevent duplicate screenshots
    const duplicate = hashes.some(
      hash => Boolean(data.images[hash])
    );

    if (duplicate) {
      await react(message, "❌");

      await message.reply({
        content:
          "This screenshot has already been submitted. " +
          "Please upload a new screenshot.",
        allowedMentions: {
          repliedUser: false
        }
      });

      return;
    }

    // Existing pending restoration
    if (user.pending) {
      if (
        Date.now() < user.pending.expiresAt &&
        user.pending.day === today
      ) {
        await message.reply({
          content:
            "You already have a pending streak restoration. " +
            "Please use the Restore Streak or Start Over button.",
          components: restoreButtons(
            userId,
            user.pending.token
          ),
          allowedMentions: {
            repliedUser: false
          }
        });

        return;
      }

      user.pending = null;
    }

    let type = "first";
    let components = [];

    const difference = user.lastDay
      ? dayDifference(user.lastDay, today)
      : null;

    // First streak
    if (!user.lastDay || user.streak === 0) {
      user.streak = 1;
      user.lastDay = today;

      type = "first";
    }

    // Continue streak
    else if (difference === 1) {
      user.streak += 1;
      user.lastDay = today;

      type = "continued";
    }

    // Missed exactly one day
    else if (
      difference === 2 &&
      user.restores < getRestoreLimit(user.streak)
    ) {
      const token = crypto
        .randomBytes(6)
        .toString("hex");

      user.pending = {
        token,
        day: today,
        oldStreak: user.streak,
        expiresAt: Date.now() + MAX_RESTORE_TIME
      };

      type = "broken";

      components = restoreButtons(
        userId,
        token
      );
    }

    // Reset streak
    else {
      user.streak = 1;
      user.lastDay = today;
      user.pending = null;

      type = "reset";
    }

    user.best = Math.max(
      user.best,
      user.streak
    );

    for (const hash of hashes) {
      data.images[hash] = {
        userId,
        messageId: message.id,
        timestamp: Date.now()
      };
    }

    saveData(data);

    // Notification is sent before reaction
    await notify(
      client,
      message,
      user,
      type,
      components
    );

    await react(
      message,
      type === "broken" ? "💔" : "🔥"
    );

    console.log(
      `[STREAK] ${message.author.username}: ` +
      `${user.streak} | ${type}`
    );

  } catch (error) {
    console.error(
      "[STREAK] Submission error:",
      error
    );

    await react(message, "❌");

    await message.reply({
      content:
        "Unable to process your screenshot. " +
        "Please try again or contact an administrator.",
      allowedMentions: {
        repliedUser: false
      }
    }).catch(console.error);

  } finally {
    locks.delete(userId);
  }
}

// ==========================================
// RESTORE INTERACTIONS
// ==========================================

async function handleInteraction(
  client,
  interaction
) {
  if (!interaction.isButton()) return;

  const match = interaction.customId.match(
    /^ratingstreak_(restore|reset)_(\d+)_(\w+)$/
  );

  if (!match) return;

  const [, action, userId, token] = match;

  if (interaction.user.id !== userId) {
    return interaction.reply({
      content:
        "This streak does not belong to you.",
      ephemeral: true
    });
  }

  if (locks.has(userId)) {
    return interaction.reply({
      content:
        "Your streak is currently being processed.",
      ephemeral: true
    });
  }

  locks.add(userId);

  try {
    await interaction.deferUpdate();

    const data = loadData();
    const user = getUser(data, userId);
    const pending = user.pending;

    if (
      !pending ||
      pending.token !== token ||
      pending.expiresAt < Date.now() ||
      pending.day !== getDay()
    ) {
      await interaction.editReply({
        components: []
      });

      return interaction.followUp({
        content:
          "This restoration request is no longer available.",
        ephemeral: true
      });
    }

    let type;

    if (action === "restore") {
      const limit = getRestoreLimit(
        pending.oldStreak
      );

      if (user.restores >= limit) {
        return interaction.followUp({
          content:
            "You have used all your monthly restorations.",
          ephemeral: true
        });
      }

      user.streak = pending.oldStreak + 1;
      user.restores += 1;

      type = "restore";

    } else {
      user.streak = 1;

      type = "reset";
    }

    user.lastDay = pending.day;

    user.best = Math.max(
      user.best,
      user.streak
    );

    user.pending = null;

    saveData(data);

    await interaction.editReply({
      components: []
    }).catch(console.error);

    try {
      await sendNotification(
        client,
        userId,
        user,
        type
      );
    } catch (error) {
      console.error(
        "[STREAK] Restore notification failed:",
        error
      );
    }

    await interaction.followUp({
      content:
        action === "restore"
          ? `🔥 Streak restored! Current streak: **${user.streak}**`
          : "🔥 Your new streak has started!",
      ephemeral: true
    });

  } catch (error) {
    console.error(
      "[STREAK] Interaction error:",
      error
    );

    const payload = {
      content:
        "Unable to process your streak restoration.",
      ephemeral: true
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp(payload)
        .catch(console.error);
    } else {
      await interaction.reply(payload)
        .catch(console.error);
    }

  } finally {
    locks.delete(userId);
  }
}

// ==========================================
// INITIALIZATION
// ==========================================

function init(client) {
  if (initialized.has(client)) return;

  initialized.add(client);

  client.on("messageCreate", message => {
    handleMessage(client, message)
      .catch(error => {
        console.error(
          "[STREAK] Message handler:",
          error
        );
      });
  });

  client.on("interactionCreate", interaction => {
    handleInteraction(client, interaction)
      .catch(error => {
        console.error(
          "[STREAK] Interaction handler:",
          error
        );
      });
  });

  console.log(
    "[STREAK] Rating streak system initialized."
  );

  console.log(
    `[STREAK] Submission channel: ${STREAK_CHANNEL}`
  );

  console.log(
    `[STREAK] Notification channel: ${NOTIFICATION_CHANNEL}`
  );
}

module.exports = {
  init
};
