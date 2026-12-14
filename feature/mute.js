
const fs = require("fs");
const path = require("path");

const {
  PermissionFlagsBits,
  EmbedBuilder,
  SlashCommandBuilder
} = require("discord.js");

// ==========================================
// CONFIGURATION
// ==========================================

const ROLE_ID = "1581906918589468672";

const FILE = path.join(
  __dirname,
  "..",
  "activeMutes.json"
);

const MAX_DURATION = 28 * 24 * 60 * 60 * 1000;

let records = {};
let initialized = false;

const busy = new Set();

// ==========================================
// SLASH COMMAND
// ==========================================

const data = new SlashCommandBuilder()
  .setName("mute")
  .setDescription("Temporarily mute a server member")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.ModerateMembers
  )
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Member to mute")
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName("duration")
      .setDescription("Examples: 1d, 3h, 8m, 9s, 1d3h")
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName("reason")
      .setDescription("Reason for the mute")
      .setMaxLength(400)
      .setRequired(false)
  );

// ==========================================
// DURATION PARSER
// ==========================================

function parseDuration(input) {
  const text = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");

  if (!/^(?:\d+[dhms])+$/.test(text)) {
    return null;
  }

  const units = {
    d: 86400000,
    h: 3600000,
    m: 60000,
    s: 1000
  };

  let total = 0;

  for (const [, amount, unit] of text.matchAll(
    /(\d+)([dhms])/g
  )) {
    total += Number(amount) * units[unit];
  }

  if (
    !Number.isSafeInteger(total) ||
    total <= 0 ||
    total > MAX_DURATION
  ) {
    return null;
  }

  return total;
}

// ==========================================
// PERSISTENT DATABASE
// ==========================================

function save(next) {
  const tempFile = FILE + ".tmp";

  fs.writeFileSync(
    tempFile,
    JSON.stringify(next, null, 2),
    { mode: 0o600 }
  );

  fs.renameSync(tempFile, FILE);

  records = next;
}

// ==========================================
// AUTOMATIC UNMUTE
// ==========================================

async function expire(client, key) {
  if (busy.has(key)) return;

  const record = records[key];

  if (!record) return;
  if (record.endsAt > Date.now()) return;

  busy.add(key);

  try {
    const guild = await client.guilds.fetch(
      record.guildId
    );

    let member;

    try {
      member = await guild.members.fetch({
        user: record.userId,
        force: true
      });
    } catch (error) {
      if (error.code !== 10007) {
        throw error;
      }
    }

    if (member?.roles.cache.has(ROLE_ID)) {
      await member.roles.remove(
        ROLE_ID,
        "Temporary mute expired"
      );
    }

    // Discord's native timeout expires automatically.
    // Do not clear unrelated moderator timeouts.

    const next = { ...records };

    delete next[key];

    save(next);

    console.log(
      `[MUTE] Automatically unmuted ${record.userId}`
    );

  } catch (error) {
    console.error(
      "[MUTE] Automatic unmute failed. Retrying:",
      key,
      error
    );

  } finally {
    busy.delete(key);
  }
}

// ==========================================
// INITIALIZATION & RESTART RECOVERY
// ==========================================

function init(client) {
  if (initialized) return;

  try {
    if (fs.existsSync(FILE)) {
      records = JSON.parse(
        fs.readFileSync(FILE, "utf8")
      );

      if (
        !records ||
        typeof records !== "object" ||
        Array.isArray(records)
      ) {
        throw new Error("Invalid mute database");
      }

    } else {
      save({});
    }

  } catch (error) {
    console.error(
      "[MUTE] Failed to load database:",
      error
    );

    return;
  }

  initialized = true;

  const sweep = () => {
    for (const key of Object.keys(records)) {
      void expire(client, key);
    }
  };

  client.once("ready", () => {
    sweep();

    setInterval(sweep, 1000).unref();

    console.log(
      `[MUTE] Loaded ${Object.keys(records).length} active mutes`
    );
  });

  // Restore active punishments when a member rejoins.

  client.on("guildMemberAdd", async member => {
    const key = `${member.guild.id}:${member.id}`;

    const record = records[key];

    if (
      !record ||
      record.endsAt <= Date.now() ||
      busy.has(key)
    ) {
      return;
    }

    busy.add(key);

    try {
      await member.roles.add(
        ROLE_ID,
        "Restoring active temporary mute"
      );

      if (
        (member.communicationDisabledUntilTimestamp || 0)
          < record.endsAt &&
        record.endsAt > Date.now()
      ) {
        await member.disableCommunicationUntil(
          record.endsAt,
          "Restoring active temporary mute"
        );
      }

    } catch (error) {
      console.error(
        "[MUTE] Failed to restore punishment:",
        error
      );

    } finally {
      busy.delete(key);
    }
  });
}

// ==========================================
// EXECUTE COMMAND
// ==========================================

async function execute(interaction) {
  if (
    !interaction.inGuild() ||
    !interaction.memberPermissions?.has(
      PermissionFlagsBits.ModerateMembers
    )
  ) {
    return interaction.reply({
      content:
        "You do not have permission to mute members.",
      ephemeral: true
    });
  }

  await interaction.deferReply({
    ephemeral: true
  });

  if (!initialized) {
    return interaction.editReply(
      "Mute database unavailable. Contact a developer."
    );
  }

  const user = interaction.options.getUser(
    "user",
    true
  );

  const durationInput =
    interaction.options.getString(
      "duration",
      true
    );

  const reason =
    interaction.options
      .getString("reason")
      ?.trim() || "No reason provided";

  const duration = parseDuration(durationInput);

  if (!duration) {
    return interaction.editReply(
      "Invalid duration. Use `1d`, `3h`, `8m`, `9s` or `1d3h`.\n" +
      "Maximum duration: 28 days."
    );
  }

  const guild = interaction.guild;
  const key = `${guild.id}:${user.id}`;

  if (busy.has(key)) {
    return interaction.editReply(
      "A mute operation is already processing."
    );
  }

  busy.add(key);

  try {
    const role = await guild.roles.fetch(ROLE_ID);

    const member = await guild.members.fetch({
      user: user.id,
      force: true
    });

    const moderator = await guild.members.fetch(
      interaction.user.id
    );

    // ==========================================
    // PERMISSION CHECKS
    // ==========================================

    if (
      !role ||
      !role.editable ||
      !guild.members.me.permissions.has(
        PermissionFlagsBits.ManageRoles
      )
    ) {
      return interaction.editReply(
        "The mute role is missing or cannot be managed."
      );
    }

    if (
      user.bot ||
      user.id === moderator.id ||
      !member.moderatable ||
      (
        moderator.id !== guild.ownerId &&
        moderator.roles.highest.comparePositionTo(
          member.roles.highest
        ) <= 0
      )
    ) {
      return interaction.editReply(
        "You cannot mute this member due to role hierarchy or Discord restrictions."
      );
    }

    // Prevent duplicate or overlapping punishments.

    if (
      records[key] ||
      member.roles.cache.has(ROLE_ID) ||
      member.isCommunicationDisabled()
    ) {
      return interaction.editReply(
        "This member is already muted or timed out."
      );
    }

    // ==========================================
    // SAVE PUNISHMENT
    // ==========================================

    const endsAt = Date.now() + duration;

    const auditReason =
      `Mute by ${moderator.user.tag}: ${reason}`
        .slice(0, 500);

    save({
      ...records,
      [key]: {
        guildId: guild.id,
        userId: user.id,
        moderatorId: moderator.id,
        reason,
        endsAt
      }
    });

    // ==========================================
    // ASSIGN ROLE & TIMEOUT
    // ==========================================

    try {
      await member.roles.add(
        ROLE_ID,
        auditReason
      );

      if (endsAt > Date.now()) {
        await member.disableCommunicationUntil(
          endsAt,
          auditReason
        );
      }

    } catch (error) {
      save({
        ...records,
        [key]: {
          ...records[key],
          endsAt: Date.now()
        }
      });

      throw error;
    }

    // ==========================================
    // SUCCESS EMBED
    // ==========================================

    const timestamp = Math.ceil(endsAt / 1000);

    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("Member Muted")
      .setThumbnail(
        user.displayAvatarURL({ size: 256 })
      )
      .addFields(
        {
          name: "Member",
          value: `<@${user.id}>`,
          inline: true
        },
        {
          name: "Moderator",
          value: `<@${moderator.id}>`,
          inline: true
        },
        {
          name: "Duration",
          value: durationInput,
          inline: true
        },
        {
          name: "Reason",
          value: reason,
          inline: false
        },
        {
          name: "Expires",
          value:
            `<t:${timestamp}:F>\n` +
            `<t:${timestamp}:R>`,
          inline: false
        }
      )
      .setFooter({
        text: "NoobV2 Moderation System"
      })
      .setTimestamp();

    await interaction.editReply({
      embeds: [embed],
      allowedMentions: {
        parse: []
      }
    });

    console.log(
      `[MUTE] ${user.tag} muted for ${durationInput}`
    );

  } catch (error) {
    console.error(
      "[MUTE] Command execution failed:",
      error
    );

    await interaction.editReply(
      "Mute operation failed. Check bot permissions and console logs."
    ).catch(() => {});

  } finally {
    busy.delete(key);

    void expire(interaction.client, key);
  }
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  data,
  init,
  execute,
  parseDuration
};
