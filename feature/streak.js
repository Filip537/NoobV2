
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    AttachmentBuilder
} = require("discord.js");

const { createWorker } = require("tesseract.js");
const sharp = require("sharp");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// ==========================================
// CONFIGURATION
// ==========================================

const STREAK_CHANNEL = "1440699324739621066";
const NOTIFICATION_CHANNEL = "1577150826747797605";

const WEBHOOK_NAME = "Streak";

const WEBHOOK_AVATAR =
    "https://cdn.discordapp.com/attachments/1446501509708910704/1577151556304896191/IMG_0717.png?ex=6b0f8459&is=6b0e32d9&hm=b6fb79fd54145d993ffe7cac6195a91aa26dba7d1d16b332e137c535ff2debb9&";

const TIMEZONE = "America/New_York";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const DATA_FOLDER = path.join(__dirname, "../data");
const DATA_FILE = path.join(DATA_FOLDER, "streaks.json");

const ORANGE = 0xff8c00;

let worker = null;
let webhook = null;
let queue = Promise.resolve();

const registeredClients = new WeakSet();

// ==========================================
// DATABASE
// ==========================================

if (!fs.existsSync(DATA_FOLDER)) {
    fs.mkdirSync(DATA_FOLDER, { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify({ users: {}, images: {} }, null, 2)
    );
}

const database = JSON.parse(
    fs.readFileSync(DATA_FILE, "utf8")
);

database.users ??= {};
database.images ??= {};

function saveData() {
    const temporary = DATA_FILE + ".tmp";

    fs.writeFileSync(
        temporary,
        JSON.stringify(database, null, 2)
    );

    fs.renameSync(temporary, DATA_FILE);
}

// ==========================================
// DATE SYSTEM
// ==========================================

function getDate(timestamp = Date.now()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(timestamp));

    const get = type =>
        parts.find(p => p.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;
}

function dayDifference(first, second) {
    return Math.round(
        (
            Date.parse(second + "T00:00:00Z") -
            Date.parse(first + "T00:00:00Z")
        ) / 86400000
    );
}

function getUser(id) {
    if (!database.users[id]) {
        database.users[id] = {
            streak: 0,
            highest: 0,
            total: 0,
            lastDate: null,
            restoreMonth: "",
            restoresUsed: 0,
            pending: null
        };
    }

    const user = database.users[id];
    const month = getDate().slice(0, 7);

    if (user.restoreMonth !== month) {
        user.restoreMonth = month;
        user.restoresUsed = 0;
    }

    return user;
}

function restoreLimit(streak) {
    if (streak >= 100) return 6;
    if (streak >= 50) return 5;
    if (streak >= 20) return 4;
    return 3;
}

// ==========================================
// SCREENSHOT VERIFICATION
// ==========================================

async function getWorker() {
    if (!worker) {
        worker = await createWorker("eng");
    }

    return worker;
}

async function downloadImage(attachment) {
    if (attachment.size > MAX_IMAGE_SIZE) {
        throw new Error("Image is too large.");
    }

    const response = await fetch(attachment.url, {
        signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) {
        throw new Error("Unable to download image.");
    }

    const buffer = Buffer.from(
        await response.arrayBuffer()
    );

    if (buffer.length > MAX_IMAGE_SIZE) {
        throw new Error("Image is too large.");
    }

    return buffer;
}

async function verifyScreenshot(attachment) {
    const buffer = await downloadImage(attachment);

    const metadata = await sharp(buffer, {
        limitInputPixels: 40000000
    }).metadata();

    if (!["png", "jpeg", "webp"].includes(metadata.format)) {
        return { valid: false };
    }

    if (metadata.width < 300 || metadata.height < 200) {
        return { valid: false };
    }

    // Normalize image before generating duplicate hash.
    const normalized = await sharp(buffer)
        .rotate()
        .resize(512, 512, { fit: "fill" })
        .removeAlpha()
        .raw()
        .toBuffer();

    const hash = crypto
        .createHash("sha256")
        .update(normalized)
        .digest("hex");

    if (database.images[hash]) {
        return { valid: false, duplicate: true };
    }

    // Improve readability for OCR.
    const processed = await sharp(buffer)
        .rotate()
        .resize({
            width: 1800,
            withoutEnlargement: false
        })
        .grayscale()
        .normalize()
        .sharpen()
        .png()
        .toBuffer();

    const ocr = await getWorker();

    const result = await ocr.recognize(processed);

    const text = result.data.text
        .toLowerCase()
        .replace(/,/g, ".")
        .replace(/\s+/g, " ");

    const hasTimeCommand =
        /\/\s*time\b/.test(text) ||
        /\b(?:server|current|growtopia)\s+time\b/.test(text) ||
        /\btime\s+is\b/.test(text);

    const hasClock =
        /\b\d{1,2}:\d{2}(?::\d{2})?\b/.test(text);

    const hasRating =
        /\/\s*rate\s*5\s*\.\s*99\b/.test(text) ||
        /\b(?:rate|rated|rating)\b.{0,60}\b5\s*\.\s*99\b/.test(text) ||
        /\b5\s*\.\s*99\b.{0,60}\b(?:rate|rated|rating)\b/.test(text);

    return {
        valid: hasTimeCommand && hasClock && hasRating,
        hash,
        text
    };
}

// ==========================================
// WEBHOOK SYSTEM
// ==========================================

async function getWebhook(client) {
    if (webhook) return webhook;

    const channel = await client.channels.fetch(
        NOTIFICATION_CHANNEL
    );

    if (!channel || !channel.isTextBased()) {
        throw new Error("Invalid notification channel.");
    }

    const webhooks = await channel.fetchWebhooks();

    webhook = webhooks.find(
        hook =>
            hook.name === WEBHOOK_NAME &&
            hook.owner?.id === client.user.id &&
            hook.token
    );

    if (webhook) return webhook;

    try {
        const response = await fetch(WEBHOOK_AVATAR, {
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
            throw new Error("Avatar URL expired.");
        }

        const avatar = Buffer.from(
            await response.arrayBuffer()
        );

        webhook = await channel.createWebhook({
            name: WEBHOOK_NAME,
            avatar
        });

    } catch (error) {
        console.warn(
            "[Streak] Custom avatar unavailable:",
            error.message
        );

        webhook = await channel.createWebhook({
            name: WEBHOOK_NAME,
            avatar: client.user.displayAvatarURL({
                extension: "png"
            })
        });
    }

    return webhook;
}

async function notify(client, userId, user, type) {
    let title;
    let description;

    if (type === "restored") {
        title = "🔥 Streak Restored!";
        description =
            `<@${userId}> has successfully restored ` +
            `their **${user.streak}-day rating streak!**`;

    } else if (type === "reset") {
        title = "🔥 A New Streak Begins!";
        description =
            `<@${userId}> has started a new rating streak.`;

    } else if (user.streak === 1) {
        title = "🔥 First Streak Unlocked!";
        description =
            `<@${userId}> has unlocked their first ` +
            `rating streak!\n\n` +
            `Keep your streak alive by submitting ` +
            `your screenshot every day.`;

    } else {
        title = `🔥 Streak ${user.streak} Reached!`;
        description =
            `<@${userId}> has reached a ` +
            `**${user.streak}-day rating streak!**`;
    }

    const embed = new EmbedBuilder()
        .setColor(ORANGE)
        .setTitle(title)
        .setDescription(description)
        .addFields(
            {
                name: "Current Streak",
                value: `🔥 ${user.streak} days`,
                inline: true
            },
            {
                name: "Highest Streak",
                value: `🏆 ${user.highest} days`,
                inline: true
            }
        )
        .setFooter({
            text: "Rating Streaks • Keep it burning!"
        })
        .setTimestamp();

    const payload = {
        content: `<@${userId}>`,
        embeds: [embed],
        allowedMentions: {
            users: [userId]
        }
    };

    try {
        const hook = await getWebhook(client);
        await hook.send(payload);

    } catch (error) {
        webhook = null;

        console.error(
            "[Streak] Webhook failed:",
            error.message
        );

        // Fallback if the webhook cannot send.
        const channel = await client.channels.fetch(
            NOTIFICATION_CHANNEL
        );

        await channel.send(payload);
    }
}

// ==========================================
// RESTORE SYSTEM
// ==========================================

async function sendRestorePanel(client, userId, user) {
    const channel = await client.channels.fetch(
        NOTIFICATION_CHANNEL
    );

    const limit = restoreLimit(user.streak);
    const remaining = limit - user.restoresUsed;

    const embed = new EmbedBuilder()
        .setColor(ORANGE)
        .setTitle("💔 Your Streak Was Broken!")
        .setDescription(
            `<@${userId}>, you missed your daily streak.\n\n` +
            `You can restore your streak or start again.`
        )
        .addFields(
            {
                name: "Previous Streak",
                value: `${user.streak} days`,
                inline: true
            },
            {
                name: "Restorations Left",
                value: `${remaining}/${limit}`,
                inline: true
            }
        )
        .setFooter({
            text: "Only the streak owner can use these buttons."
        });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`streak_restore_${userId}`)
            .setLabel("Restore Streak")
            .setEmoji("🔥")
            .setStyle(ButtonStyle.Success)
            .setDisabled(remaining <= 0),

        new ButtonBuilder()
            .setCustomId(`streak_reset_${userId}`)
            .setLabel("Start Again")
            .setStyle(ButtonStyle.Secondary)
    );

    await channel.send({
        content: `<@${userId}>`,
        embeds: [embed],
        components: [row],
        allowedMentions: {
            users: [userId]
        }
    });
}

function completeStreak(user, date, hash, reset = false) {
    user.streak = reset ? 1 : user.streak + 1;

    user.highest = Math.max(
        user.highest,
        user.streak
    );

    user.total++;
    user.lastDate = date;
    user.pending = null;

    database.images[hash] = date;

    saveData();
}

// ==========================================
// MESSAGE HANDLER
// ==========================================

async function handleMessage(message) {
    if (!message.guild) return;
    if (message.author.bot || message.webhookId) return;
    if (message.channel.id !== STREAK_CHANNEL) return;

    const attachments = [...message.attachments.values()]
        .filter(attachment =>
            attachment.contentType?.startsWith("image/") ||
            /\.(png|jpe?g|webp)$/i.test(attachment.name || "")
        );

    // Ignore messages without screenshots.
    if (!attachments.length) return;

    const userId = message.author.id;
    const user = getUser(userId);
    const today = getDate(message.createdTimestamp);

    // One accepted screenshot per day.
    if (user.lastDate === today) {
        await message.react("⏳").catch(() => {});
        return;
    }

    if (user.pending?.date === today) {
        await message.react("⏳").catch(() => {});
        return;
    }

    await message.react("🔍").catch(() => {});

    try {
        let verified = null;

        for (const attachment of attachments.slice(0, 3)) {
            const result = await verifyScreenshot(attachment);

            if (result.valid) {
                verified = result;
                break;
            }
        }

        if (!verified) {
            await message.react("❌").catch(() => {});
            return;
        }

        const difference = user.lastDate
            ? dayDifference(user.lastDate, today)
            : 0;

        if (user.lastDate && difference <= 0) {
            await message.react("⏳").catch(() => {});
            return;
        }

        // First streak or consecutive day.
        if (!user.lastDate || difference === 1) {
            completeStreak(
                user,
                today,
                verified.hash
            );

            await message.react("🔥").catch(() => {});

            await notify(
                message.client,
                userId,
                user,
                "normal"
            );

            return;
        }

        // Missed one day: offer restoration.
        if (
            difference === 2 &&
            user.restoresUsed < restoreLimit(user.streak)
        ) {
            user.pending = {
                date: today,
                hash: verified.hash
            };

            // Reserve screenshot against reuse.
            database.images[verified.hash] = today;

            saveData();

            await sendRestorePanel(
                message.client,
                userId,
                user
            );

            await message.react("💔").catch(() => {});
            return;
        }

        // Too many missed days or no restorations left.
        completeStreak(
            user,
            today,
            verified.hash,
            true
        );

        await message.react("🔥").catch(() => {});

        await notify(
            message.client,
            userId,
            user,
            "reset"
        );

    } catch (error) {
        console.error(
            "[Streak] Verification error:",
            error
        );

        await message.react("⚠️").catch(() => {});

    } finally {
        const reaction = message.reactions.cache.find(
            reaction => reaction.emoji.name === "🔍"
        );

        if (reaction) {
            await reaction.users
                .remove(message.client.user.id)
                .catch(() => {});
        }
    }
}

// ==========================================
// BUTTON HANDLER
// ==========================================

async function handleButton(interaction) {
    const match = interaction.customId.match(
        /^streak_(restore|reset)_(\d+)$/
    );

    if (!match) return;

    const action = match[1];
    const ownerId = match[2];

    if (interaction.user.id !== ownerId) {
        return interaction.reply({
            content: "This is not your streak.",
            ephemeral: true
        });
    }

    await interaction.deferUpdate();

    queue = queue.then(async () => {
        const user = getUser(ownerId);
        const pending = user.pending;

        if (!pending || pending.date !== getDate()) {
            return interaction.followUp({
                content: "This restoration has expired.",
                ephemeral: true
            });
        }

        if (action === "restore") {
            if (user.restoresUsed >= restoreLimit(user.streak)) {
                return interaction.followUp({
                    content: "You have no restorations remaining.",
                    ephemeral: true
                });
            }

            user.restoresUsed++;

            completeStreak(
                user,
                pending.date,
                pending.hash
            );

        } else {
            completeStreak(
                user,
                pending.date,
                pending.hash,
                true
            );
        }

        const embed = new EmbedBuilder()
            .setColor(ORANGE)
            .setTitle(
                action === "restore"
                    ? "🔥 Streak Successfully Restored"
                    : "🔥 New Streak Started"
            )
            .setDescription(
                `<@${ownerId}>'s current streak is ` +
                `**${user.streak} days.**`
            );

        await interaction.editReply({
            embeds: [embed],
            components: []
        });

        await notify(
            interaction.client,
            ownerId,
            user,
            action === "restore" ? "restored" : "reset"
        );

    }).catch(error => {
        console.error("[Streak] Button error:", error);
    });
}

// ==========================================
// INITIALIZATION
// ==========================================

function init(client) {
    if (registeredClients.has(client)) return;

    registeredClients.add(client);

    client.on("messageCreate", message => {
        if (message.channel.id !== STREAK_CHANNEL) return;
        if (message.author.bot || message.webhookId) return;
        if (!message.attachments.size) return;

        queue = queue
            .then(() => handleMessage(message))
            .catch(error => {
                console.error("[Streak]", error);
            });
    });

    client.on("interactionCreate", interaction => {
        if (!interaction.isButton()) return;
        if (!interaction.customId.startsWith("streak_")) return;

        handleButton(interaction).catch(error => {
            console.error("[Streak]", error);
        });
    });

    const initializeWebhook = async () => {
        try {
            await getWebhook(client);
            console.log("[Streak] Webhook ready.");
        } catch (error) {
            console.error(
                "[Streak] Webhook initialization failed:",
                error.message
            );
        }
    };

    if (client.isReady()) {
        initializeWebhook();
    } else {
        client.once("ready", initializeWebhook);
    }

    console.log("[Streak] System initialized.");
}

module.exports = {
    init,
    getUser
};
