require("dotenv").config();

const testLevelCommand = require("./commands/testlevelup.js");
const { REST, Routes, SlashCommandBuilder,  PermissionFlagsBits, ChannelType } = require("discord.js");
const worldcup = require("./feature/worldcup");

const commands = [
new SlashCommandBuilder()
  .setName("addbirthday")
  .setDescription("Add your birthday")
  .addIntegerOption(option =>
    option
      .setName("date")
      .setDescription("Birth date (1-31)")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(31)
  )
  .addStringOption(option =>
    option
      .setName("month")
      .setDescription("Birth month")
      .setRequired(true)
      .addChoices(
        { name: "January", value: "01" },
        { name: "February", value: "02" },
        { name: "March", value: "03" },
        { name: "April", value: "04" },
        { name: "May", value: "05" },
        { name: "June", value: "06" },
        { name: "July", value: "07" },
        { name: "August", value: "08" },
        { name: "September", value: "09" },
        { name: "October", value: "10" },
        { name: "November", value: "11" },
        { name: "December", value: "12" }
      )
  )
  .addIntegerOption(option =>
    option
      .setName("year")
      .setDescription("Type your birth year (e.g. 2005)")
      .setRequired(true)
      .setMinValue(1900)
      .setMaxValue(new Date().getFullYear())
  ),
new SlashCommandBuilder()
  .setName("viewpoll")
  .setDescription("Privately view who voted for each poll option")
  .addStringOption(option =>
    option
      .setName("messageid")
      .setDescription("Message ID of the poll")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("addblist")
  .setDescription("Add user to blacklist")
  .addStringOption(o =>
    o.setName("growid")
      .setDescription("GrowID")
      .setMaxLength(50)
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setMaxLength(1000)
      .setRequired(true)
  )
  .addUserOption(o =>
    o.setName("proof")
      .setDescription("Proof by")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("duration")
      .setDescription("Example: 1h, 1d, 7d or perma")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image1")
      .setDescription("First proof image")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image2")
      .setDescription("Second proof image")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image3")
      .setDescription("Third proof image")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("myfuture")
  .setDescription("Discover your randomly generated future"),
  new SlashCommandBuilder()
  .setName('addreaction')
  .setDescription('Add ## random emoji reactions to a message')
  .addStringOption(option =>
    option
      .setName('messageid')
      .setDescription('The ID of the message')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
.setName("coinflip")
.setDescription("Bet your WL on a coin flip.")
.addIntegerOption(o =>
    o.setName("bet")
    .setDescription("Amount of WL to bet")
    .setRequired(true)
)
.addStringOption(o =>
    o.setName("side")
    .setDescription("Heads or Tails")
    .setRequired(true)
    .addChoices(
        { name: "Heads", value: "heads" },
        { name: "Tails", value: "tails" }
    )
),
new SlashCommandBuilder()
  .setName("daily")
  .setDescription("Claim 10-50 WL once every 24 hours"),

new SlashCommandBuilder()
  .setName("work")
  .setDescription("Work and earn 5-20 WL every hour"),

new SlashCommandBuilder()
  .setName("beg")
  .setDescription("Beg for a small chance to get WL"),

new SlashCommandBuilder()
  .setName("rob")
  .setDescription("Try to rob another user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to rob")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("spk")
  .setDescription("Send a message or command result as a user")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to show")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("message")
      .setDescription("Message to send")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("command")
      .setDescription("Command to activate")
      .setRequired(false)
      .addChoices(
        { name: "/howgay", value: "howgay" },
        { name: "/howpro", value: "howpro" },
        { name: "/whosmypartner", value: "whosmypartner" },
        { name: "/fortuneteller", value: "fortuneteller" }
      )
  )
  .addAttachmentOption(option =>
    option.setName("file")
      .setDescription("Attach file/image optional")
      .setRequired(false)
  )
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Channel to send the message")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("nickname")
      .setDescription("Custom webhook nickname")
      .setRequired(false)
  )
  .addAttachmentOption(option =>
    option.setName("avatar")
      .setDescription("Custom webhook profile picture")
      .setRequired(false)
  ),
  

  new SlashCommandBuilder()
  .setName("warn1")
  .setDescription("Warn 1 a user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("warn2")
  .setDescription("Warn 2 a user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("whosmypartner")
  .setDescription("Find your future partner"),
new SlashCommandBuilder()
  .setName("warn3")
  .setDescription("Warn 3 a user and ban")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("bdaylist")
  .setDescription("Show birthday list")
  .addStringOption(option =>
    option
      .setName("month")
      .setDescription("Choose a month to display")
      .setRequired(true)
      .addChoices(
        { name: "Show All", value: "all" },
        { name: "January", value: "01" },
        { name: "February", value: "02" },
        { name: "March", value: "03" },
        { name: "April", value: "04" },
        { name: "May", value: "05" },
        { name: "June", value: "06" },
        { name: "July", value: "07" },
        { name: "August", value: "08" },
        { name: "September", value: "09" },
        { name: "October", value: "10" },
        { name: "November", value: "11" },
        { name: "December", value: "12" }
      )
  ),
  new SlashCommandBuilder()
    .setName("checkbirthday")
    .setDescription("Check a user's birthday")
    .addUserOption(option =>
        option
            .setName("user")
            .setDescription("User to check")
            .setRequired(true)
    ),
  new SlashCommandBuilder()
  .setName("unblist")
  .setDescription("Submit a GrowID to be unblacklisted")
  .addStringOption(o =>
    o.setName("growid")
      .setDescription("GrowID")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("blacklist_reason")
      .setDescription("Reason they were originally blacklisted")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("unblacklist_reason")
      .setDescription("Reason they should be unblacklisted")
      .setRequired(true)
  ),
  
new SlashCommandBuilder()
  .setName("createpoll")
  .setDescription("Create a timed public or hidden poll")
  .addBooleanOption(o =>
    o.setName("visible")
      .setDescription("True = show votes, False = hide votes")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("question")
      .setDescription("The poll question")
      .setRequired(true)
      .setMaxLength(250)
  )
  .addStringOption(o =>
    o.setName("options")
      .setDescription("Separate choices with | (2-25 choices)")
      .setRequired(true)
      .setMaxLength(1900)
  )
  .addStringOption(o =>
    o.setName("duration")
      .setDescription("Example: 30m, 5h, 1d, 7d")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("testlevel")
  .setDescription("Verify a member's imported Arcane level")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  )
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a member to test")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("sendinfo")
  .setDescription("Publish server information and role directory")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  )
  .addChannelOption(option =>
    option
      .setName("channel")
      .setDescription("Select the server information channel")
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(true)
  ),
testLevelCommand.data,
worldcup.data,
require("./feature/mute.js").data,
require("./feature/roleselector.js").data
].map(c => c.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {

  try {

    console.log("🔄 Registering commands...");

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands }
    );

    console.log("✅ Commands registered");

  } catch (err) {
    console.error(err);
  }

})();
