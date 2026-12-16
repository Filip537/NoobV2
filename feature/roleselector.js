const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  AttachmentBuilder
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");

// =====================================================
// CONFIGURATION
// =====================================================

const CHANNEL_ID = "1490619230452846633";
const PREFIX = "rs2:";
const EMBED_COLOR = 0xFDD835;

const BANNER_PATH = path.join(
  __dirname,
  "../assets/role-selection.png"
);

const BANNER_URL =
  "https://cdn.discordapp.com/attachments/1522529403337183376/1581972226201231452/5720A73D-9040-4109-BD7A-17863106875D.png?ex=6b210df2&is=6b1fbc72&hm=f9c05527c45348ad7a7204d01938c858a0c13d0815db5b160dddd9458f14d383&";

// =====================================================
// CUSTOM EMOJI CONFIGURATION
// =====================================================

const CUSTOM_EMOJIS = {
  Male: "1581998021145792512",
  Female: "1581998027734917141",
  Growtopia: "1581998024945573960",
  Roblox: "1581997842493476864",
  Mlbb: "1581997837393072220",
  CSGO: "1581997839788277760",
  Minecraft: "1581997834360717423",
  PubG: "1581997830812213298"
};
// =====================================================
// GENDER ROLES
// =====================================================

const GENDER_ROLES = [
  {
    name: "Male",
    id: "1581972261957664851",
    customEmoji: "Male"
  },
  {
    name: "Female",
    id: "1581972283164074014",
    customEmoji: "Female"
  }
];

// =====================================================
// GAME ROLES
// =====================================================

const GAME_ROLES = [
  {
    name: "Growtopia",
    id: "1581972467516317808",
    customEmoji: "Growtopia"
  },
  {
    name: "Roblox",
    id: "1581972485677777046",
    customEmoji: "Roblox"
  },
  {
    name: "MLBB",
    id: "1581972535602585611",
    customEmoji: "Mlbb"
  },
  {
    name: "CSGO",
    id: "1581972512256827452",
    customEmoji: "CSGO"
  },
  {
    name: "Minecraft",
    id: "1581972651210186843",
    customEmoji: "Minecraft"
  },
  {
    name: "PUBG",
    id: "1581973810255499315",
    customEmoji: "PubG"
  }
];

// =====================================================
// NORMAL COLOR ROLES
// =====================================================

const NORMAL_COLORS = [
  {
    name: "Red",
    id: "1491016531176456272",
    emoji: "🔴"
  },
  {
    name: "Blue",
    id: "1491016623375781959",
    emoji: "🔵"
  },
  {
    name: "Yellow",
    id: "1491016679776456714",
    emoji: "🟡"
  },
  {
    name: "Green",
    id: "1491016736244367391",
    emoji: "🟢"
  },
  {
    name: "Purple",
    id: "1491016798802546718",
    emoji: "🟣"
  },
  {
    name: "Pink",
    id: "1498483649367248947",
    emoji: "🩷"
  },
  {
    name: "Gold",
    id: "1498483827029573792",
    emoji: "🟨"
  }
];

// =====================================================
// DEVILISH COLOR ROLES
// =====================================================

const DEVILISH_COLORS = [
  {
    name: "Black",
    id: "1496850177246363759",
    emoji: "⚫"
  },
  {
    name: "Blue",
    id: "1496845745947410593",
    emoji: "🔵"
  },
  {
    name: "Pink",
    id: "1498474880105054218",
    emoji: "🩷"
  },
  {
    name: "Purple",
    id: "1496847529013285115",
    emoji: "🟣"
  },
  {
    name: "Red",
    id: "1498477615789510728",
    emoji: "🔴"
  },
  {
    name: "White",
    id: "1496898950714757180",
    emoji: "⚪"
  }
];

// =====================================================
// TRUE DEVILISH COLORS
// =====================================================

// Add the actual role IDs here when available.

const TRUE_DEVILISH_COLORS = [];

const ALL_COLORS = [
  ...NORMAL_COLORS,
  ...DEVILISH_COLORS,
  ...TRUE_DEVILISH_COLORS
];

// =====================================================
// NOTIFICATION ROLES
// =====================================================

const NOTIFICATION_ROLES = [
  {
    name: "Dice Ping",
    id: "1449424155752661135",
    emoji: "🎲"
  },
  {
    name: "Giveaway Ping",
    id: "1447811518765727806",
    emoji: "🎁"
  },
  {
    name: "Event Ping",
    id: "1447811663452700692",
    emoji: "🎉"
  }
];

// =====================================================
// INTERACTION QUEUE
// =====================================================

const queues = new Map();

function serial(key, callback) {
  const previous =
    queues.get(key) || Promise.resolve();

  const next = previous
    .catch(() => {})
    .then(callback);

  queues.set(key, next);

  return next.finally(() => {
    if (queues.get(key) === next) {
      queues.delete(key);
    }
  });
}

// =====================================================
// FETCH CUSTOM APPLICATION EMOJIS
// =====================================================

async function fetchCustomEmojis(client, guild) {
  const resolved = new Map();
  let applicationEmojis;

  try {
    applicationEmojis =
      await client.application.emojis.fetch();

  } catch (error) {
    console.error(
      "[ROLE SELECTOR] Application emoji fetch failed:",
      error.message
    );

    applicationEmojis = new Map();
  }

  for (const [name, id] of Object.entries(CUSTOM_EMOJIS)) {
    const emoji =
      applicationEmojis.get(id) ||

      [...applicationEmojis.values()].find(
        e =>
          e.name.toLowerCase() ===
          name.toLowerCase()
      ) ||

      guild.emojis.cache.get(id) ||

      guild.emojis.cache.find(
        e =>
          e.available &&
          e.name.toLowerCase() ===
          name.toLowerCase()
      );

    if (emoji && emoji.available !== false) {
      resolved.set(name, {
        id: emoji.id,
        name: emoji.name,
        animated: Boolean(emoji.animated)
      });

      console.log(
        `[ROLE SELECTOR] Loaded ${name}: ${emoji.id}`
      );

    } else {

      console.warn(
        `[ROLE SELECTOR] Missing custom emoji: ${name}`
      );
    }
  }

  return resolved;
}

// =====================================================
// EMOJI FORMATTER
// =====================================================

function emojiText(item, emojis = new Map()) {
  if (item.customEmoji) {
    const emoji = emojis.get(item.customEmoji);

    if (!emoji) {
      throw new Error(
        `Missing custom emoji: ${item.customEmoji}`
      );
    }

    return emoji.animated
      ? `<a:${emoji.name}:${emoji.id}>`
      : `<:${emoji.name}:${emoji.id}>`;
  }

  return item.emoji || "";
}

// =====================================================
// BASE EMBED
// =====================================================

function createEmbed(client, title, description) {
  return new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle(title)
    .setThumbnail(
      client.user.displayAvatarURL({
        size: 256
      })
    )
    .setDescription(description);
}

// =====================================================
// ROLE SECURITY
// =====================================================

function getSafeRole(guild, id) {
  const role = guild.roles.cache.get(id);

  if (!role) return null;
  if (role.managed) return null;
  if (role.id === guild.id) return null;
  if (!role.editable) return null;

  const forbidden = [
    PermissionFlagsBits.Administrator,
    PermissionFlagsBits.ManageGuild,
    PermissionFlagsBits.ManageRoles,
    PermissionFlagsBits.ManageChannels,
    PermissionFlagsBits.ManageMessages,
    PermissionFlagsBits.BanMembers,
    PermissionFlagsBits.KickMembers,
    PermissionFlagsBits.ModerateMembers,
    PermissionFlagsBits.ManageWebhooks,
    PermissionFlagsBits.MentionEveryone
  ];

  if (
    forbidden.some(permission =>
      role.permissions.has(permission)
    )
  ) {
    return null;
  }

  return role;
}

// =====================================================
// ROLE LIST
// =====================================================

function roleList(items, emojis = new Map()) {
  return items
    .map(item =>
      `${emojiText(item, emojis)} — <@&${item.id}>`
    )
    .join("\n");
}

// =====================================================
// EMOJI-STYLE BUTTONS
// =====================================================

function buildButtons(
  items,
  group,
  emojis = new Map()
) {
  const rows = [];

  for (let i = 0; i < items.length; i += 5) {
    const buttons = items
      .slice(i, i + 5)
      .map(item => {

        const button = new ButtonBuilder()
          .setCustomId(
            `${PREFIX}${group}:${item.id}`
          )
          .setStyle(ButtonStyle.Secondary);

        if (item.customEmoji) {

          const emoji = emojis.get(
            item.customEmoji
          );

          if (!emoji) {
            throw new Error(
              `Missing emoji: ${item.customEmoji}`
            );
          }

          button.setEmoji({
            id: emoji.id,
            name: emoji.name,
            animated: emoji.animated
          });

        } else {

          button.setEmoji(item.emoji);
          button.setLabel(item.name);
        }

        return button;
      });

    rows.push(
      new ActionRowBuilder()
        .addComponents(buttons)
    );
  }

  return rows;
}

// =====================================================
// PANEL 1 — GENDER
// =====================================================

function genderPanel(client, emojis) {
  const embed = createEmbed(
    client,
    "Gender Selection",

    "Choose the role that best describes you.\n\n" +

    roleList(GENDER_ROLES, emojis) +

    "\n\n" +

    "-# Only one gender role can be selected. " +
    "Tap the same emoji again to remove it."
  );

  return {
    embeds: [embed],
    components: buildButtons(
      GENDER_ROLES,
      "gender",
      emojis
    )
  };
}

// =====================================================
// PANEL 2 — GAMES
// =====================================================

function gamesPanel(client, emojis) {
  const embed = createEmbed(
    client,
    "Games Selection",

    "What games do you enjoy playing? " +
    "Choose your favorite games and connect with " +
    "other members who share your interests.\n\n" +

    roleList(GAME_ROLES, emojis) +

    "\n\n" +

    "-# Multiple selections are allowed. " +
    "Tap the same game emoji again to remove it."
  );

  return {
    embeds: [embed],
    components: buildButtons(
      GAME_ROLES,
      "games",
      emojis
    )
  };
}

// =====================================================
// PANEL 3 — COLOR SELECTION
// =====================================================

function colorPanel(client) {
  const embed = createEmbed(
    client,
    "Color Selection",

    "Give your username a personal touch by " +
    "choosing a color from one of our collections.\n\n" +

    "💎 — **True Devilish**\n" +
    "🎨 — **Normal Color**\n" +
    "😈 — **Devilish**\n\n" +

    "-# Only one color role may be active at a time."
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${PREFIX}category`)
    .setPlaceholder("Choose your color collection")
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      {
        label: "True Devilish",
        value: "true",
        emoji: "💎",
        description: "Explore True Devilish colors"
      },
      {
        label: "Normal Color",
        value: "normal",
        emoji: "🎨",
        description: "Explore classic username colors"
      },
      {
        label: "Devilish",
        value: "devilish",
        emoji: "😈",
        description: "Explore Devilish colors"
      }
    );

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder()
        .addComponents(menu)
    ]
  };
}

// =====================================================
// PANEL 4 — NOTIFICATIONS
// =====================================================

function notificationPanel(client) {
  const embed = createEmbed(
    client,
    "Notification Selection",

    "Stay updated with the activities that " +
    "interest you most.\n\n" +

    "🎲 — <@&1449424155752661135>\n" +
    "Receive notifications for dice activities.\n\n" +

    "🎁 — <@&1447811518765727806>\n" +
    "Never miss a server giveaway.\n\n" +

    "🎉 — <@&1447811663452700692>\n" +
    "Stay informed about upcoming events.\n\n" +

    "-# Select one notification role. " +
    "Tap it again to unsubscribe."
  );

  return {
    embeds: [embed],
    components: buildButtons(
      NOTIFICATION_ROLES,
      "ping"
    )
  };
}

// =====================================================
// PANEL 5 — ROLE SELECTION GUIDE
// =====================================================

async function guidePanel(client) {
  const embed = createEmbed(
    client,
    "Role Selection",

    "Hey there! Welcome to our role selection area.\n\n" +

    "Scroll up and explore the available roles. " +
    "Whether you want to meet people who play " +
    "the same games, customize your username, " +
    "or stay updated with server activities, " +
    "you can do it all right here.\n\n" +

    "**How to select your roles**\n\n" +

    "• Tap an emoji to receive its corresponding role.\n" +
    "• Tap the same emoji again to remove the role.\n" +
    "• Feel free to select multiple game roles.\n" +
    "• Other categories allow one selection at a time.\n" +
    "• Choosing another color replaces your previous color.\n\n" +

    "Changed your mind? You can always come back " +
    "and update your selections whenever you like!"
  );

  const files = [];

  if (fs.existsSync(BANNER_PATH)) {

    files.push(
      new AttachmentBuilder(
        BANNER_PATH,
        {
          name: "role-selection.png"
        }
      )
    );

    embed.setImage(
      "attachment://role-selection.png"
    );

  } else {

    try {
      const response = await fetch(
        BANNER_URL,
        {
          signal: AbortSignal.timeout(5000)
        }
      );

      if (!response.ok) {
        throw new Error(
          "Banner URL is unavailable."
        );
      }

      const buffer = Buffer.from(
        await response.arrayBuffer()
      );

      files.push(
        new AttachmentBuilder(
          buffer,
          {
            name: "role-selection.png"
          }
        )
      );

      embed.setImage(
        "attachment://role-selection.png"
      );

    } catch (error) {

      console.warn(
        "[ROLE SELECTOR] Banner unavailable:",
        error.message
      );
    }
  }

  return {
    embeds: [embed],
    files
  };
}

// =====================================================
// MESSAGE SEPARATOR
// =====================================================

async function sendSeparator(channel) {
  return channel.send({
    content: "-# ━━━━━━━━━━━━━━━━━━━━━━━━━━━",
    allowedMentions: {
      parse: []
    }
  });
}

// =====================================================
// SEND ROLE SELECTOR
// =====================================================

async function publish(interaction) {
  if (
    !interaction.inGuild() ||
    !interaction.memberPermissions?.has(
      PermissionFlagsBits.Administrator
    )
  ) {
    return interaction.reply({
      content:
        "You do not have permission to use this command.",
      ephemeral: true
    });
  }

  await interaction.deferReply({
    ephemeral: true
  });

  return serial(
    `publish:${interaction.guildId}`,

    async () => {

      const guild = interaction.guild;

      const channel = await guild.channels
        .fetch(CHANNEL_ID)
        .catch(() => null);

      if (
        !channel ||
        !channel.isTextBased() ||
        typeof channel.send !== "function"
      ) {
        return interaction.editReply({
          content:
            "The role selection channel could not be found."
        });
      }

      await guild.roles.fetch();

      const emojis = await fetchCustomEmojis(
        interaction.client,
        guild
      );

      // Do not publish with missing custom emojis.

      const missingEmojis =
        Object.keys(CUSTOM_EMOJIS).filter(
          name => !emojis.has(name)
        );

      if (missingEmojis.length > 0) {
        return interaction.editReply({
          content:

            "**Custom emojis unavailable**\n\n" +

            missingEmojis
              .map(name => `• ${name}`)
              .join("\n") +

            "\n\nMake sure these emojis are uploaded " +
            "to this bot's Discord application."
        });
      }

      const panels = [
        genderPanel(
          interaction.client,
          emojis
        ),

        gamesPanel(
          interaction.client,
          emojis
        ),

        colorPanel(
          interaction.client
        ),

        notificationPanel(
          interaction.client
        ),

        await guidePanel(
          interaction.client
        )
      ];

      const sentMessages = [];

      try {
        for (let i = 0; i < panels.length; i++) {

          if (i > 0) {
            sentMessages.push(
              await sendSeparator(channel)
            );
          }

          sentMessages.push(
            await channel.send({
              ...panels[i],
              allowedMentions: {
                parse: []
              }
            })
          );
        }

      } catch (error) {

        await Promise.allSettled(
          sentMessages.map(
            message => message.delete()
          )
        );

        throw error;
      }

      const unavailableRoles = [
        ...GENDER_ROLES,
        ...GAME_ROLES,
        ...ALL_COLORS,
        ...NOTIFICATION_ROLES
      ].filter(
        item => !getSafeRole(guild, item.id)
      );

      const warnings = [];

      if (unavailableRoles.length) {
        warnings.push(
          "Unavailable roles: " +
          unavailableRoles
            .map(item => item.name)
            .join(", ")
        );
      }

      if (!TRUE_DEVILISH_COLORS.length) {
        warnings.push(
          "True Devilish colors are not configured."
        );
      }

      if (!panels[4].files.length) {
        warnings.push(
          "The banner image could not be loaded."
        );
      }

      return interaction.editReply({
        content:

          `✅ Role selection panels sent to <#${CHANNEL_ID}>.\n\n` +

          `Custom emojis loaded: **${emojis.size}/8**\n` +

          "Embeds published: **5**" +

          (
            warnings.length
              ? "\n\n**Configuration notices:**\n" +
                warnings
                  .map(warning => `• ${warning}`)
                  .join("\n")
              : ""
          )
      });
    }
  );
}

// =====================================================
// COLOR CATEGORY HANDLER
// =====================================================

async function handleCategory(interaction) {
  const categories = {
    true: {
      title: "True Devilish Colors",
      roles: TRUE_DEVILISH_COLORS
    },
    normal: {
      title: "Normal Colors",
      roles: NORMAL_COLORS
    },
    devilish: {
      title: "Devilish Colors",
      roles: DEVILISH_COLORS
    }
  };

  const category =
    categories[interaction.values[0]];

  if (!category) {
    return interaction.reply({
      content: "Invalid color collection.",
      ephemeral: true
    });
  }

  if (!category.roles.length) {
    return interaction.reply({
      embeds: [
        createEmbed(
          interaction.client,
          category.title,
          "This collection is currently unavailable."
        )
      ],
      ephemeral: true
    });
  }

  const embed = createEmbed(
    interaction.client,

    category.title,

    "Select your preferred username color.\n\n" +

    roleList(category.roles) +

    "\n\n" +

    "-# Selecting another color replaces your " +
    "previous color. Tap the same color again " +
    "to remove it."
  );

  return interaction.reply({
    embeds: [embed],
    components: buildButtons(
      category.roles,
      "color"
    ),
    allowedMentions: {
      parse: []
    },
    ephemeral: true
  });
}

// =====================================================
// ROLE GROUPS
// =====================================================

function getGroup(group) {
  switch (group) {
    case "gender":
      return GENDER_ROLES;

    case "games":
      return GAME_ROLES;

    case "color":
      return ALL_COLORS;

    case "ping":
      return NOTIFICATION_ROLES;

    default:
      return null;
  }
}

// =====================================================
// ROLE BUTTON HANDLER
// =====================================================

async function handleButton(interaction) {
  await interaction.deferReply({
    ephemeral: true
  });

  return serial(
    `${interaction.guildId}:${interaction.user.id}`,

    async () => {

      const [
        prefix,
        group,
        roleId
      ] = interaction.customId.split(":");

      if (prefix !== "rs2") {
        return interaction.editReply({
          content: "Invalid selection."
        });
      }

      const pool = getGroup(group);

      if (
        !pool ||
        !pool.some(item => item.id === roleId)
      ) {
        return interaction.editReply({
          content: "Invalid role."
        });
      }

      const guild = interaction.guild;

      await guild.roles.fetch();

      const role = getSafeRole(
        guild,
        roleId
      );

      if (!role) {
        return interaction.editReply({
          content:
            "This role cannot currently be assigned. " +
            "Please contact an administrator."
        });
      }

      const member = await guild.members.fetch({
        user: interaction.user.id,
        force: true
      });

      // ==========================================
      // REMOVE ROLE
      // ==========================================

      if (member.roles.cache.has(roleId)) {

        await member.roles.remove(
          roleId,
          "Self-service role removal"
        );

        return interaction.editReply({
          embeds: [
            createEmbed(
              interaction.client,
              "Role Removed",
              `Successfully removed <@&${roleId}>.`
            )
          ],
          allowedMentions: {
            parse: []
          }
        });
      }

      // ==========================================
      // ROLE SELECTION RULE
      // ==========================================

      const allowMultiple =
        group === "games" || group === "ping";

      const previousRoles = allowMultiple
        ? []
        : pool.filter(
            item =>
              item.id !== roleId &&
              member.roles.cache.has(item.id)
          );
      if (
        previousRoles.some(
          item => !getSafeRole(guild, item.id)
        )
      ) {
        return interaction.editReply({
          content:
            "Your previous role cannot be changed. " +
            "Please contact an administrator."
        });
      }

      // ==========================================
      // CHANGE ROLE
      // ==========================================

      const removedRoles = [];

      try {
        for (const previous of previousRoles) {

          await member.roles.remove(
            previous.id,
            "Switching self-service role"
          );

          removedRoles.push(previous);
        }

        await member.roles.add(
          roleId,
          "Self-service role selection"
        );

      } catch (error) {

        // Restore previous selections if assignment fails.

        for (const previous of removedRoles) {
          await member.roles.add(
            previous.id,
            "Restore previous role selection"
          ).catch(console.error);
        }

        throw error;
      }

      // ==========================================
      // CONFIRMATION
      // ==========================================

      let description =
        `You have successfully received <@&${roleId}>.`;

      if (previousRoles.length) {
        description +=

          "\n\n**Previous selection removed:**\n" +

          previousRoles
            .map(item => `<@&${item.id}>`)
            .join("\n");
      }

      description +=
        "\n\n-# Tap the same option again to remove it.";

      return interaction.editReply({
        embeds: [
          createEmbed(
            interaction.client,
            "Role Added",
            description
          )
        ],
        allowedMentions: {
          parse: []
        }
      });
    }
  );
}

// =====================================================
// COMMAND REGISTRATION
// =====================================================

const data = new SlashCommandBuilder()
  .setName("sendroleselector")
  .setDescription(
    "Publish the server role selection panels"
  )
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  );

// =====================================================
// MAIN HANDLER
// =====================================================

async function handle(interaction) {
  try {

    if (
      interaction.isChatInputCommand() &&
      interaction.commandName === "sendroleselector"
    ) {
      return await publish(interaction);
    }

    if (
      !interaction.isButton() &&
      !interaction.isStringSelectMenu()
    ) {
      return;
    }

    if (!interaction.customId.startsWith(PREFIX)) {
      return;
    }

    if (
      !interaction.inGuild() ||
      interaction.channelId !== CHANNEL_ID
    ) {
      return interaction.reply({
        content:
          "Please use the designated role selection channel.",
        ephemeral: true
      });
    }

    if (
      interaction.isStringSelectMenu() &&
      interaction.customId === `${PREFIX}category`
    ) {
      return await handleCategory(interaction);
    }

    if (interaction.isButton()) {
      return await handleButton(interaction);
    }

  } catch (error) {

    console.error(
      "[ROLE SELECTOR ERROR]",
      error
    );

    const content =
      "Something went wrong while processing your " +
      "role selection. Please contact an administrator.";

    if (
      interaction.deferred ||
      interaction.replied
    ) {

      await interaction.editReply({
        content,
        embeds: [],
        components: []
      }).catch(() => {});

    } else {

      await interaction.reply({
        content,
        ephemeral: true
      }).catch(() => {});
    }
  }
}

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  data,
  handle
};
