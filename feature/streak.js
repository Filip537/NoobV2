const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

// ==========================================
// CONFIGURATION
// ==========================================

const STREAK_CHANNEL = "1440699324739621066";
const NOTIFICATION_CHANNEL = "1577150826747797605";
const TEST_USER_ID = "1108921222030426172";
const TIMEZONE = "Asia/Vientiane";

const DATA_FILE = path.join(
  __dirname,
  "../data/streaks.json"
);

const RESTORE_DURATION = 24 * 60 * 60 * 1000;

const initialized = new WeakSet();

let queue = Promise.resolve();

// ==========================================
// QUEUE SYSTEM
// ==========================================

function enqueue(callback) {
  const task = queue.then(callback);

  queue = task.catch(error => {
    console.error("[STREAK]", error);
  });

  return task;
}

// ==========================================
// DATABASE
// ==========================================

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    return {
      users: {},
      images: {},
      notifications: {}
    };
  }

  const data = JSON.parse(
    fs.readFileSync(DATA_FILE, "utf8")
  );

  data.users ||= {};
  data.images ||= {};
  data.notifications ||= {};

  return data;
}

function saveData(data) {
  fs.mkdirSync(
    path.dirname(DATA_FILE),
    { recursive: true }
  );

  const temp = DATA_FILE + ".tmp";

  fs.writeFileSync(
    temp,
    JSON.stringify(data, null, 2),
    "utf8"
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

  return (
    `${get("year")}-` +
    `${get("month")}-` +
    `${get("day")}`
  );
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
      total: 0,
      lastDay: null,
      restores: 0,
      restoreMonth: getMonth(),
      pending: null
    };
  }

  const user = data.users[userId];

  // Support previous database versions

  user.streak = Number(
    user.streak || 0
  );

  user.best = Number(
    user.best ?? user.highest ?? 0
  );

  user.total = Number(
    user.total || 0
  );

  user.lastDay =
    user.lastDay ?? user.lastDate ?? null;

  user.restores = Number(
    user.restores ?? user.restoresUsed ?? 0
  );

  if (user.restoreMonth !== getMonth()) {
    user.restoreMonth = getMonth();
    user.restores = 0;
  }

  return user;
}

// ==========================================
// RESTORATION LIMITS
// ==========================================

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
    /\.(png|jpg|jpeg|jfif|webp|heic|heif|bmp|tiff|tif|avif|gif|ico)$/i
      .test(name)
  );
}

// ==========================================
// DUPLICATE IMAGE DETECTION
// ==========================================

async function getImageHash(attachment) {
  const response = await fetch(
    attachment.url,
    {
      signal: AbortSignal.timeout(15000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `Image download failed: ${response.status}`
    );
  }

  const buffer = Buffer.from(
    await response.arrayBuffer()
  );

  if (!buffer.length) {
    throw new Error("Empty image file.");
  }

  return crypto
    .createHash("sha256")
    .update(buffer)
    .digest("hex");
}

// ==========================================
// SAFE REACTION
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
// PLAIN TEXT NOTIFICATIONS
// ==========================================

function getNotificationText(
  userId,
  streak,
  type
) {
  switch (type) {

    case "first":
      return (
        `<@${userId}> has unlocked ` +
        `their first streak! 🔥`
      );

    case "continued":
      return (
        `<@${userId}> has reached ` +
        `streak **${streak}**. GG! 🔥`
      );

    case "restore":
      return (
        `<@${userId}> has restored ` +
        `their streak of **${streak}**! 🔥`
      );

    case "broken":
      return (
        `<@${userId}> has lost their ` +
        `streak of **${streak}**. 💔\n` +
        `You can still restore your streak!`
      );

    case "reset":
      return (
        `<@${userId}> has started ` +
        `a new streak! 🔥`
      );

    default:
      return (
        `<@${userId}> has reached ` +
        `streak **${streak}**. GG! 🔥`
      );
  }
}

// ==========================================
// SAVE PENDING NOTIFICATION
// ==========================================

function addNotification(
  data,
  userId,
  user,
  type
) {
  const id = crypto
    .randomBytes(8)
    .toString("hex");

  data.notifications[id] = {
    userId,
    streak: user.streak,
    type,
    token: user.pending?.token || null,
    createdAt: Date.now()
  };

  return id;
}

// ==========================================
// SEND NOTIFICATION
// ==========================================

async function sendNotification(
  client,
  notificationId
) {
  const data = loadData();

  const notification =
    data.notifications[notificationId];

  if (!notification) return true;

  const {
    userId,
    streak,
    type,
    token
  } = notification;

  const user = getUser(data, userId);

  if (type === "broken") {
    if (
      !user.pending ||
      user.pending.token !== token ||
      user.pending.expiresAt <= Date.now() ||
      user.pending.day !== getDay()
    ) {
      delete data.notifications[notificationId];
      saveData(data);
      return true;
    }
  }

  try {
    const channel = await client.channels.fetch(
      "1577150826747797605",
      { force: true }
    );

    if (!channel) {
      throw new Error("Notification channel not found.");
    }

    if (typeof channel.send !== "function") {
      throw new Error("Channel does not support messages.");
    }

    console.log(
      `[STREAK] Sending notification to #${channel.name} (${channel.id})`
    );

    const payload = {
      content: getNotificationText(
        userId,
        streak,
        type
      ),
      allowedMentions: {
        parse: [],
        users: [userId]
      }
    };

    if (type === "broken" && token) {
      payload.components = restoreButtons(
        userId,
        token
      );
    }

    const sent = await channel.send(payload);

    delete data.notifications[notificationId];

    saveData(data);

    console.log(
      `[STREAK] SUCCESS: ${sent.id}`
    );

    return true;

  } catch (error) {
    console.error(
      "[STREAK] NOTIFICATION FAILED",
      {
        channelId: "1577150826747797605",
        code: error.code,
        status: error.status,
        message: error.message
      }
    );

    return false;
  }
}
// ==========================================
// RETRY FAILED NOTIFICATIONS
// ==========================================

async function retryNotifications(client) {
  const data = loadData();

  const ids = Object.keys(
    data.notifications
  );

  for (const id of ids) {
    await sendNotification(client, id);
  }
}

// ==========================================
// SAFE REPLY
// ==========================================

async function reply(message, content) {
  try {
    await message.reply({
      content,
      allowedMentions: {
        parse: [],
        repliedUser: false
      }
    });
  } catch (error) {
    console.error(
      "[STREAK] Reply failed:",
      error.message
    );
  }
}

// ==========================================
// SCREENSHOT SUBMISSION
// ==========================================

async function handleMessage(
  client,
  message
) {
  if (!message.guild) return;
  if (message.author.bot) return;
  if (message.webhookId) return;

  if (
    message.channel.id !== STREAK_CHANNEL
  ) {
    return;
  }

  const attachments = [
    ...message.attachments.values()
  ].filter(isScreenshot);

  // Ignore messages without image attachments

  if (!attachments.length) return;

const userId = message.author.id;
const isTester = userId === TEST_USER_ID;

  try {
    const data = loadData();

    const user = getUser(
      data,
      userId
    );

    const today = getDay(
      message.createdTimestamp
    );

    // ======================================
    // ALREADY SUBMITTED TODAY
    // ======================================

if (!isTester && user.lastDay === today) {
      await react(message, "☑️");

      // Retry any unsent notifications

      const pendingIds = Object.keys(
        data.notifications
      ).filter(id =>
        data.notifications[id].userId === userId
      );

      for (const id of pendingIds) {
        await sendNotification(client, id);
      }

      return;
    }

    // ======================================
    // EXISTING RESTORATION REQUEST
    // ======================================

if (user.pending && !isTester) {
      if (
        user.pending.expiresAt > Date.now() &&
        user.pending.day === today
      ) {
        await react(message, "💔");

        await reply(
          message,
          `You have a pending streak restoration. ` +
          `Check <#${NOTIFICATION_CHANNEL}>.`
        );

        return;
      }

      user.pending = null;
    }

    // ======================================
    // DOWNLOAD SCREENSHOT
    // ======================================

    const hashes = [];

    for (const attachment of attachments) {
      try {
        const hash = await getImageHash(
          attachment
        );

        hashes.push(hash);

      } catch (error) {
        console.error(
          "[STREAK] Image error:",
          error.message
        );
      }
    }

    if (!hashes.length) {
      await react(message, "❌");

      await reply(
        message,
        "Unable to read your screenshot. Please upload it again."
      );

      return;
    }

    // ======================================
    // DUPLICATE SCREENSHOT
    // ======================================

    const freshHashes = isTester
  ? hashes
  : hashes.filter(
      hash => !data.images[hash]
    );

    if (!freshHashes.length) {
      await react(message, "❌");

      await reply(
        message,
        "This screenshot has already been submitted. Please upload a new one."
      );

      return;
    }

    // ======================================
    // CALCULATE STREAK
    // ======================================

    const difference = user.lastDay
      ? dayDifference(
          user.lastDay,
          today
        )
      : null;

let type;

// Developer testing bypass

if (isTester) {
  user.streak += 1;
  user.lastDay = today;
  user.total += 1;
  user.pending = null;

  type = user.streak === 1
    ? "first"
    : "continued";
}

// First streak

else if (
  !user.lastDay ||
  user.streak === 0
) {
  user.streak = 1;
  user.lastDay = today;
  user.total += 1;

  type = "first";
}

    // Consecutive daily streak

    else if (difference === 1) {
      user.streak += 1;
      user.lastDay = today;
      user.total += 1;

      type = "continued";
    }

    // Missed one day

    else if (
      difference === 2 &&
      user.restores <
        getRestoreLimit(user.streak)
    ) {
      user.pending = {
        token: crypto
          .randomBytes(6)
          .toString("hex"),

        day: today,
        oldStreak: user.streak,

        expiresAt:
          Date.now() + RESTORE_DURATION
      };

      type = "broken";
    }

    // Ignore outdated submissions

    else if (difference <= 0) {
      await react(message, "☑️");
      return;
    }

    // Streak reset

    else {
      user.streak = 1;
      user.lastDay = today;
      user.pending = null;
      user.total += 1;

      type = "reset";
    }

    user.best = Math.max(
      user.best,
      user.streak
    );

    // ======================================
    // SAVE USED SCREENSHOTS
    // ======================================

    for (const hash of freshHashes) {
      data.images[hash] = {
        userId,
        messageId: message.id,
        timestamp: Date.now()
      };
    }

    // ======================================
    // SAVE NOTIFICATION AND STREAK
    // ======================================

    const notificationId =
      addNotification(
        data,
        userId,
        user,
        type
      );

    saveData(data);

    // ======================================
    // SEND NOTIFICATION
    // ======================================

    const delivered =
      await sendNotification(
        client,
        notificationId
      );

    // ======================================
    // REACT AFTER PROCESSING
    // ======================================

    await react(
  message,
  !delivered
    ? "⚠️"
    : type === "broken"
      ? "💔"
      : "🔥"
);

    if (!delivered) {
      console.log(
        "[STREAK] Notification queued for retry."
      );
    }

    console.log(
      `[STREAK] ${message.author.username}` +
      ` | Streak: ${user.streak}` +
      ` | Type: ${type}` +
      ` | Notification: ${delivered}`
    );

  } catch (error) {
    console.error(
      "[STREAK] Submission error:",
      error
    );

    await react(message, "⚠️");
  }
}

// ==========================================
// RESTORE INTERACTION
// ==========================================

async function handleInteraction(
  client,
  interaction,
  action,
  userId,
  token
) {
  try {
    const data = loadData();

    const user = getUser(
      data,
      userId
    );

    const pending = user.pending;

    // ======================================
    // VALIDATE RESTORATION
    // ======================================

    if (
      !pending ||
      pending.token !== token ||
      pending.expiresAt <= Date.now() ||
      pending.day !== getDay()
    ) {
      await interaction.editReply({
        components: []
      }).catch(() => {});

      return interaction.followUp({
        content:
          "This restoration request has expired.",
        ephemeral: true
      });
    }

    let type;

    // ======================================
    // RESTORE STREAK
    // ======================================

    if (action === "restore") {
      const limit = getRestoreLimit(
        pending.oldStreak
      );

      if (user.restores >= limit) {
        return interaction.followUp({
          content:
            "You have no monthly restorations remaining.",
          ephemeral: true
        });
      }

      user.streak =
        pending.oldStreak + 1;

      user.restores += 1;

      type = "restore";

    } else {

      // Start over

      user.streak = 1;

      type = "reset";
    }

    user.lastDay = pending.day;
    user.total += 1;

    user.best = Math.max(
      user.best,
      user.streak
    );

    user.pending = null;

    // ======================================
    // SAVE RESTORATION
    // ======================================

    const notificationId =
      addNotification(
        data,
        userId,
        user,
        type
      );

    saveData(data);

    // ======================================
    // REMOVE RESTORE BUTTONS
    // ======================================

    await interaction.editReply({
      components: []
    }).catch(error => {
      console.error(
        "[STREAK] Button removal failed:",
        error.message
      );
    });

    // ======================================
    // SEND NOTIFICATION
    // ======================================

    await sendNotification(
      client,
      notificationId
    );

    const limit = getRestoreLimit(
      user.streak
    );

    const remaining = Math.max(
      0,
      limit - user.restores
    );

    await interaction.followUp({
      content:
        action === "restore"
          ? (
              `🔥 Streak restored!\n` +
              `Current streak: **${user.streak}**\n` +
              `Restores remaining: **${remaining}/${limit}**`
            )
          : "🔥 Your new streak has started!",

      ephemeral: true
    });

  } catch (error) {
    console.error(
      "[STREAK] Restoration error:",
      error
    );

    await interaction.followUp({
      content:
        "Unable to process your restoration.",
      ephemeral: true
    }).catch(() => {});
  }
}

// ==========================================
// GET MEMBER STREAK
// ==========================================

function getStreak(userId) {
  const data = loadData();

  const user = getUser(
    data,
    userId
  );

  const limit = getRestoreLimit(
    user.streak
  );

  const missedDays = user.lastDay
    ? dayDifference(
        user.lastDay,
        getDay()
      )
    : 0;

  return {
    streak:
      missedDays > 1
        ? 0
        : user.streak,

    best: user.best,
    total: user.total,
    lastDay: user.lastDay,

    restoresUsed: user.restores,

    restoresRemaining: Math.max(
      0,
      limit - user.restores
    ),

    restoreLimit: limit
  };
}

// ==========================================
// INITIALIZATION
// ==========================================

function init(client) {
  if (initialized.has(client)) return;

  initialized.add(client);

  // Screenshot listener

  client.on(
    "messageCreate",
    message => {
      if (
        message.channel.id !== STREAK_CHANNEL ||
        message.author.bot ||
        !message.attachments.size
      ) {
        return;
      }

      enqueue(() =>
        handleMessage(client, message)
      ).catch(console.error);
    }
  );

  // Restore button listener

  client.on(
    "interactionCreate",
    async interaction => {
      if (!interaction.isButton()) return;

      const match =
        interaction.customId.match(
          /^ratingstreak_(restore|reset)_(\d+)_(\w+)$/
        );

      if (!match) return;

      const [
        ,
        action,
        userId,
        token
      ] = match;

      try {
        if (
          interaction.user.id !== userId
        ) {
          return await interaction.reply({
            content:
              "This streak does not belong to you.",
            ephemeral: true
          });
        }

        await interaction.deferUpdate();

        await enqueue(() =>
          handleInteraction(
            client,
            interaction,
            action,
            userId,
            token
          )
        );

      } catch (error) {
        console.error(
          "[STREAK] Interaction failed:",
          error.message
        );
      }
    }
  );

  // Retry notifications every 30 seconds

  function startRetrySystem() {
    enqueue(() =>
      retryNotifications(client)
    ).catch(console.error);

    const timer = setInterval(() => {
      if (!client.isReady()) return;

      enqueue(() =>
        retryNotifications(client)
      ).catch(console.error);

    }, 30000);

    timer.unref();
  }

  if (client.isReady()) {
    startRetrySystem();
  } else {
    client.once(
      "ready",
      startRetrySystem
    );
  }

  console.log(
    "[STREAK] System initialized successfully."
  );

  console.log(
    `[STREAK] Submission: ${STREAK_CHANNEL}`
  );

  console.log(
    `[STREAK] Notifications: ${NOTIFICATION_CHANNEL}`
  );
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  init,
  getStreak
};
